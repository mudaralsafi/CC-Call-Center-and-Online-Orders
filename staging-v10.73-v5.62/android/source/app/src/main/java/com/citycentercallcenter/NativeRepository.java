package com.citycentercallcenter;

import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;
import java.util.concurrent.atomic.AtomicBoolean;

final class NativeRepository {
    interface Listener {
        void onStateChanged(Set<String> keys);
        void onConnectionChanged(boolean online, String message);
        void onSessionExpired();
        void onUiConfigChanged(JSONObject config, long version);
        void onBranchDeviceHealthChanged(boolean online);
    }
    interface LoginCallback { void done(boolean ok, String error, SecureStore.Session session); }
    interface OrderCallback { void done(boolean ok, String error, OrderModel order); }
    interface SimpleCallback { void done(boolean ok, String error); }
    interface PrintJobsCallback { void done(boolean ok, String error, JSONArray jobs); }
    interface HistoryCallback { void done(boolean ok, List<OrderModel> rows, JSONObject nextCursor); }
    private final AtomicLong historyRequestGeneration = new AtomicLong(0);
    private final ExecutorService historyWorker = Executors.newFixedThreadPool(2, r -> {
        Thread t=new Thread(r,"cc-native-history");t.setDaemon(true);return t;
    });

    void loadHistory(String kind,String query,String date,JSONObject cursor,HistoryCallback callback) {
        final SessionContext context=sessionContext();
        final long generation=historyRequestGeneration.incrementAndGet();
        if(context==null){callback.done(false,Collections.emptyList(),null);return;}
        historyWorker.execute(()->{
            if(generation!=historyRequestGeneration.get())return;
            try{
                ApiClient.Result result=api.orderHistory(context.session.token,kind,query,date,cursor);
                if(generation!=historyRequestGeneration.get())return;
                JSONArray data=result.body.optJSONArray("rows");
                List<OrderModel> rows=new ArrayList<>();
                if(data!=null)for(int i=0;i<data.length();i++){
                    JSONObject row=data.optJSONObject(i);
                    if(row!=null)rows.add(new OrderModel(row));
                }
                postIfCurrent(context,()->{if(generation==historyRequestGeneration.get())callback.done(result.ok()&&data!=null,rows,result.body.optJSONObject("nextCursor"));});
            }catch(Exception e){postIfCurrent(context,()->{if(generation==historyRequestGeneration.get())callback.done(false,Collections.emptyList(),null);});}
        });
    }

