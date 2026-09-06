package com.citycentercallcenter;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.lang.ref.WeakReference;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

public final class OrderReceiverService extends Service implements NativeRepository.Listener {
    static final String ACTION_START = "com.citycentercallcenter.action.START_RECEIVER";
    private static final String CHANNEL_ID = "branch_order_receiver_v1";
    private static final int NOTIFICATION_ID = 4101;
    private static WeakReference<OrderReceiverService> running = new WeakReference<>(null);

    private CityCenterApp app;
    private NativeRepository repository;
    private AlarmController alarm;
    private boolean connected;
    private String connectionText = "جارٍ الاتصال بمركز الطلبات";
    private String lastNotificationDetail = "";
    private PowerManager.WakeLock receiverWakeLock;
    private BroadcastReceiver wakeReceiver;
    private SecureStore secure;
    private Language language;
    private ReceiptRenderer receiptRenderer;
    private final SunmiPrinterController printer = new SunmiPrinterController();
    private final Handler main = new Handler(Looper.getMainLooper());
    private final AtomicBoolean printDrainInFlight = new AtomicBoolean(false);
    private ExecutorService printerWorker;
    private final Runnable printDrainRunnable = this::drainPrintQueue;

    static void refreshIfRunning() {
        OrderReceiverService service = running.get();
        if (service != null) service.refreshOperationalState();
    }

    @Override public void onCreate() {
        super.onCreate();
        running = new WeakReference<>(this);
        app = (CityCenterApp) getApplication();
        repository = app.repository();
        secure = app.secureStore();
        language = new Language(this);
        receiptRenderer = new ReceiptRenderer(this, language);
        printerWorker = Executors.newSingleThreadExecutor(r -> {
            Thread t = new Thread(r, "cc-durable-receipt-printer");
            t.setDaemon(true);
            return t;
        });
        printer.bind(this);
        alarm = new AlarmController(this);
        PowerManager powerManager=(PowerManager)getSystemService(POWER_SERVICE);
        if(powerManager!=null){receiverWakeLock=powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"CityCenter:OrderReceiver");receiverWakeLock.setReferenceCounted(false);}
        wakeReceiver=new BroadcastReceiver(){@Override public void onReceive(Context context,Intent intent){if(repository==null||!repository.hasSession())return;repository.onNetworkAvailable();repository.bootstrap();repository.startPolling();}};
        IntentFilter wakeFilter=new IntentFilter();wakeFilter.addAction(Intent.ACTION_SCREEN_ON);wakeFilter.addAction(Intent.ACTION_USER_PRESENT);wakeFilter.addAction(Intent.ACTION_POWER_CONNECTED);registerReceiver(wakeReceiver,wakeFilter);
        createNotificationChannel();
        startOperationalForeground(buildNotification(connectionText));
        lastNotificationDetail=connectionText;
        repository.addListener(this);
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (!repository.hasSession()) {
            releaseReceiverWakeLock();
            stopSelf();
            return START_NOT_STICKY;
        }
        acquireReceiverWakeLock();
        repository.bootstrap();
        repository.startPolling();
        refreshOperationalState();
        schedulePrintDrain(0L);
        return START_STICKY;
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public void onDestroy() {
        repository.removeListener(this);
        main.removeCallbacks(printDrainRunnable);
        printer.unbind(this);
        if(printerWorker!=null)printerWorker.shutdownNow();
        if(wakeReceiver!=null){try{unregisterReceiver(wakeReceiver);}catch(Exception ignored){}wakeReceiver=null;}
        releaseReceiverWakeLock();
        if (alarm != null) alarm.release();
        running.clear();
        super.onDestroy();
    }

    @Override public void onStateChanged(Set<String> keys) { refreshOperationalState(); }

    @Override public void onConnectionChanged(boolean online, String message) {
        connected = online;
        connectionText = online ? "متصل بمركز الطلبات" : "انقطع الاتصال — تجري إعادة المحاولة تلقائياً";
        refreshOperationalState();
    }

    @Override public void onSessionExpired() {
        if (alarm != null) { alarm.setActive(false); alarm.setAttentionActive(false); }
        releaseReceiverWakeLock();
        stopSelf();
    }

    @Override public void onUiConfigChanged(org.json.JSONObject config, long version) { }

    @Override public void onBranchDeviceHealthChanged(boolean online) { refreshOperationalState(); }

    private void refreshOperationalState() {
        if (repository == null || alarm == null) return;
        SecureStore.Session session = repository.session();
        if (session == null) {
            alarm.setActive(false);
            alarm.setAttentionActive(false);
            releaseReceiverWakeLock();
            return;
        }
        acquireReceiverWakeLock();
        String branch = session.branch();
        List<OrderModel> orders = repository.state().ordersForBranch(branch);
        long now = System.currentTimeMillis();
        int waiting = 0;
        int attention = 0;
        for (OrderModel order : orders) {
            if ("waiting".equals(order.status) && order.dueNow(now)) waiting++;
            if (order.hasPendingRevision() || order.needsCancellationAck() || order.hasPendingNoteNotice()) attention++;
        }

        // One service-owned alarm loop is authoritative in both foreground and background.
        // This avoids gaps while pages change and prevents the Activity and Service from
        // starting two competing alarm loops for the same order.
        alarm.setAttentionActive(attention > 0);
        alarm.setActive(attention == 0 && waiting > 0);

        String detail;
        if (attention > 0) detail = "توجد " + attention + " ملاحظة أو تعديل يحتاج الاعتماد";
        else if (waiting > 0) detail = "توجد " + waiting + " طلبات بانتظار القبول";
        else detail = connected ? "استقبال الطلبات يعمل" : connectionText;
        notifyOperationalState(detail);
        schedulePrintDrain(0L);
    }