    private final ApiClient api = new ApiClient();
    private final SecureStore secure;
    private final AppState state = new AppState();
    // Background sync can be slow; user actions must never wait behind polling/config refreshes.
    private final ExecutorService backgroundWorker = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "cc-native-background"); t.setDaemon(true); return t;
    });
    // UI configuration must never occupy the order/change-sync lane.
    private final ExecutorService configWorker = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "cc-native-ui-config"); t.setDaemon(true); return t;
    });
    // Cache encryption/serialization is intentionally off the sync and UI paths and is debounced.
    private final ScheduledExecutorService cacheWorker = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "cc-native-cache"); t.setDaemon(true); return t;
    });
    private final ScheduledExecutorService heartbeatWorker = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "cc-native-device-heartbeat"); t.setDaemon(true); return t;
    });
    // Poll timing must not wake or queue work on Android's visual thread.
    private final ScheduledExecutorService pollWorker = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "cc-native-poll-timer"); t.setDaemon(true); return t;
    });
    private final AtomicBoolean heartbeatInFlight = new AtomicBoolean(false);
    private final AtomicBoolean configFetchInFlight = new AtomicBoolean(false);
    private volatile ScheduledFuture<?> heartbeatFuture;
    private volatile ScheduledFuture<?> pollFuture;
    private final AtomicLong cacheGeneration = new AtomicLong(0L);
    // Status transitions get their own fast lane. Multiple different orders can progress concurrently.
    private final ExecutorService orderWorker = Executors.newFixedThreadPool(4, r -> {
        Thread t = new Thread(r, "cc-native-order-action"); t.setDaemon(true); return t;
    });
    // Branch/availability mutations stay serialized per device to preserve version-based conflict safety.
    private final ExecutorService controlWorker = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "cc-native-control-action"); t.setDaemon(true); return t;
    });
    // Urgent order acknowledgements must not wait behind availability/area administration writes.
    private final ExecutorService noticeWorker = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "cc-native-notice-action"); t.setDaemon(true); return t;
    });
    private final ExecutorService printQueueWorker = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "cc-native-print-queue"); t.setDaemon(true); return t;
    });
    private final Set<String> transitionsInFlight = Collections.newSetFromMap(new ConcurrentHashMap<String,Boolean>());
    private final Handler main = new Handler(Looper.getMainLooper());
    private final AtomicBoolean polling = new AtomicBoolean(false);
    private final AtomicBoolean bootstrapping = new AtomicBoolean(false);
    private final Set<Listener> listeners = new CopyOnWriteArraySet<>();
    private volatile Listener compatibilityListener;
    private final Object sessionLock = new Object();
    private volatile SecureStore.Session session;
    private volatile boolean persistentSession;
    private long sessionEpoch;
    private long authAttemptEpoch;
    private volatile boolean started;
    private boolean pollScheduled;
    private volatile long uiConfigVersion;
    private volatile long lastUiConfigFetchMs;
    private volatile Boolean lastConnectionNotified;
    private volatile boolean branchDeviceOnline = true;
    private volatile long lastHeartbeatSuccessMs;
    private volatile long lastSyncAttemptMs;
    private volatile long lastSuccessfulSyncMs;
    private volatile String lastSyncError = "";
    private static final long UI_CONFIG_POLL_MS = 60_000L;
    private static final long CHANGE_POLL_IDLE_MS = 750L;
    private static final long CHANGE_POLL_MAX_BACKOFF_MS = 15_000L;
    private static final long RECONCILE_BOOTSTRAP_MS = 120_000L;
    private static final long SESSION_RENEW_WINDOW_MS = 7L * 24L * 60L * 60L * 1000L;
    private static final long SESSION_RENEW_RETRY_MS = 6L * 60L * 60L * 1000L;
    private static final long CACHE_DEBOUNCE_MS = 2200L;
    private static final long DEVICE_HEARTBEAT_MS = 10_000L;
    private static final long DEVICE_OFFLINE_AFTER_MS = 30_000L;
    private volatile long nextPollDelayMs = CHANGE_POLL_IDLE_MS;
    private volatile long lastReconcileBootstrapMs;
    private volatile long lastSessionRenewAttemptMs;

    NativeRepository(SecureStore secure) {
        this.secure = secure;
        state.loadDurableRevisionAcknowledgements(secure.loadRevisionAcknowledgements());
        session = secure.loadSession();
        persistentSession = session != null;
        if(session!=null)sessionEpoch=1L;
        uiConfigVersion = secure.loadUiConfigVersion();
        final SessionContext cachedContext=sessionContext();
        // Decryption and parsing of the state cache can be hundreds of KB on a busy branch. Restore
        // it ahead of bootstrap on the serial sync lane so Application.onCreate never stalls the UI.
        backgroundWorker.execute(() -> {
            if(cachedContext==null||!isCurrent(cachedContext))return;
            state.restore(secure.loadCache());
            reconcileAreaAssignments(cachedContext);
            if(isCurrent(cachedContext))changed(cachedContext,Collections.emptySet());
            else state.clear();
        });
    }

    // Compatibility for the existing Activity. New application/service owners should pair
    // addListener/removeListener so both surfaces can observe one repository safely.
    synchronized void setListener(Listener l) {
        Listener previous=compatibilityListener;
        compatibilityListener=l;
        if(previous!=null&&previous!=l)listeners.remove(previous);
        addListener(l);
    }
    void addListener(Listener l) {
        if(l==null||!listeners.add(l))return;
        Boolean connection=lastConnectionNotified;
        if(connection!=null)post(()->{if(listeners.contains(l))l.onConnectionChanged(connection.booleanValue(),connection.booleanValue()?"Live":"Sync delayed");});
        boolean health=branchDeviceOnline;
        post(()->{if(listeners.contains(l))l.onBranchDeviceHealthChanged(health);});
    }
    synchronized void removeListener(Listener l) { if(l!=null){listeners.remove(l);if(compatibilityListener==l)compatibilityListener=null;} }
    AppState state() { return state; }
    SecureStore.Session session() { return session; }
    boolean branchDeviceOnline() { return branchDeviceOnline; }
    long lastSyncAttemptMs() { return lastSyncAttemptMs; }
    long lastSuccessfulSyncMs() { return lastSuccessfulSyncMs; }
    long lastHeartbeatSuccessMs() { return lastHeartbeatSuccessMs; }
    String lastSyncError() { return lastSyncError; }
    boolean syncConnected() { return Boolean.TRUE.equals(lastConnectionNotified); }
    boolean hasSession() {
        SecureStore.Session s = session;
        // The backend is authoritative for expiry/revocation. Do not erase an encrypted device
        // session merely because the local clock says it expired: cold-start renewal may still
        // succeed, and an offline branch must retain its last confirmed state until the server replies.
        return s != null && s.token != null && !s.token.isEmpty();
    }

    void login(String username, String password, boolean keepSignedIn, LoginCallback cb) {
        final long authAttempt;
        synchronized(sessionLock){authAttempt=++authAttemptEpoch;}
        backgroundWorker.execute(() -> {
            try {
                ApiClient.Result r = api.login(username.trim(), password);
                if (!r.ok()) { postIfAuthAttempt(authAttempt,() -> cb.done(false, r.error("Could not sign in."), null)); return; }
                JSONObject user = r.body.optJSONObject("user");
                String token = r.body.optString("token", "");
                String expires = r.body.optString("expiresAt", "");
                if (user == null || token.isEmpty()) { postIfAuthAttempt(authAttempt,() -> cb.done(false, "Invalid login response.", null)); return; }
                String role = user.optString("role", r.body.optString("role", ""));
                if (!"Branch Manager".equals(role)) {
                    try { api.logout(token); } catch (Exception ignored) { }
                    postIfAuthAttempt(authAttempt,() -> cb.done(false, "This Android app is for Branch Manager accounts.", null));
                    return;
                }
                if (keepSignedIn) {
                    ApiClient.Result extended = api.extendSession(token);
                    if (!extended.ok()) {
                        try { api.logout(token); } catch (Exception ignored) { }
                        postIfAuthAttempt(authAttempt,() -> cb.done(false, extended.error("Could not enable Keep me signed in. Try again."), null));
                        return;
                    }
                    expires = extended.body.optString("expiresAt", expires);
                }
                SecureStore.Session loggedIn = new SecureStore.Session(token, OrderModel.deepCopy(user), expires);
                boolean installed=false;
                synchronized(sessionLock){
                    if(authAttemptEpoch==authAttempt){
                        // Invalidate every operation from the previous identity before replacing
                        // branch state. Holding the same lock through encrypted persistence also
                        // prevents a concurrent logout from clearing the newly saved session.
                        sessionEpoch++;
                        session=null;
                        printReviewRequired=false;
                        persistentSession=false;
                        state.clear();
                        state.loadDurableRevisionAcknowledgements(secure.loadRevisionAcknowledgements());
                        secure.clearCache();
                        persistentSession=keepSignedIn;
                        session=loggedIn;
                        if(keepSignedIn)secure.saveSession(token,user,expires);else secure.clearSession();
                        lastConnectionNotified=null;
                        lastHeartbeatSuccessMs=0L;
                        lastSyncAttemptMs=0L;lastSuccessfulSyncMs=0L;lastSyncError="";
                        branchDeviceOnline=true;
                        lastReconcileBootstrapMs=0L;
                        nextPollDelayMs=CHANGE_POLL_IDLE_MS;
                        lastSessionRenewAttemptMs=keepSignedIn?System.currentTimeMillis():0L;
                        installed=true;
                    }
                }
                if(!installed){try{api.logout(token);}catch(Exception ignored){}return;}
                SessionContext installedContext=sessionContext();
                postIfCurrent(installedContext,() -> cb.done(true, null, loggedIn));
            } catch (Exception e) {
                postIfAuthAttempt(authAttempt,() -> cb.done(false, friendly(e), null));
            }
        });
    }

    void bootstrap() {
        SessionContext initial = sessionContext(); if (initial == null) return;
        if(!bootstrapping.compareAndSet(false,true))return;
        backgroundWorker.execute(() -> {
            try {
                SessionContext active=renewPersistentSessionIfNeeded(initial,lastReconcileBootstrapMs==0L);
                if(active==null)return;
                lastSyncAttemptMs=System.currentTimeMillis();
                ApiClient.Result r = api.bootstrap(active.session.token);
                if(!isCurrent(active))return;
                if (r.status == 401) { expire(active); return; }
                if (!r.ok()) { String error=r.error("Could not refresh branch data.");recordSyncFailure(error);connection(active,false,error); return; }
                JSONObject user = r.body.optJSONObject("user");
                SessionContext responseContext=active;
                @SuppressWarnings("unchecked") final Set<String>[] changedHolder=new Set[]{Collections.emptySet()};
                if(!runIfCurrent(responseContext,()->{
                    changedHolder[0]=state.applyBootstrap(r.body);
                    api.acknowledgeOrdersCheckpoint(responseContext.session.token,r);
                    if(reconcileAreaAssignments(responseContext)){
                        Set<String> withAreas=new HashSet<>(changedHolder[0]);withAreas.add("cc6_branch_load");changedHolder[0]=withAreas;
                    }
                    if(user!=null){
                        SecureStore.Session refreshed=new SecureStore.Session(responseContext.session.token,OrderModel.deepCopy(user),responseContext.session.expiresAt);
                        session=refreshed;
                        if(persistentSession)secure.saveSession(refreshed.token,user,refreshed.expiresAt);
                    }
                    lastReconcileBootstrapMs=System.currentTimeMillis();
                }))return;
                SessionContext applied=sessionContext();
                recordSyncSuccess();persist(); connection(applied,true, "Live"); changed(applied,changedHolder[0]);
            } catch (Exception e) { if(isCurrent(initial)){String error=friendly(e);recordSyncFailure(error);connection(initial,false,error);} }
            finally{
                bootstrapping.set(false);
                // A new login may have requested bootstrap while an old identity was still in
                // flight. Run exactly one fresh bootstrap instead of making it wait for reconcile.
                if(started&&hasDifferentActiveEpoch(initial))bootstrap();
            }
        });
    }

    void refreshUiConfig() {
        queueUiConfigRefresh(true);
    }

    private void queueUiConfigRefresh(boolean force) {
        long now=System.currentTimeMillis();
        if(!force&&now-lastUiConfigFetchMs<UI_CONFIG_POLL_MS)return;
        if(!configFetchInFlight.compareAndSet(false,true))return;
        configWorker.execute(() -> {
            try{fetchUiConfig(force);}finally{configFetchInFlight.set(false);}
        });
    }

    private void fetchUiConfig(boolean force) {
        long now = System.currentTimeMillis();
        if (!force && now - lastUiConfigFetchMs < UI_CONFIG_POLL_MS) return;
        lastUiConfigFetchMs = now;
        try {
            ApiClient.Result r = api.uiConfig();
            if (!r.ok()) return;
            JSONObject config = r.body.optJSONObject("config");
            long version = r.body.optLong("version", 0L);
            if (config == null || version <= 0L || version == uiConfigVersion) return;
            uiConfigVersion = version;
            secure.saveUiConfig(config.toString());
            secure.saveUiConfigVersion(version);
            for(Listener l:listeners){JSONObject copy=OrderModel.deepCopy(config);post(()->{if(listeners.contains(l))l.onUiConfigChanged(copy,version);});}
        } catch (Exception ignored) { }
    }

    synchronized void startPolling() {
        started = true;
        startHeartbeat();
        schedulePoll(0L);
    }

    synchronized void stopPolling() {
        started = false;pollScheduled=false;
        ScheduledFuture<?> p=pollFuture;if(p!=null)p.cancel(false);pollFuture=null;
        ScheduledFuture<?> f=heartbeatFuture;if(f!=null)f.cancel(false);heartbeatFuture=null;
    }

    private synchronized void schedulePoll(long delayMs){
        if(!started||pollScheduled||polling.get())return;
        pollScheduled=true;
        pollFuture=pollWorker.schedule(pollRunnable,Math.max(0L,delayMs),TimeUnit.MILLISECONDS);
    }

    void onNetworkAvailable(){
        synchronized(this){
            nextPollDelayMs=CHANGE_POLL_IDLE_MS;
            if(!started)return;
            ScheduledFuture<?> p=pollFuture;if(p!=null&&!p.isDone())p.cancel(false);
            pollFuture=null;pollScheduled=false;
        }
        schedulePoll(0L);
    }

    private synchronized void startHeartbeat() {
        ScheduledFuture<?> f=heartbeatFuture;if(f!=null&&!f.isCancelled()&&!f.isDone())return;
        heartbeatFuture=heartbeatWorker.scheduleWithFixedDelay(this::sendHeartbeat,0L,DEVICE_HEARTBEAT_MS,TimeUnit.MILLISECONDS);
    }

    private void setBranchDeviceOnline(SessionContext expected,boolean online) {
        synchronized(sessionLock){if(!matchesSessionLocked(expected)||branchDeviceOnline==online)return;branchDeviceOnline=online;}
        for(Listener l:listeners)post(()->{if(isCurrent(expected)&&listeners.contains(l))l.onBranchDeviceHealthChanged(online);});
    }

    private void sendHeartbeat() {
        if(!started||!heartbeatInFlight.compareAndSet(false,true))return;
        long now=System.currentTimeMillis();SessionContext context=sessionContext();
        try{
            if(context==null)return;SecureStore.Session s=context.session;String branch=s.branch();if(branch==null||branch.trim().isEmpty())return;
            ApiClient.Result r=api.deviceHeartbeat(s.token,branch,secure.deviceId(),BuildConfig.VERSION_NAME,false);if(!isCurrent(context))return;
            if(r.ok()){if(runIfCurrent(context,()->lastHeartbeatSuccessMs=System.currentTimeMillis()))setBranchDeviceOnline(context,true);}
            else if(lastHeartbeatSuccessMs==0L||now-lastHeartbeatSuccessMs>=DEVICE_OFFLINE_AFTER_MS)setBranchDeviceOnline(context,false);
        }catch(Exception ignored){
            if(isCurrent(context)&&(lastHeartbeatSuccessMs==0L||now-lastHeartbeatSuccessMs>=DEVICE_OFFLINE_AFTER_MS))setBranchDeviceOnline(context,false);
        }finally{heartbeatInFlight.set(false);}
    }

    private final Runnable pollRunnable = new Runnable() {
        @Override public void run() {
            synchronized(NativeRepository.this){pollScheduled=false;if(!started)return;}
            SessionContext current=sessionContext();
            if(current==null){schedulePoll(500L);return;}
            if(!polling.compareAndSet(false,true)){schedulePoll(100L);return;}
            backgroundWorker.execute(() -> {
                SessionContext active=current;
                try {
                    active=renewPersistentSessionIfNeeded(active,false);if(active==null)return;
                    lastSyncAttemptMs=System.currentTimeMillis();
                    ApiClient.Result r=api.changes(active.session.token,state.changesSince());
                    if(!isCurrent(active))return;
                    if(r.status==401){expire(active);return;}
                    if(r.ok()){
                        @SuppressWarnings("unchecked") final Set<String>[] keysHolder=new Set[]{Collections.emptySet()};
                        SessionContext responseContext=active;
                        if(!runIfCurrent(responseContext,()->{
                            keysHolder[0]=state.applyChanges(r.body);
                            api.acknowledgeOrdersCheckpoint(responseContext.session.token,r);
                            if(reconcileAreaAssignments(responseContext)){
                                Set<String> withAreas=new HashSet<>(keysHolder[0]);withAreas.add("cc6_branch_load");keysHolder[0]=withAreas;
                            }
                        }))return;
                        Set<String> keys=keysHolder[0];if(!keys.isEmpty())persist();
                        recordSyncSuccess();nextPollDelayMs=CHANGE_POLL_IDLE_MS;
                        connection(responseContext,true,"Live"); if(!keys.isEmpty())changed(responseContext,keys);
                        long now=System.currentTimeMillis();
                        if(now-lastReconcileBootstrapMs>=RECONCILE_BOOTSTRAP_MS){lastReconcileBootstrapMs=now;bootstrap();}
                    } else {String error=r.error("Sync delayed");recordSyncFailure(error);increasePollBackoff();connection(active,false,error);}
                }catch(Exception e){if(isCurrent(active)){String error=friendly(e);recordSyncFailure(error);increasePollBackoff();connection(active,false,error);}}
                finally{
                    polling.set(false);
                    // Configuration refresh has its own cadence and is not enqueued after every order poll.
                    queueUiConfigRefresh(false);
                    schedulePoll(nextPollDelayMs+java.util.concurrent.ThreadLocalRandom.current().nextLong(0L,151L));
                }
            });
        }
    };

    void transition(OrderModel order, String newStatus, String reasonId, String cancelReason, String cancelDetails, OrderCallback cb) {
        SessionContext context=sessionContext(); if(context==null){post(()->cb.done(false,"Session expired.",null));return;}
        SecureStore.Session s=context.session;
        if(order==null||order.id==null||order.id.isEmpty()){post(()->cb.done(false,"Invalid order.",null));return;}
        // Cached pending flags are presentation hints only. The server evaluates the
        // locked current order so a stale screen cannot incorrectly block or allow an action.
        String action=OrderActionIntent.fromTransition(order.status,newStatus);
        if(action.isEmpty()){post(()->cb.done(false,"This order action is not supported.",null));return;}
        String fingerprint=OrderActionIntent.fingerprint(
            s.user.optString("id",s.user.optString("userId","")),s.role(),
            order.id,action,order.status,order.contentVersion,reasonId,cancelReason,cancelDetails
        );
        if(!transitionsInFlight.add(order.id)){post(()->cb.done(false,"This order is already updating.",null));return;}
        orderWorker.execute(() -> {
            try {
                if(!isCurrent(context))return;
                // Keystore encryption and a committed preferences write can block. Keep them off
                // the interaction thread while saving the command before the first network request.
                final String commandId=secure.orderActionId(fingerprint);
                if(commandId.isEmpty()){postIfCurrent(context,()->cb.done(false,"Could not save this action safely. Please try again.",null));return;}
                final OrderModel[] optimistic=new OrderModel[1];
                if(!runIfCurrent(context,()->optimistic[0]=state.beginOptimisticTransition(order.id,order.status,newStatus)))return;
                if(optimistic[0]==null){
                    bootstrap();
                    postIfCurrent(context,()->cb.done(false,"Order changed on another device. Refreshing.",null));
                    return;
                }
                changed(context,singleton("cc6_orders"));
                ApiClient.Result r;
                try {
                    r=api.orderAction(s.token,commandId,order.id,action,order.status,order.contentVersion,reasonId,cancelReason,cancelDetails);
                    if(OrderActionIntent.retryableTransportStatus(r.status)){
                        r=api.orderAction(s.token,commandId,order.id,action,order.status,order.contentVersion,reasonId,cancelReason,cancelDetails);
                    }
                } catch(Exception firstFailure) {
                    // The first request may have committed before its response was lost. Reusing
                    // the same durable command ID makes this a read-back, never a second action.
                    r=api.orderAction(s.token,commandId,order.id,action,order.status,order.contentVersion,reasonId,cancelReason,cancelDetails);
                }
                if(!isCurrent(context))return;
                if(actionRouteUnsupported(r)){
                    // Temporary rollout bridge only. A conflict from the legacy route is final;
                    // it is never auto-retried against content the operator has not reviewed.
                    r=api.transition(s.token,order.id,order.status,order.contentVersion,newStatus,reasonId,cancelReason,cancelDetails);
                }
                if(!isCurrent(context))return;
                final ApiClient.Result response=r;
                if(response.status==401){secure.clearOrderAction(fingerprint,commandId);expire(context);post(()->cb.done(false,"Session expired.",null));return;}
                final JSONObject updated=response.body.optJSONObject("order")!=null
                    ?response.body.optJSONObject("order"):response.body.optJSONObject("currentOrder");
                if(!response.ok()){
                    final JSONObject currentJson=updated;
                    final String currentUpdatedAt=response.body.optString("updatedAt","");
                    if(!runIfCurrent(context,()->{
                        state.rollbackOptimisticTransition(order.id);
                        if(currentJson!=null)state.upsertOrder(currentJson,currentUpdatedAt);
                    }))return;
                    if(!OrderActionIntent.retryableTransportStatus(response.status))secure.clearOrderAction(fingerprint,commandId);
                    persist();
                    final OrderModel current=currentJson==null?null:new OrderModel(currentJson);
                    String error=response.error("Status update failed.");
                    postIfCurrent(context,()->cb.done(false,error,current));
                    changed(context,singleton("cc6_orders"));
                    if(currentJson==null)bootstrap();
                    return;
                }
                if(updated==null){
                    if(!runIfCurrent(context,()->state.rollbackOptimisticTransition(order.id)))return;
                    // Keep the command ID: the server may have applied the action even though its
                    // response was incomplete. The next press safely reads the same result back.
                    postIfCurrent(context,()->cb.done(false,"The action result could not be confirmed. Please try again.",null));
                    changed(context,singleton("cc6_orders"));bootstrap();return;
                }
                if(!runIfCurrent(context,()->state.upsertOrder(updated,response.body.optString("updatedAt",""))))return;
                secure.clearOrderAction(fingerprint,commandId);
                persist();OrderModel model=new OrderModel(updated);postIfCurrent(context,()->cb.done(true,null,model));
                changed(context,singleton("cc6_orders"));
            }catch(Exception e){
                // Keep the durable command ID after an ambiguous transport failure. A later press
                // reuses it, so an already-committed action cannot be duplicated.
                if(runIfCurrent(context,()->state.rollbackOptimisticTransition(order.id))){
                    postIfCurrent(context,()->cb.done(false,"Connection was interrupted. Press the action again to confirm safely.",null));
                    changed(context,singleton("cc6_orders"));bootstrap();
                }
            }
            finally{transitionsInFlight.remove(order.id);}
        });
    }

    private boolean actionRouteUnsupported(ApiClient.Result result) {
        if(result==null||result.status!=404)return false;
        if(!result.body.optString("code","").trim().isEmpty())return false;
        return "not found".equalsIgnoreCase(result.body.optString("error","").trim());
    }

    private String transitionConflictMessage(OrderModel current, String newStatus, String fallback) {
        if(current==null)return fallback;
        if(current.hasPendingRevision())return "A pending order modification requires branch approval before this action.";
        if("dispatched".equals(newStatus)&&current.hasPendingNoteNotice())return "A pending order note must be acknowledged before dispatch.";
        return "Order status is now "+current.status+".";
    }

    void updateBranchBusy(String branch, boolean busy, SimpleCallback cb) {
        branchOps(branch, Boolean.valueOf(busy), null, cb);
    }
    void adjustBranchDelay(String branch,int delta,boolean reset,SimpleCallback cb){durableBranchCommand(branch,"",delta,reset,cb);}
    void requestManualPrint(String orderId,SimpleCallback cb){SessionContext c=sessionContext();if(c==null){post(()->cb.done(false,"Session expired"));return;}durableBranchCommand(c.session.branch(),orderId,0,false,cb);}
    private void durableBranchCommand(String branch,String orderId,int delta,boolean reset,SimpleCallback cb){
        SessionContext context=sessionContext();if(context==null){post(()->cb.done(false,"Session expired"));return;}
        boolean manual=!orderId.isEmpty();String scope=context.session.user.optString("id")+":"+branch+":"+(manual?"print:"+orderId:"delay");
        controlWorker.execute(()->{
            try{
                JSONObject intent=new JSONObject();intent.put("branch",branch);
                if(manual)intent.put("orderId",orderId);else{intent.put("action","delay");intent.put("delta",delta);intent.put("reset",reset);}
                JSONObject command=secure.branchCommand(scope,intent),payload=new JSONObject(command.getJSONObject("intent").toString());payload.put("requestId",command.getString("requestId"));
                if(!isCurrent(context))return;
                ApiClient.Result r=api.durableBranchCommand(context.session.token,manual,payload);
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);return;}
                if(!r.ok()){postIfCurrent(context,()->cb.done(false,r.error("Command unconfirmed; retry the same action")));return;}
                secure.finishBranchCommand(scope);
                JSONObject whole=r.body.optJSONObject("state");
                if(!manual&&whole!=null)runIfCurrent(context,()->state.replaceKey("cc6_branch_load",whole,r.body.optString("updatedAt","")));
                postIfCurrent(context,()->cb.done(true,null));if(!manual){changed(context,singleton("cc6_branch_load"));bootstrap();}
            }catch(Exception e){postIfCurrent(context,()->cb.done(false,friendly(e)));}
        });
    }
    private void branchOps(String branch, Boolean busy, Integer delay, SimpleCallback cb) {
        SessionContext context=sessionContext();if(context==null){post(()->cb.done(false,"Session expired."));return;}SecureStore.Session s=context.session;
        controlWorker.execute(() -> {
            try {
                if(!isCurrent(context))return;
                ApiClient.Result r=api.branchOps(s.token,branch,busy,delay);
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);post(()->cb.done(false,"Session expired."));return;}
                if(!r.ok()){postIfCurrent(context,()->cb.done(false,r.error("Could not update branch status.")));return;}
                JSONObject whole=r.body.optJSONObject("state");
                if(!runIfCurrent(context,()->{
                    if(whole!=null)state.replaceKey("cc6_branch_load",whole,r.body.optString("updatedAt",""));
                    else {
                        JSONObject all=state.branchLoadAll();JSONObject x=all.optJSONObject(branch);if(x==null)x=new JSONObject();
                        try{if(busy!=null)x.put("manualBusy",busy.booleanValue());if(delay!=null)x.put("delayMinutes",delay.intValue());all.put(branch,x);}catch(Exception ignored){}
                        state.replaceKey("cc6_branch_load",all,r.body.optString("updatedAt",""));
                    }
                }))return;
                // Let the initiating screen clear its optimistic marker before the authoritative
                // state notification renders, avoiding two full UI passes for one button press.
                persist();postIfCurrent(context,()->cb.done(true,null));changed(context,singleton("cc6_branch_load"));
            }catch(Exception e){if(isCurrent(context))postIfCurrent(context,()->cb.done(false,friendly(e)));}
        });
    }

    void setAvailability(String branch, String sku, boolean available, SimpleCallback cb) {
        SessionContext context=sessionContext();if(context==null){post(()->cb.done(false,"Session expired."));return;}SecureStore.Session s=context.session;
        controlWorker.execute(() -> {
            try {
                ApiClient.Result r=api.setAvailability(s.token,branch,sku,available);
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);post(()->cb.done(false,"Session expired."));return;}
                if(!r.ok()){postIfCurrent(context,()->cb.done(false,r.error("Could not update availability.")));return;}
                JSONObject authoritative=r.body.optJSONObject("state");
                if(authoritative==null){bootstrap();postIfCurrent(context,()->cb.done(false,"Availability was saved, but refresh is required."));return;}
                if(!runIfCurrent(context,()->state.replaceKey("cc6_avail",authoritative,r.body.optString("updatedAt",""))))return;
                persist();postIfCurrent(context,()->cb.done(true,null));changed(context,singleton("cc6_avail"));
            }catch(Exception e){if(isCurrent(context))postIfCurrent(context,()->cb.done(false,friendly(e)));}
        });
    }

    void setModifierAvailability(String branch, String sku, String option, boolean available, SimpleCallback cb) {
        final SessionContext context=sessionContext();if(context==null){post(()->cb.done(false,"Not signed in."));return;}final SecureStore.Session s=context.session;
        controlWorker.execute(() -> {
            try {
                ApiClient.Result r=api.setModifierAvailability(s.token,branch,sku,option,available);
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);return;}
                if(!r.ok()){postIfCurrent(context,()->cb.done(false,r.error("Could not update modifier availability.")));return;}
                JSONObject authoritative=r.body.optJSONObject("state");
                if(authoritative==null){bootstrap();postIfCurrent(context,()->cb.done(false,"Modifier availability was saved, but refresh is required."));return;}
                state.replaceKey("cc6_modifier_avail",authoritative,r.body.optString("updatedAt",IsoTime.now()));persist();changed(context,singleton("cc6_modifier_avail"));postIfCurrent(context,()->cb.done(true,null));
            } catch(Exception e){postIfCurrent(context,()->cb.done(false,friendly(e)));}
        });
    }

    void resetBranchOperations(String branch, String target, SimpleCallback cb) {
        final SessionContext context=sessionContext();if(context==null){post(()->cb.done(false,"Not signed in."));return;}final SecureStore.Session s=context.session;
        controlWorker.execute(() -> {
            try {
                ApiClient.Result r=api.resetBranchOperations(s.token,branch,target);
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);return;}
                if(!r.ok()){postIfCurrent(context,()->cb.done(false,r.error("Could not reset branch operations.")));return;}
                String key="items".equals(target)?"cc6_avail":"modifiers".equals(target)?"cc6_modifier_avail":"cc6_branch_load";
                JSONObject authoritative=r.body.optJSONObject("state");
                if(authoritative!=null)state.replaceKey(key,authoritative,r.body.optString("updatedAt",IsoTime.now()));
                persist();changed(context,singleton(key));postIfCurrent(context,()->cb.done(true,null));
            } catch(Exception e){postIfCurrent(context,()->cb.done(false,friendly(e)));}
        });
    }

    void updateAreaOverride(String branch, String areaKey, boolean closed, int extraMinutes, SimpleCallback cb) {
        SessionContext context=sessionContext();if(context==null){post(()->cb.done(false,"Session expired."));return;}SecureStore.Session s=context.session;
        controlWorker.execute(() -> {
            try {
                ApiClient.Result r=api.updateAreaOverride(s.token,branch,areaKey,closed,extraMinutes);
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);post(()->cb.done(false,"Session expired."));return;}
                if(!r.ok()){postIfCurrent(context,()->cb.done(false,r.error("Could not update area status.")));return;}
                JSONObject authoritative=r.body.optJSONObject("state");
                if(authoritative==null){bootstrap();postIfCurrent(context,()->cb.done(false,"Area status was saved, but refresh is required."));return;}
                if(!runIfCurrent(context,()->state.replaceKey("cc6_branch_load",authoritative,r.body.optString("updatedAt",""))))return;
                persist();postIfCurrent(context,()->cb.done(true,null));changed(context,singleton("cc6_branch_load"));
            }catch(Exception e){if(isCurrent(context))postIfCurrent(context,()->cb.done(false,friendly(e)));}
        });
    }

    void acknowledgeRevision(OrderModel order, OrderCallback cb) {
        resolveRevision(order,"approve",null,null,cb);
    }

    void rejectRevision(OrderModel order,String reasonId,String reason,OrderCallback cb) {
        resolveRevision(order,"reject",reasonId,reason,cb);
    }

    private void resolveRevision(OrderModel order,String decision,String reasonId,String reason,OrderCallback cb) {
        if(order==null||!order.hasPendingRevision()){post(()->cb.done(false,"This order no longer has a pending revision.",null));return;}
        boolean reject="reject".equalsIgnoreCase(decision);
        if(reject&&((reasonId==null||reasonId.trim().isEmpty())||(reason==null||reason.trim().isEmpty()))){post(()->cb.done(false,"Select a modification rejection reason.",null));return;}
        String expectedIdentity=AppState.revisionIdentity(order.raw);
        String eventId=order.revision==null?"":order.revision.optString("eventId",order.revision.optString("id",order.revision.optString("at",""))).trim();
        if(eventId.isEmpty()){post(()->cb.done(false,"This revision has no event ID. Refresh before resolving it.",null));return;}
        SessionContext context=sessionContext();if(context==null){post(()->cb.done(false,"Session expired.",null));return;}SecureStore.Session s=context.session;
        noticeWorker.execute(() -> {
            try {
                ApiClient.Result r=api.resolveOrderEvent(s.token,order.id,"revision",eventId,reject?"reject":"approve",reasonId,reason,s.branch());
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);post(()->cb.done(false,"Session expired.",null));return;}
                if(r.status==409){bootstrap();postIfCurrent(context,()->cb.done(false,"A newer order modification arrived. Refreshed.",null));return;}
                if(!r.ok()){postIfCurrent(context,()->cb.done(false,r.error(reject?"Could not reject modification.":"Could not approve modification."),null));return;}
                JSONObject updated=r.body.optJSONObject("order");
                if(updated==null){bootstrap();postIfCurrent(context,()->cb.done(false,"Modification decision was saved, but refresh is required.",null));return;}
                OrderModel model=new OrderModel(updated);
                if(!runIfCurrent(context,()->{
                    state.upsertOrder(updated,r.body.optString("updatedAt",""));
                    if(!reject){state.markRevisionAcknowledgedLocally(model);secure.rememberRevisionAcknowledgement(expectedIdentity);}
                }))return;
                persist();postIfCurrent(context,()->cb.done(true,null,model));changed(context,singleton("cc6_orders"));
            }catch(Exception e){if(isCurrent(context))postIfCurrent(context,()->cb.done(false,friendly(e),null));}
        });
    }

    private volatile boolean printReviewRequired;
    boolean needsPrintReview(){return printReviewRequired;}

    private void updatePrintReviewRequired(SessionContext expected, boolean required) {
        synchronized(sessionLock){
            if(!matchesSessionLocked(expected)||printReviewRequired==required)return;
            printReviewRequired=required;
        }
        changed(expected,singleton("print_review"));
    }

    void claimPrintJobs(int limit, PrintJobsCallback cb) {
        SessionContext context=sessionContext();
        if(context==null){post(()->cb.done(false,"Session expired.",new JSONArray()));return;}
        SecureStore.Session s=context.session;
        String branch=s.branch();
        if(branch==null||branch.trim().isEmpty()){post(()->cb.done(false,"This device has no assigned branch.",new JSONArray()));return;}
        printQueueWorker.execute(()->{
            try{
                ApiClient.Result r=api.claimPrintJobs(s.token,branch,secure.deviceId(),limit);
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);post(()->cb.done(false,"Session expired.",new JSONArray()));return;}
                if(!r.ok()){postIfCurrent(context,()->cb.done(false,r.error("Could not load the print queue."),new JSONArray()));return;}
                Object review=r.body.opt("reviewRequired");
                if(review instanceof Boolean)updatePrintReviewRequired(context,(Boolean)review);
                JSONArray jobs=r.body.optJSONArray("jobs");
                JSONArray safe=jobs==null?new JSONArray():new JSONArray(jobs.toString());
                postIfCurrent(context,()->cb.done(true,null,safe));
            }catch(Exception e){if(isCurrent(context))postIfCurrent(context,()->cb.done(false,friendly(e),new JSONArray()));}
        });
    }

    void completePrintJob(String jobId, int attempt, boolean success, String error, SimpleCallback cb) {
        String id=jobId==null?"":jobId.trim();
        if(id.isEmpty()){post(()->cb.done(false,"Print job ID is missing."));return;}
        SessionContext context=sessionContext();
        if(context==null){post(()->cb.done(false,"Session expired."));return;}
        SecureStore.Session s=context.session;
        String branch=s.branch();
        printQueueWorker.execute(()->{
            try{
                ApiClient.Result r=api.completePrintJob(s.token,branch,secure.deviceId(),id,attempt,success,error);
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);post(()->cb.done(false,"Session expired."));return;}
                if(!r.ok()){postIfCurrent(context,()->cb.done(false,r.error("Could not complete the print job.")));return;}
                postIfCurrent(context,()->cb.done(true,null));
            }catch(Exception e){if(isCurrent(context))postIfCurrent(context,()->cb.done(false,friendly(e)));}
        });
    }

    void reviewPrintJobs(String id,int attempt,String decision,PrintJobsCallback cb) {
        SessionContext context=sessionContext();
        if(context==null){post(()->cb.done(false,"Session expired",new JSONArray()));return;}
        printQueueWorker.execute(()->{
            try{
                ApiClient.Result r=api.reviewPrintJob(context.session.token,context.session.branch(),id,attempt,decision);
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);return;}
                JSONArray jobs=r.body.optJSONArray("jobs");
                if(r.ok()&&jobs!=null)updatePrintReviewRequired(context,jobs.length()>0);
                postIfCurrent(context,()->cb.done(r.ok(),r.ok()?null:r.error("Print review failed"),jobs==null?new JSONArray():jobs));
            }catch(Exception e){postIfCurrent(context,()->cb.done(false,friendly(e),new JSONArray()));}
        });
    }

    void acknowledgeCancellation(OrderModel order, OrderCallback cb) {
        acknowledgeOrderNotice(order,"cancel","Could not acknowledge cancellation.",cb);
    }

    void acknowledgeNote(OrderModel order, OrderCallback cb) {
        acknowledgeOrderNotice(order,"note","Could not acknowledge order note.",cb);
    }

    private void acknowledgeOrderNotice(OrderModel order,String kind,String errorText,OrderCallback cb){
        if(order==null){post(()->cb.done(false,"Order not found.",null));return;}
        String expectedIdentity=AppState.noticeIdentity(order.raw,kind);
        if(expectedIdentity.isEmpty()){post(()->cb.done(false,"This notice is no longer available.",null));return;}
        String eventId="note".equals(kind)?order.noteNoticeId():order.cancelNoticeAt;
        if(eventId==null||eventId.trim().isEmpty()){post(()->cb.done(false,"This notice has no event ID. Refresh before acknowledging it.",null));return;}
        eventId=eventId.trim();
        SessionContext context=sessionContext();if(context==null){post(()->cb.done(false,"Session expired.",null));return;}SecureStore.Session s=context.session;
        final String expectedEventId=eventId;
        noticeWorker.execute(()->{
            try{
                ApiClient.Result r=api.acknowledgeOrderEvent(s.token,order.id,kind,expectedEventId,s.branch());
                if(!isCurrent(context))return;
                if(r.status==401){expire(context);post(()->cb.done(false,"Session expired.",null));return;}
                if(r.status==409){bootstrap();postIfCurrent(context,()->cb.done(false,"A newer order notice arrived. Refreshed.",null));return;}
                if(!r.ok()){postIfCurrent(context,()->cb.done(false,r.error(errorText),null));return;}
                JSONObject updated=r.body.optJSONObject("order");
                if(updated==null){bootstrap();postIfCurrent(context,()->cb.done(false,"Notice was saved, but refresh is required.",null));return;}
                OrderModel model=new OrderModel(updated);
                if(!runIfCurrent(context,()->{
                    state.upsertOrder(updated,r.body.optString("updatedAt",""));
                    state.markNoticeAcknowledgedLocally(model,kind);
                    secure.rememberRevisionAcknowledgement(expectedIdentity);
                }))return;
                persist();postIfCurrent(context,()->cb.done(true,null,model));changed(context,singleton("cc6_orders"));
            }catch(Exception e){if(isCurrent(context))postIfCurrent(context,()->cb.done(false,friendly(e),null));}
        });
    }

    void logout(SimpleCallback cb) {
        SessionContext context=sessionContext();SecureStore.Session s=context==null?null:context.session;
        final long logoutAttempt;
        synchronized(sessionLock){
            logoutAttempt=++authAttemptEpoch;sessionEpoch++;session=null;persistentSession=false;
            printReviewRequired=false;
            lastConnectionNotified=null;lastSessionRenewAttemptMs=0L;lastHeartbeatSuccessMs=0L;lastSyncAttemptMs=0L;lastSuccessfulSyncMs=0L;lastSyncError="";branchDeviceOnline=true;nextPollDelayMs=CHANGE_POLL_IDLE_MS;
            secure.clearSession();state.clear();secure.clearCache();
        }
        stopPolling();
        if(s==null){postIfAuthAttempt(logoutAttempt,()->cb.done(true,null));return;}
        backgroundWorker.execute(()->{
            if(isAuthAttemptCurrent(logoutAttempt)){try{String b=s.branch();if(b!=null&&!b.trim().isEmpty())api.deviceHeartbeat(s.token,b,secure.deviceId(),BuildConfig.VERSION_NAME,true);}catch(Exception ignored){}}
            try{api.logout(s.token);}catch(Exception ignored){}
            postIfAuthAttempt(logoutAttempt,()->cb.done(true,null));
        });
    }

    void shutdown(){
        historyRequestGeneration.incrementAndGet();historyWorker.shutdownNow();
        stopPolling();
        // Flush the latest confirmed state once on exit; normal operation uses debounced background writes.
        try{secure.saveCache(state.cacheJson());}catch(Throwable ignored){}
        listeners.clear();compatibilityListener=null;
        backgroundWorker.shutdownNow();configWorker.shutdownNow();orderWorker.shutdownNow();controlWorker.shutdownNow();noticeWorker.shutdownNow();printQueueWorker.shutdownNow();cacheWorker.shutdownNow();heartbeatWorker.shutdownNow();pollWorker.shutdownNow();
    }

    private void persist(){
        final long ticket=cacheGeneration.incrementAndGet();
        cacheWorker.schedule(() -> {
            if(ticket!=cacheGeneration.get())return;
            try{secure.saveCache(state.cacheJson());}catch(Throwable ignored){}
        },CACHE_DEBOUNCE_MS,TimeUnit.MILLISECONDS);
    }
    private boolean reconcileAreaAssignments(SessionContext context){
        if(context==null||!isCurrent(context))return false;
        String branch=context.session.branch();if(branch==null||branch.trim().isEmpty())return false;
        JSONArray current=state.branchAreaAssignments(branch);
        if(current!=null){secure.saveAreaAssignments(branch,current);return false;}
        JSONArray durable=secure.loadAreaAssignments(branch);
        return durable!=null&&state.restoreBranchAreaAssignments(branch,durable);
    }
    private void changed(SessionContext expected,Set<String> keys){Set<String> safe=keys==null?Collections.emptySet():Collections.unmodifiableSet(new HashSet<>(keys));for(Listener l:listeners)post(()->{if(isCurrent(expected)&&listeners.contains(l))l.onStateChanged(safe);});}
    private void recordSyncSuccess(){lastSuccessfulSyncMs=System.currentTimeMillis();lastSyncError="";}
    private void recordSyncFailure(String error){lastSyncError=error==null?"Sync delayed":error;}
    private void connection(SessionContext expected,boolean online,String msg){
        synchronized(sessionLock){if(!matchesSessionLocked(expected))return;Boolean previous=lastConnectionNotified;if(previous!=null&&previous.booleanValue()==online)return;lastConnectionNotified=Boolean.valueOf(online);}
        for(Listener l:listeners)post(()->{if(isCurrent(expected)&&listeners.contains(l))l.onConnectionChanged(online,msg);});
    }

    private static final class SessionContext{
        final SecureStore.Session session;final long epoch;final String identity;
        SessionContext(SecureStore.Session session,long epoch){this.session=session;this.epoch=epoch;this.identity=sessionIdentity(session);}
    }
    private SessionContext sessionContext(){synchronized(sessionLock){return session==null?null:new SessionContext(session,sessionEpoch);}}
    private boolean matchesSessionLocked(SessionContext expected){return expected!=null&&session!=null&&sessionEpoch==expected.epoch&&expected.identity.equals(sessionIdentity(session));}
    private boolean hasDifferentActiveEpoch(SessionContext expected){synchronized(sessionLock){return session!=null&&(expected==null||sessionEpoch!=expected.epoch);}}
    private boolean isCurrent(SessionContext expected){synchronized(sessionLock){return matchesSessionLocked(expected);}}
    private boolean runIfCurrent(SessionContext expected,Runnable action){synchronized(sessionLock){if(!matchesSessionLocked(expected))return false;action.run();return true;}}
    private boolean replaceSessionIfCurrent(SessionContext expected,SecureStore.Session replacement){
        synchronized(sessionLock){if(!matchesSessionLocked(expected))return false;session=replacement;if(persistentSession)secure.saveSession(replacement.token,replacement.user,replacement.expiresAt);return true;}
    }
    private SessionContext renewPersistentSessionIfNeeded(SessionContext expected,boolean coldStart) throws Exception{
        if(expected==null)return null;
        synchronized(sessionLock){if(!matchesSessionLocked(expected))return null;if(!persistentSession)return expected;}
        long now=System.currentTimeMillis(),expiry=OrderModel.parseMs(expected.session.expiresAt);
        boolean due=expiry<=0L||expiry-now<=SESSION_RENEW_WINDOW_MS;
        if(!due)return expected;
        if(!coldStart&&now-lastSessionRenewAttemptMs<SESSION_RENEW_RETRY_MS)return expected;
        if(!runIfCurrent(expected,()->lastSessionRenewAttemptMs=now))return null;
        ApiClient.Result extended;
        try{extended=api.extendSession(expected.session.token);}
        catch(Exception e){runIfCurrent(expected,()->{if(lastSessionRenewAttemptMs==now)lastSessionRenewAttemptMs=0L;});throw e;}
        if(!isCurrent(expected))return null;
        if(!extended.ok()){
            // Preserve the encrypted session through a transient renewal outage. Authentication
            // failures are still confirmed by bootstrap/changes and expire authoritatively.
            if(extended.status==429||extended.status>=500){
                runIfCurrent(expected,()->{if(lastSessionRenewAttemptMs==now)lastSessionRenewAttemptMs=0L;});
                throw new Exception(extended.error("Could not renew the saved session."));
            }
            return expected;
        }
        String expires=extended.body.optString("expiresAt",expected.session.expiresAt);
        SecureStore.Session renewed=new SecureStore.Session(expected.session.token,OrderModel.deepCopy(expected.session.user),expires);
        if(!replaceSessionIfCurrent(expected,renewed))return null;
        return new SessionContext(renewed,expected.epoch);
    }
    private void increasePollBackoff(){nextPollDelayMs=Math.min(CHANGE_POLL_MAX_BACKOFF_MS,Math.max(1_500L,nextPollDelayMs*2L));}
    private void expire(SessionContext expected){
        final long expiredAttempt;
        synchronized(sessionLock){
            if(!matchesSessionLocked(expected))return;
            expiredAttempt=++authAttemptEpoch;sessionEpoch++;session=null;persistentSession=false;
            printReviewRequired=false;
            lastConnectionNotified=null;lastSessionRenewAttemptMs=0L;lastHeartbeatSuccessMs=0L;lastSyncAttemptMs=0L;lastSuccessfulSyncMs=0L;lastSyncError="";branchDeviceOnline=true;nextPollDelayMs=CHANGE_POLL_IDLE_MS;
            secure.clearSession();state.clear();secure.clearCache();
        }
        stopPolling();
        for(Listener l:listeners)post(()->{if(isLoggedOutGeneration(expiredAttempt)&&listeners.contains(l))l.onSessionExpired();});
    }
    private boolean isAuthAttemptCurrent(long expected){synchronized(sessionLock){return authAttemptEpoch==expected;}}
    private boolean isLoggedOutGeneration(long expected){synchronized(sessionLock){return authAttemptEpoch==expected&&session==null;}}
    private void postIfAuthAttempt(long expected,Runnable r){post(()->{if(isAuthAttemptCurrent(expected))r.run();});}
    private void postIfCurrent(SessionContext expected,Runnable r){post(()->{if(isCurrent(expected))r.run();});}
    private static String sessionIdentity(SecureStore.Session value){
        if(value==null)return "";JSONObject user=value.user;
        return String.valueOf(value.token)+"\n"+String.valueOf(user.opt("id"))+"\n"+user.optString("username","")+"\n"+value.branch()+"\n"+value.role();
    }
    private void post(Runnable r){main.post(r);}
    private static Set<String> singleton(String key){HashSet<String>s=new HashSet<>();s.add(key);return Collections.unmodifiableSet(s);}
    private static String friendly(Exception e){String m=e.getMessage();if(m==null||m.trim().isEmpty())return "Network connection failed.";if(m.toLowerCase().contains("unable to resolve")||m.toLowerCase().contains("failed to connect"))return "No internet connection.";return m;}
}