    private void schedulePrintDrain(long delayMs) {
        if (repository == null || !repository.hasSession()) return;
        main.removeCallbacks(printDrainRunnable);
        main.postDelayed(printDrainRunnable, Math.max(0L, delayMs));
    }

    private void drainPrintQueue() {
        if (repository == null || secure == null || !repository.hasSession()) return;
        if (!printer.isReady()) { schedulePrintDrain(3000L); return; }
        if (!printDrainInFlight.compareAndSet(false, true)) return;
        repository.claimPrintJobs(1, (ok, error, jobs) -> {
            if (!ok) { finishPrintDrain(3000L); return; }
            if(repository.needsPrintReview())notifyOperationalState("إيصالات غير مؤكدة: افتح إعدادات الطابعة وراجع الورق");
            if (jobs == null || jobs.length() == 0) { finishPrintDrain(4000L); return; }
            JSONObject job = jobs.optJSONObject(0);
            if (job == null) { finishPrintDrain(1000L); return; }
            processPrintJob(job);
        });
    }

    private void processPrintJob(JSONObject job) {
        final String jobId = job.optString("jobId", "").trim();
        final JSONObject snapshot = job.optJSONObject("receiptSnapshot");
        final int attempt=job.optInt("attempts",0);
        final String attemptKey=jobId+"@"+attempt;
        if (jobId.isEmpty() || snapshot == null) {
            if (jobId.isEmpty()) { finishPrintDrain(1000L); return; }
            repository.completePrintJob(jobId, attempt, false, "Receipt snapshot is missing", (ok, error) -> finishPrintDrain(1000L));
            return;
        }
        if (secure.hasPrintedJob(attemptKey)) {
            repository.completePrintJob(jobId, attempt, true, null, (ok, error) -> finishPrintDrain(ok ? 100L : 3000L));
            return;
        }
        if (secure.hasUnconfirmedPrint(jobId,attempt)) {
            repository.completePrintJob(jobId, attempt, false, "PRINT_RESULT_UNKNOWN: App restarted during printing", (ok,error)->finishPrintDrain(3000L));
            return;
        }
        final String kind = job.optString("kind", "initial");
        printerWorker.execute(() -> {
            ReceiptRenderer.ReceiptDocument receipt = null;
            String failure = null;
            try {
                OrderModel order = new OrderModel(OrderModel.deepCopy(snapshot));
                String ledgerKey = (order.branch == null ? "" : order.branch.trim()) + "|" +
                        (order.id == null || order.id.trim().isEmpty() ? order.orderNo : order.id);
                int copyNumber = secure.successfulPrintCount(ledgerKey) + 1;
                ReceiptRenderer.PrintContext context = "revision".equals(kind)
                        ? ReceiptRenderer.PrintContext.REVISION
                        : "note".equals(kind)
                        ? ReceiptRenderer.PrintContext.NOTE_ACK
                        : "manual".equals(kind) ? ReceiptRenderer.PrintContext.MANUAL : ReceiptRenderer.PrintContext.INITIAL;
                receipt = receiptRenderer.renderDocument(order, context, copyNumber);
                secure.beginPrintAttempt(jobId,attempt);
                printer.printDocument(receipt);
                secure.rememberPrintedJob(attemptKey);
                secure.rememberSuccessfulPrint(ledgerKey);
                secure.clearPrintAttempt(jobId,attempt);
            } catch (Exception e) {
                failure = e.getMessage() == null ? printer.statusMessage() : e.getMessage();
                if (!failure.startsWith("PRINT_RESULT_UNKNOWN")) {
                    try { secure.clearPrintAttempt(jobId,attempt); } catch (Exception ignored) { }
                }
            } finally {
                if (receipt != null) receipt.close();
            }
            final String resultError = failure;
            main.post(() -> repository.completePrintJob(
                    jobId,
                    attempt,
                    resultError == null,
                    resultError,
                    (ok, error) -> finishPrintDrain(ok ? 100L : 3000L)
            ));
        });
    }

    private void finishPrintDrain(long nextDelayMs) {
        printDrainInFlight.set(false);
        schedulePrintDrain(nextDelayMs);
    }

    private void acquireReceiverWakeLock(){if(receiverWakeLock!=null&&!receiverWakeLock.isHeld())receiverWakeLock.acquire();}
    private void releaseReceiverWakeLock(){if(receiverWakeLock!=null&&receiverWakeLock.isHeld())receiverWakeLock.release();}

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager == null) return;
        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                getString(R.string.receiver_channel_name),
                NotificationManager.IMPORTANCE_LOW);
        channel.setDescription("حالة الاتصال واستقبال طلبات الفرع في الخلفية");
        channel.setSound(null, null);
        manager.createNotificationChannel(channel);
    }

    private void startOperationalForeground(Notification notification) {
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private void notifyOperationalState(String detail) {
        if(detail==null||detail.equals(lastNotificationDetail))return;
        lastNotificationDetail=detail;
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager != null) manager.notify(NOTIFICATION_ID, buildNotification(detail));
    }

    private Notification buildNotification(String detail) {
        Intent open = new Intent(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pending = PendingIntent.getActivity(this, 0, open, flags);
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);
        return builder
                .setSmallIcon(android.R.drawable.stat_notify_sync_noanim)
                .setContentTitle("City Center")
                .setContentText(detail)
                .setContentIntent(pending)
                .setCategory(Notification.CATEGORY_SERVICE)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .build();
    }
}
