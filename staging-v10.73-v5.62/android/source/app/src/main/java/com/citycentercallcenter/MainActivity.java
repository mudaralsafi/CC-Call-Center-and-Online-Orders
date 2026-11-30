package com.citycentercallcenter;

import android.Manifest;
import android.app.Activity;
import android.app.DatePickerDialog;
import android.app.Dialog;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.util.Log;
import android.os.Bundle;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewPropertyAnimator;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.view.animation.DecelerateInterpolator;
import android.view.inputmethod.InputMethodManager;
import android.widget.BaseAdapter;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Date;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.HashMap;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ConcurrentHashMap;

public class MainActivity extends Activity implements NativeRepository.Listener {
    private static final int NOTIFICATION_PERMISSION_REQUEST = 4201;
    private enum Screen { HOME, BRANCH_STATUS, AVAILABILITY, MODIFIER_AVAILABILITY, AREAS, HISTORY, SETTINGS, PRINTER }
    private CityCenterApp app;
    private SecureStore secure;
    private NativeRepository repo;
    private Language lang;
    private final SunmiPrinterController printer=new SunmiPrinterController();
    private AlarmController alarm;
    private ReceiptRenderer receiptRenderer;
    private final ExecutorService printerWorker=Executors.newSingleThreadExecutor(r->{Thread t=new Thread(r,"cc-native-printer");t.setDaemon(true);return t;});
    private final Handler main=new Handler(Looper.getMainLooper());
    private final Set<String> orderActionsInFlight=new HashSet<>();
    private final Set<Dialog> operatorDialogs=new HashSet<>();
    private final IncomingOrderQueue incomingOrders=new IncomingOrderQueue();
    private IncomingOrderAlert incomingAlert;
    private OrderModel incomingDisplayedOrder;
    private String incomingOrderId="";
    private TextView incomingBanner;
    private boolean historyRefreshAfterAlert;
    private final Set<String> printJobsInFlight=Collections.newSetFromMap(new ConcurrentHashMap<String,Boolean>());
    private View homePage;
    private boolean homeDirty;
    private Screen renderedScreen;
    private Bitmap brandLogo;
    private final Map<Screen,TextView> drawerPageViews=new java.util.EnumMap<>(Screen.class);

    private FrameLayout root;
    private LinearLayout shell;
    private FrameLayout content;
    private TextView toolbarTitle;
    private TextView connectionChip,toolbarHome;
    private FrameLayout drawerLayer;
    private LinearLayout drawerPanel;
    private ScrollView drawerScroll;
    private View drawerScrim;
    private boolean drawerOpen;
    private TextView feedbackBanner;
    private Runnable feedbackHideRunnable;
    private Screen screen=Screen.HOME;

    private ScrollView homeScroll;
    private LinearLayout homeList;
    private final Map<String,TextView> homeTimerViews=new HashMap<>();
    private final Map<String,OrderModel> homeRenderedOrders=new HashMap<>();
    private final Map<String,View> homeCardViews=new HashMap<>();
    private LinearLayout homeEmpty;
    private TextView homeEmptyTitle,homeEmptySubtitle;
    private boolean upcoming;
    private TextView tabActive,tabUpcoming;
    private LinearLayout branchStatusPanel;
    private TextView branchStatusValue,branchActiveValue,branchDelayValue,branchStatusIndicator,branchUnavailableAlertText,branchUnavailableAlertCount;
    private LinearLayout branchUnavailableAlert;
    private LinearLayout branchAreaAlertRow;
    private TextView branchClosedAreasAlert,branchExtraAreasAlert;
    private TextView branchPageStatusValue,branchPageDelayValue,busyButton,resetDelayButton,branchDelay15Button,branchDelay30Button;
    private Boolean optimisticManualBusy;
    private Integer optimisticBranchDelay;

    private EditText availabilitySearch;
    private LinearLayout categoryRow;
    private LinearLayout availabilityList;
    private TextView availabilityResetButton,modifierResetButton,areaResetButton;
    private ListView areaList;
    private AreaAdapter areaAdapter;
    private TextView areaSummary, areaEmpty, areaRetry;
    private String availabilityCategory="";
    private String availabilityFilter="all";
    private String availabilityQuery="";
    private TextView filterAll,filterAvailable,filterUnavailable;
    private final Set<String> availabilityBusy=new HashSet<>();
    private EditText modifierSearch,areaSearch;
    private LinearLayout modifierList;
    private String modifierQuery="",modifierFilter="all",modifierExpandedGroupId="",areaQuery="",areaFilter="all";
    private final Set<String> modifierBusy=new HashSet<>();
    private final Set<String> areaBusy=new HashSet<>();
    private final Map<String,JSONObject> optimisticAreaOverrides=new HashMap<>();

    private EditText historySearch;
    private ListView historyList;
    private HistoryAdapter historyAdapter;
    private LinearLayout historyNavigation;
    private TextView historyPreviousButton, historyNextButton, historyMessage, historyRetry;
    private String historyKind="delivered";
    private String historyQuery="";
    private TextView historyDelivered,historyCancelled,historyFailed,historyDateButton,historyDateClear;
    private String historyDateKey="";
    private TextView printerStatusText,printerTestResult,diagnosticsText,soundTestButton,soundTestResult;
    private String lastPrinterTestMessage="",lastSoundTestMessage="";
    private boolean lastPrinterTestOk,lastSoundTestOk;
    private String printerStatus="";
    private boolean printerStatusLoading;
    private long lastPrinterStatusCheckMs;
    private BranchDialog orderNoticeDialog;
    private String orderNoticeKey="";
    private String orderNoticeType="";
    private String orderNoticeOrderId="";
    private BranchDialog terminalExitDialog;

    private boolean serverSyncConfirmed;
    private boolean hasConnectionState;
    private boolean lastConnectionOnline;
    private long lastUiConfigKickMs;
    private long alarmRenderGeneration;
    private long historyRenderGeneration;
    private boolean historyRefreshPending;
    private JSONObject historyCursor;
    private final ArrayList<JSONObject> historyPrevious=new ArrayList<>();
    private String historyFilterKey="";
    private boolean historyLoading;
    private final Map<String,View> availabilityRowViews=new HashMap<>();
    private final Map<String,FrameLayout> availabilityToggleViews=new HashMap<>();

    @Override public void onCreate(Bundle savedInstanceState){
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        app=(CityCenterApp)getApplication();lang=new Language(this);secure=app.secureStore();Ui.applyConfig(secure.loadUiConfig());secure.clearCacheOnce("v40_incoming_order_recovery");repo=app.repository();repo.addListener(this);alarm=new AlarmController(this);receiptRenderer=new ReceiptRenderer(this,lang);printer.bind(this);repo.refreshUiConfig();requestNotificationPermissionIfNeeded();
        if(repo.hasSession()){
            buildShell();
            try{renderScreen();}
            catch(Throwable e){
                Log.e("CityCenterNative","Initial cached render failed; clearing cache",e);
                repo.state().clear();secure.clearCache();
                try{renderScreen();}catch(Throwable ignored){}
            }
            app.ensureOrderReceiverRunning();
        }else showLogin(null);
        main.post(tickRunnable);
    }

    @Override protected void onDestroy(){
        activityStarted=false;
        closeIncomingAlert();
        for(Dialog dialog:new ArrayList<>(operatorDialogs))dialog.dismiss();
        if(orderNoticeDialog!=null){orderNoticeDialog.setOnDismissListener(null);orderNoticeDialog.dismiss();orderNoticeDialog=null;}
        if(terminalExitDialog!=null){terminalExitDialog.dismiss();terminalExitDialog=null;}
        dismissPrintReview();
        main.removeCallbacksAndMessages(null);repo.removeListener(this);alarm.release();printer.unbind(this);printerWorker.shutdownNow();super.onDestroy();
    }

    @Override protected void onStart(){super.onStart();activityStarted=true;if(repo!=null&&repo.hasSession())main.post(()->{scheduleAlarmAfterVisibleFrame();refreshOrderAlerts();});}
    @Override protected void onStop(){activityStarted=false;closeIncomingAlert();if(alarm!=null){alarm.setActive(false);alarm.setAttentionActive(false);}super.onStop();}

    private void requestNotificationPermissionIfNeeded(){
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFICATION_PERMISSION_REQUEST);
        }
    }

    private String branch(){SecureStore.Session s=repo.session();return s==null?"":s.branch();}
    private String userName(){SecureStore.Session s=repo.session();return s==null?"":s.name();}
    private String ct(String key,String en,String ar){return Ui.label(key,lang.isArabic(),lang.t(en,ar));}

    private void showLogin(String message){
        closeIncomingAlert();
        incomingOrders.clear();
        orderActionsInFlight.clear();
        printJobsInFlight.clear();
        for(Dialog dialog:new ArrayList<>(operatorDialogs))dialog.dismiss();
        dismissPrintReview();
        clearHomeRefs();
        clearTransientScreenRefs();
        content=null;drawerLayer=null;drawerScroll=null;drawerScrim=null;drawerOpen=false;connectionChip=null;
        screen=Screen.HOME;
        if(feedbackHideRunnable!=null){main.removeCallbacks(feedbackHideRunnable);feedbackHideRunnable=null;}feedbackBanner=null;
        optimisticManualBusy=null;optimisticBranchDelay=null;areaBusy.clear();optimisticAreaOverrides.clear();
        serverSyncConfirmed=false;hasConnectionState=false;alarm.setActive(false);alarm.setAttentionActive(false);
        if(orderNoticeDialog!=null){orderNoticeDialog.setOnDismissListener(null);orderNoticeDialog.dismiss();orderNoticeDialog=null;}orderNoticeKey="";orderNoticeType="";orderNoticeOrderId="";
        if(!repo.hasSession())app.stopOrderReceiver();
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setGravity(Gravity.CENTER_HORIZONTAL);page.setPadding(Ui.dp(this,Ui.SCREEN_PAD_H_DP*2),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP*2),Ui.dp(this,Ui.SCREEN_PAD_H_DP*2),Ui.dp(this,Ui.SCREEN_PAD_BOTTOM_DP));page.setBackgroundColor(Ui.screenBg("login"));page.setLayoutDirection(lang.direction());
        ScrollView sc=new ScrollView(this);sc.setFillViewport(true);sc.addView(page,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));setContentView(sc);
        ImageView logo=brandLogoView();
        LinearLayout.LayoutParams lpLogo=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.numi("components.login.logoHeightDp",145,80,240)));lpLogo.topMargin=Ui.dp(this,Ui.numi("components.login.logoTopMarginDp",36,0,80));page.addView(logo,lpLogo);
        TextView title=Ui.text(this,ct("login.title","Branch Operations","إدارة الفرع"),Ui.numf("components.login.titleSizeSp",26f,16f,36f),Ui.TEXT,true);title.setGravity(Gravity.CENTER);LinearLayout.LayoutParams tp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);tp.topMargin=Ui.dp(this,14);page.addView(title,tp);
        TextView subtitle=Ui.text(this,ct("login.subtitle","Fast, native branch control","إدارة سريعة ومباشرة للفرع"),Ui.numf("components.login.subtitleSizeSp",14f,10f,24f),Ui.MUTED,false);subtitle.setGravity(Gravity.CENTER);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);sp.topMargin=Ui.dp(this,6);page.addView(subtitle,sp);
        LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(Ui.dp(this,Ui.numi("components.login.cardPaddingDp",18,8,36)),Ui.dp(this,Ui.numi("components.login.cardPaddingDp",18,8,36)),Ui.dp(this,Ui.numi("components.login.cardPaddingDp",18,8,36)),Ui.dp(this,Ui.numi("components.login.cardPaddingDp",18,8,36)));card.setBackground(Ui.roundRect(Ui.colorPath("components.login.cardBg",Ui.SURFACE),Ui.CARD_RADIUS,this));card.setElevation(Ui.dp(this,Ui.CARD_ELEVATION_DP));LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);cp.topMargin=Ui.dp(this,Ui.numi("components.login.cardTopMarginDp",28,8,60));page.addView(card,cp);
        EditText username=input(lang.t("Username","اسم المستخدم"),false);card.addView(username,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.INPUT_HEIGHT_DP)));
        EditText password=input(lang.t("Password","كلمة المرور"),true);LinearLayout.LayoutParams pp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.INPUT_HEIGHT_DP));pp.topMargin=Ui.dp(this,10);card.addView(password,pp);
        CheckBox keepSignedIn=new CheckBox(this);keepSignedIn.setText(lang.t("Keep me signed in","إبقائي مسجلاً"));keepSignedIn.setChecked(true);keepSignedIn.setTextSize(14f);keepSignedIn.setTextColor(Ui.TEXT);keepSignedIn.setGravity(lang.isArabic()?Gravity.RIGHT|Gravity.CENTER_VERTICAL:Gravity.LEFT|Gravity.CENTER_VERTICAL);keepSignedIn.setLayoutDirection(lang.direction());keepSignedIn.setPadding(Ui.dp(this,4),0,Ui.dp(this,4),0);LinearLayout.LayoutParams kp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,44));kp.topMargin=Ui.dp(this,8);card.addView(keepSignedIn,kp);
        TextView error=Ui.text(this,message==null?"":uiMessage(message),13,Ui.RED_DARK,true);error.setGravity(Gravity.CENTER);LinearLayout.LayoutParams ep=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ep.topMargin=Ui.dp(this,10);card.addView(error,ep);error.setVisibility(message==null?View.GONE:View.VISIBLE);
        TextView sign=Ui.primaryButton(this,lang.t("SIGN IN","تسجيل الدخول"));LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.BUTTON_HEIGHT_DP));bp.topMargin=Ui.dp(this,14);card.addView(sign,bp);
        TextView switchLang=Ui.secondaryButton(this,lang.isArabic()?"الإنجليزية":"العربية");LinearLayout.LayoutParams slp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.COMPACT_BUTTON_HEIGHT_DP));slp.topMargin=Ui.dp(this,12);card.addView(switchLang,slp);
        switchLang.setOnClickListener(v->{lang.set(lang.isArabic()?"en":"ar");recreate();});
        View.OnClickListener submit=v->{String u=username.getText().toString().trim(),p=password.getText().toString();if(u.isEmpty()||p.isEmpty()){error.setText(lang.t("Enter username and password.","أدخل اسم المستخدم وكلمة المرور."));error.setVisibility(View.VISIBLE);return;}sign.setEnabled(false);sign.setText(lang.t("SIGNING IN…","جارٍ تسجيل الدخول…"));hideKeyboard();repo.login(u,p,keepSignedIn.isChecked(),(ok,e,sess)->{sign.setEnabled(true);sign.setText(lang.t("SIGN IN","تسجيل الدخول"));if(!ok){error.setText(uiMessage(e));error.setVisibility(View.VISIBLE);return;}buildShell();renderScreen();app.ensureOrderReceiverRunning();});};sign.setOnClickListener(submit);password.setOnEditorActionListener((v,action,event)->{submit.onClick(sign);return true;});
    }

    private EditText input(String hint,boolean password){
        EditText e=new EditText(this);
        e.setHint(hint);
        e.setTextSize(Ui.INPUT_TEXT_SIZE_SP*Ui.TEXT_SCALE);
        e.setTextColor(Ui.TEXT);
        e.setHintTextColor(Ui.MUTED);
        e.setPadding(Ui.dp(this,Ui.INPUT_PAD_H_DP),0,Ui.dp(this,Ui.INPUT_PAD_H_DP),0);
        e.setSingleLine(true);
        e.setBackground(Ui.stroked(Ui.SURFACE,Ui.LINE_STRONG,Ui.BUTTON_RADIUS,Ui.INPUT_BORDER_WIDTH,this));
        if(password)e.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);
        // Password transformation/input-type can make Android fall back to LTR even on an RTL screen.
        // Force both the hint and entered text to follow the selected app language so Username and
        // Password always line up identically on the login card.
        boolean rtl=lang.isArabic();
        e.setLayoutDirection(rtl?View.LAYOUT_DIRECTION_RTL:View.LAYOUT_DIRECTION_LTR);
        e.setTextDirection(rtl?View.TEXT_DIRECTION_RTL:View.TEXT_DIRECTION_LTR);
        e.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
        e.setGravity((rtl?Gravity.RIGHT:Gravity.LEFT)|Gravity.CENTER_VERTICAL);
        return e;
    }

    private void buildShell(){
        if(feedbackHideRunnable!=null){main.removeCallbacks(feedbackHideRunnable);feedbackHideRunnable=null;}feedbackBanner=null;
        drawerPageViews.clear();
        clearHomeRefs();
        clearTransientScreenRefs();
        renderedScreen=null;
        root=new FrameLayout(this);root.setBackgroundColor(Ui.BG);root.setLayoutDirection(lang.direction());setContentView(root);
        shell=new LinearLayout(this);shell.setOrientation(LinearLayout.VERTICAL);root.addView(shell,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        shell.addView(buildToolbar(),new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.TOOLBAR_HEIGHT_DP)));
        content=new FrameLayout(this);content.setBackgroundColor(Ui.BG);shell.addView(content,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1));
        buildDrawer();
        buildFeedbackOverlay();
        buildIncomingBanner();
    }

    private void buildFeedbackOverlay(){
        feedbackBanner=Ui.text(this,"",14,Color.WHITE,true);
        feedbackBanner.setGravity(Gravity.CENTER);
        feedbackBanner.setPadding(Ui.dp(this,14),Ui.dp(this,9),Ui.dp(this,14),Ui.dp(this,9));
        feedbackBanner.setMaxLines(3);
        feedbackBanner.setVisibility(View.GONE);
        feedbackBanner.setElevation(Ui.dp(this,18));
        FrameLayout.LayoutParams fp=new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT,Gravity.TOP|Gravity.CENTER_HORIZONTAL);
        fp.leftMargin=Ui.dp(this,16);fp.rightMargin=Ui.dp(this,16);fp.topMargin=Ui.dp(this,Ui.TOOLBAR_HEIGHT_DP+10);
        root.addView(feedbackBanner,fp);
    }

    private void buildIncomingBanner(){
        incomingBanner=Ui.button(this,lang.t("New order waiting","طلب جديد بانتظار القبول"),Ui.ORANGE_SOFT,Ui.WARNING_TEXT,10);
        incomingBanner.setMinHeight(Ui.dp(this,40));
        incomingBanner.setVisibility(View.GONE);
        FrameLayout.LayoutParams position=new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,ViewGroup.LayoutParams.WRAP_CONTENT,Gravity.TOP|Gravity.CENTER_HORIZONTAL);
        position.topMargin=Ui.dp(this,Ui.TOOLBAR_HEIGHT_DP+7);
        root.addView(incomingBanner,position);
        incomingBanner.setOnClickListener(v->{incomingOrders.setDeferred(false);refreshOrderAlerts();});
    }

    private View buildToolbar(){
        LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);bar.setPadding(Ui.dp(this,Ui.TOOLBAR_PAD_H_DP),0,Ui.dp(this,Ui.TOOLBAR_PAD_H_DP),0);bar.setBackgroundColor(Ui.colorPath("components.toolbar.bg",Ui.SURFACE));bar.setElevation(Ui.dp(this,Ui.TOOLBAR_ELEVATION_DP));
        TextView menu=Ui.text(this,"☰",Ui.numf("components.toolbar.menuTextSizeSp",28f,18f,38f),Ui.colorPath("components.toolbar.menuText",Ui.TEXT),false);menu.setContentDescription(lang.t("Open menu","فتح القائمة"));menu.setGravity(Gravity.CENTER);menu.setMinWidth(Ui.dp(this,Ui.TOOLBAR_MENU_SIZE_DP));menu.setMinHeight(Ui.dp(this,Ui.TOOLBAR_MENU_SIZE_DP));menu.setBackground(Ui.ripple(this,Ui.colorPath("components.toolbar.menuBg",Ui.SURFACE),Ui.BUTTON_RADIUS));menu.setClickable(true);menu.setFocusable(true);Ui.attachPressScale(menu);bar.addView(menu,new LinearLayout.LayoutParams(Ui.dp(this,Ui.TOOLBAR_MENU_SIZE_DP),Ui.dp(this,Ui.TOOLBAR_MENU_SIZE_DP)));menu.setOnClickListener(v->openDrawer());
        toolbarTitle=Ui.text(this,ct("toolbar.title","City Center","سيتي سنتر"),Ui.TOOLBAR_TITLE_SIZE_SP,Ui.colorPath("components.toolbar.titleText",Ui.TEXT),true);toolbarTitle.setSingleLine(true);toolbarTitle.setGravity(lang.isArabic()?Gravity.RIGHT|Gravity.CENTER_VERTICAL:Gravity.LEFT|Gravity.CENTER_VERTICAL);LinearLayout.LayoutParams tlp=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);tlp.leftMargin=Ui.dp(this,8);tlp.rightMargin=Ui.dp(this,8);bar.addView(toolbarTitle,tlp);
        connectionChip=Ui.text(this,ct("toolbar.connecting","CONNECTING","جاري الاتصال"),Ui.CONNECTION_TEXT_SIZE_SP,Ui.GREEN,true);connectionChip.setGravity(Gravity.CENTER);connectionChip.setPadding(Ui.dp(this,9),Ui.dp(this,5),Ui.dp(this,9),Ui.dp(this,5));connectionChip.setBackground(Ui.roundRect(Ui.GREEN_SOFT,999,this));bar.addView(connectionChip);
        toolbarHome=Ui.text(this,"⌂",26,Ui.TEXT,true);toolbarHome.setContentDescription(lang.t("Home","الرئيسية"));toolbarHome.setGravity(Gravity.CENTER);toolbarHome.setMinWidth(Ui.dp(this,48));toolbarHome.setMinHeight(Ui.dp(this,48));toolbarHome.setBackground(Ui.ripple(this,Ui.SURFACE,999));toolbarHome.setOnClickListener(v->showScreen(Screen.HOME));LinearLayout.LayoutParams hp=new LinearLayout.LayoutParams(Ui.dp(this,48),Ui.dp(this,48));hp.setMarginStart(Ui.dp(this,6));bar.addView(toolbarHome,hp);
        return bar;
    }

    private ImageView brandLogoView(){
        ImageView logo=new ImageView(this);
        logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        if(brandLogo==null){
            try(InputStream stream=getAssets().open("city_center_logo_color.png")){
                BitmapFactory.Options options=new BitmapFactory.Options();
                options.inSampleSize=2;
                brandLogo=BitmapFactory.decodeStream(stream,null,options);
            }catch(Exception e){Log.w("CityCenterNative","Could not load branch logo",e);}
        }
        logo.setImageBitmap(brandLogo);
        return logo;
    }

    private void buildDrawer(){
        drawerOpen=false;
        drawerLayer=new FrameLayout(this){
            @Override public boolean dispatchTouchEvent(MotionEvent event){
                return drawerOpen&&super.dispatchTouchEvent(event);
            }
        };
        drawerLayer.setVisibility(View.GONE);
        root.addView(drawerLayer,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        drawerScrim=new View(this);
        drawerScrim.setBackgroundColor(Ui.colorPath("components.drawer.scrim",0x77000000));
        drawerLayer.addView(drawerScrim,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        drawerScrim.setOnClickListener(v->closeDrawer());
        drawerPanel=new LinearLayout(this);drawerPanel.setOrientation(LinearLayout.VERTICAL);drawerPanel.setPadding(Ui.dp(this,Ui.DRAWER_PAD_H_DP),Ui.dp(this,Ui.DRAWER_PAD_TOP_DP),Ui.dp(this,Ui.DRAWER_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_BOTTOM_DP));drawerPanel.setBackgroundColor(Ui.colorPath("components.drawer.bg",Ui.SURFACE));drawerPanel.setLayoutDirection(lang.direction());
        drawerScroll=new ScrollView(this);drawerScroll.setFillViewport(false);drawerScroll.setBackgroundColor(Ui.colorPath("components.drawer.bg",Ui.SURFACE));drawerScroll.addView(drawerPanel,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        int width=Math.min(Ui.dp(this,Ui.DRAWER_WIDTH_DP),(int)(getResources().getDisplayMetrics().widthPixels*.86));FrameLayout.LayoutParams dp=new FrameLayout.LayoutParams(width,ViewGroup.LayoutParams.MATCH_PARENT,lang.isArabic()?Gravity.RIGHT:Gravity.LEFT);drawerLayer.addView(drawerScroll,dp);renderDrawer();
    }

    private void renderDrawer(){
        if(drawerPanel==null)return;
        drawerPanel.removeAllViews();
        drawerPageViews.clear();
        TextView close=Ui.text(this,"×",28,Ui.TEXT,true);close.setGravity(Gravity.CENTER);close.setContentDescription(lang.t("Close menu","إغلاق القائمة"));close.setBackground(Ui.ripple(this,Ui.SURFACE_ALT,999));close.setOnClickListener(v->closeDrawer());LinearLayout.LayoutParams closeP=new LinearLayout.LayoutParams(Ui.dp(this,44),Ui.dp(this,44));closeP.gravity=lang.isArabic()?Gravity.LEFT:Gravity.RIGHT;drawerPanel.addView(close,closeP);
        LinearLayout.LayoutParams logoP=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.DRAWER_LOGO_HEIGHT_DP));logoP.bottomMargin=Ui.dp(this,4);if(Ui.SHOW_DRAWER_LOGO)drawerPanel.addView(brandLogoView(),logoP);
        TextView info=Ui.text(this,lang.display(branch())+"\nSTAGING v"+BuildConfig.VERSION_NAME.replaceFirst("-.*$",""),17,Ui.TEXT,true);info.setGravity(Gravity.CENTER);LinearLayout.LayoutParams ip=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ip.bottomMargin=Ui.dp(this,16);drawerPanel.addView(info,ip);
        boolean settingsAdded=false,areasAdded=false;
        for(String nav:Ui.drawerOrder()){
            if("home".equals(nav))drawerPageItem(ct("nav.home","Home","الرئيسية"),Screen.HOME);
            else if("branchStatus".equals(nav))drawerPageItem(ct("nav.branchStatus","Branch Status","حالة الفرع"),Screen.BRANCH_STATUS);
            else if("availability".equals(nav)){drawerPageItem(ct("nav.availability","Availability","توفر المواد"),Screen.AVAILABILITY);drawerPageItem(lang.t("Modifier Availability","توفر الإضافات"),Screen.MODIFIER_AVAILABILITY);if(!areasAdded){drawerPageItem(lang.t("Area Management","ادارة المناطق"),Screen.AREAS);areasAdded=true;}}
            else if("history".equals(nav)){if(!areasAdded){drawerPageItem(lang.t("Area Management","ادارة المناطق"),Screen.AREAS);areasAdded=true;}drawerPageItem(ct("nav.history","Order History","سجل الطلبات"),Screen.HISTORY);}
            else if(("settings".equals(nav)||"printer".equals(nav))&&!settingsAdded){drawerPageItem(ct("nav.settings","Settings","الإعدادات"),Screen.SETTINGS);settingsAdded=true;}
        }
        if(!areasAdded)drawerPageItem(lang.t("Area Management","ادارة المناطق"),Screen.AREAS);
        if(!settingsAdded)drawerPageItem(ct("nav.settings","Settings","الإعدادات"),Screen.SETTINGS);
        TextView logout=drawerActionItem(lang.t("Sign Out","تسجيل الخروج"),this::confirmLogout);logout.setTextColor(Ui.RED_DARK);logout.setVisibility(Ui.bool("visibility.drawerSignOut",true)?View.VISIBLE:View.GONE);
    }

    private TextView drawerPageItem(String text,Screen target){
        boolean selected=screen==target;
        TextView x=Ui.text(this,text,Ui.numf("components.drawer.itemTextSizeSp",16f,11f,24f),selected?Ui.colorPath("components.drawer.selectedText",Ui.ON_STRONG):Ui.colorPath("components.drawer.itemText",Ui.TEXT),selected);
        x.setGravity((lang.isArabic()?Gravity.RIGHT:Gravity.LEFT)|Gravity.CENTER_VERTICAL);
        x.setPadding(Ui.dp(this,12),0,Ui.dp(this,12),0);
        x.setBackground(Ui.roundRect(selected?Ui.colorPath("components.drawer.selectedBg",Ui.DARK):Ui.colorPath("components.drawer.bg",Ui.SURFACE),Ui.BUTTON_RADIUS,this));
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.DRAWER_ITEM_HEIGHT_DP));p.bottomMargin=Ui.dp(this,3);drawerPanel.addView(x,p);
        drawerPageViews.put(target,x);
        x.setSelected(selected);
        x.setOnClickListener(v->showScreen(target));
        return x;
    }

    private TextView drawerActionItem(String text,Runnable action){
        TextView x=Ui.text(this,text,16,Ui.TEXT,false);
        x.setGravity((lang.isArabic()?Gravity.RIGHT:Gravity.LEFT)|Gravity.CENTER_VERTICAL);
        x.setPadding(Ui.dp(this,12),0,Ui.dp(this,12),0);
        x.setBackground(Ui.roundRect(Ui.SURFACE,11,this));
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.DRAWER_ITEM_HEIGHT_DP));p.bottomMargin=Ui.dp(this,3);drawerPanel.addView(x,p);
        x.setOnClickListener(v->{closeDrawer();main.post(action);});
        return x;
    }
    private void updateDrawerSelection(){
        for(Map.Entry<Screen,TextView> e:drawerPageViews.entrySet()){
            TextView x=e.getValue();boolean selected=e.getKey()==screen;
            if(x.isSelected()==selected)continue;
            x.setSelected(selected);
            x.setTextColor(selected?Ui.colorPath("components.drawer.selectedText",Ui.ON_STRONG):Ui.colorPath("components.drawer.itemText",Ui.TEXT));
            x.setTypeface(Typeface.create(selected?"sans-serif-medium":"sans-serif",Typeface.NORMAL));
            x.setBackground(Ui.roundRect(selected?Ui.colorPath("components.drawer.selectedBg",Ui.DARK):Ui.colorPath("components.drawer.bg",Ui.SURFACE),Ui.BUTTON_RADIUS,this));
        }
    }
    private void openDrawer(){
        setDrawerOpen(true);
        updateIncomingAlerts();
    }

    private void closeDrawer(){
        setDrawerOpen(false);
        main.post(this::refreshOrderAlerts);
    }

    private void setDrawerOpen(boolean open){
        if(drawerLayer==null||drawerOpen==open)return;
        FrameLayout layer=drawerLayer;
        drawerOpen=open;
        drawerScroll.animate().cancel();
        drawerScrim.animate().cancel();
        layer.setImportantForAccessibility(open?View.IMPORTANT_FOR_ACCESSIBILITY_AUTO:View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        if(!NavigationMotion.enabled()){
            drawerScroll.setTranslationX(0f);
            drawerScrim.setAlpha(1f);
            layer.setVisibility(open?View.VISIBLE:View.GONE);
            return;
        }
        float hiddenX=(lang.isArabic()?1:-1)*drawerScroll.getLayoutParams().width;
        if(open&&layer.getVisibility()!=View.VISIBLE){
            drawerScroll.setTranslationX(hiddenX);
            drawerScrim.setAlpha(0f);
            layer.setVisibility(View.VISIBLE);
        }
        long duration=open?180:140;
        DecelerateInterpolator easeOut=new DecelerateInterpolator();
        ViewPropertyAnimator panel=drawerScroll.animate().translationX(open?0f:hiddenX)
            .setDuration(duration).setInterpolator(easeOut);
        if(!open)panel.withEndAction(()->{
            if(drawerLayer==layer&&!drawerOpen)layer.setVisibility(View.GONE);
        });
        panel.start();
        drawerScrim.animate().alpha(open?1f:0f).setDuration(duration).setInterpolator(easeOut).start();
    }

    private void showScreen(Screen next){
        if(content==null)return;
        closeDrawer();
        if(screen==next&&renderedScreen==next)return;
        if(getCurrentFocus() instanceof EditText)hideKeyboard();
        try{
            screen=next;
            renderScreen();
            animateScreenEntry();
            refreshOrderAlerts();
        }catch(Throwable e){
            Log.e("CityCenterNative","Screen navigation failed: "+next,e);
            screen=Screen.HOME;
            renderedScreen=null;
            clearHomeRefs();
            try{renderScreen();}catch(Throwable ignored){}
            feedbackError(lang.t("Could not open that screen. Please try again.","تعذر فتح هذه الصفحة. حاول مرة أخرى."));
        }
    }

    private void renderScreen(){
        if(content==null||renderedScreen==screen)return;
        View previous=content.getChildAt(0);
        if(previous!=null)NavigationMotion.reset(previous);
        content.removeAllViews();
        clearTransientScreenRefs();
        if(screen==Screen.HOME){
            // Retain Home only. Management screens can have large view trees.
            if(homePage==null)showHome();
            else{
                content.addView(homePage);
                if(homeDirty){renderHomeOrders();renderHomeBranchStatus();}
                updateHomeTimers();
            }
            homeDirty=false;
        }else if(screen==Screen.BRANCH_STATUS)showBranchStatus();
        else if(screen==Screen.AVAILABILITY)showAvailability();
        else if(screen==Screen.MODIFIER_AVAILABILITY)showModifierAvailability();
        else if(screen==Screen.AREAS)showAreas();
        else if(screen==Screen.HISTORY)showHistory();
        else if(screen==Screen.SETTINGS)showSettingsPage();
        else showPrinterSettingsPage();
        renderedScreen=screen;
        setToolbarTitleForScreen();
        if(toolbarHome!=null)toolbarHome.setVisibility(screen==Screen.HOME?View.GONE:View.VISIBLE);
        updateDrawerSelection();
    }

    private void animateScreenEntry(){
        View page=content.getChildAt(0);
        if(page!=null)NavigationMotion.enterPage(page);
    }

    private void setToolbarTitleForScreen(){
        if(toolbarTitle==null)return;
        if(screen==Screen.HOME)toolbarTitle.setText(lang.display(branch()));
        else if(screen==Screen.BRANCH_STATUS)toolbarTitle.setText(ct("nav.branchStatus","Branch Status","حالة الفرع"));
        else if(screen==Screen.AVAILABILITY)toolbarTitle.setText(ct("nav.availability","Availability","توفر المواد"));
        else if(screen==Screen.MODIFIER_AVAILABILITY)toolbarTitle.setText(lang.t("Modifier Availability","توفر الإضافات"));
        else if(screen==Screen.AREAS)toolbarTitle.setText(lang.t("Area Management","ادارة المناطق"));
        else if(screen==Screen.HISTORY)toolbarTitle.setText(ct("nav.history","Order History","سجل الطلبات"));
        else if(screen==Screen.SETTINGS)toolbarTitle.setText(ct("nav.settings","Settings","الإعدادات"));
        else toolbarTitle.setText(ct("nav.printer","Printer Settings","إعدادات الطابعة"));
    }

    private void clearHomeRefs(){
        homePage=null;homeDirty=false;
        homeScroll=null; homeList=null; homeTimerViews.clear(); homeRenderedOrders.clear(); homeCardViews.clear(); homeEmpty=null; homeEmptyTitle=null; homeEmptySubtitle=null; tabActive=null; tabUpcoming=null;
        branchStatusPanel=null; branchStatusValue=null; branchActiveValue=null; branchDelayValue=null; branchStatusIndicator=null; branchUnavailableAlert=null; branchUnavailableAlertText=null; branchUnavailableAlertCount=null; branchAreaAlertRow=null; branchClosedAreasAlert=null; branchExtraAreasAlert=null;
    }

    private void clearTransientScreenRefs(){
        branchPageStatusValue=null; branchPageDelayValue=null; busyButton=null; resetDelayButton=null; branchDelay15Button=null; branchDelay30Button=null;
        availabilitySearch=null; categoryRow=null; availabilityList=null; areaList=null; areaAdapter=null; areaSummary=null; areaEmpty=null; areaRetry=null; modifierSearch=null; modifierList=null; areaSearch=null; filterAll=null; filterAvailable=null; filterUnavailable=null; availabilityResetButton=null;modifierResetButton=null;areaResetButton=null;availabilityRowViews.clear(); availabilityToggleViews.clear();
        historySearch=null; historyList=null; historyAdapter=null; historyNavigation=null; historyMessage=null; historyRetry=null; historyPreviousButton=null; historyNextButton=null; historyDelivered=null; historyCancelled=null; historyFailed=null; historyDateButton=null; historyDateClear=null; printerStatusText=null; printerTestResult=null; diagnosticsText=null;soundTestButton=null;soundTestResult=null;
        if(alarm!=null&&alarm.isTestActive())alarm.setTestActive(false);
        main.removeCallbacks(historyRefreshRunnable);
        main.removeCallbacks(managementSearchRunnable);
        historyRenderGeneration++;
        main.removeCallbacks(liveHistoryRefreshRunnable);
        historyRefreshAfterAlert=false;
    }

    private void showHome(){
        toolbarTitle.setText(lang.display(branch()));
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setLayoutDirection(lang.direction());page.setBackgroundColor(Ui.screenBg("home"));content.addView(page,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));

        homePage=page;
        LinearLayout status=buildStatusPanel();LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);sp.setMargins(Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP),Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,8));if(Ui.SHOW_HOME_BRANCH_STATUS)page.addView(status,sp);

        // Scheduled order creation is disabled. Legacy scheduled orders remain visible in the normal active list.
        upcoming=false;tabActive=null;tabUpcoming=null;

        FrameLayout listFrame=new FrameLayout(this);page.addView(listFrame,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1));
        homeScroll=new ScrollView(this);homeScroll.setFillViewport(false);homeScroll.setClipToPadding(false);
        homeList=new LinearLayout(this);homeList.setOrientation(LinearLayout.VERTICAL);homeList.setPadding(0,Ui.dp(this,2),0,Ui.dp(this,18));homeList.setLayoutDirection(lang.direction());
        homeScroll.addView(homeList,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        listFrame.addView(homeScroll,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));

        homeEmpty=buildEmptyState();FrameLayout.LayoutParams emptyP=new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT,Gravity.CENTER);emptyP.leftMargin=Ui.dp(this,28);emptyP.rightMargin=Ui.dp(this,28);listFrame.addView(homeEmpty,emptyP);

        renderHomeOrders();renderHomeBranchStatus();
    }

    private LinearLayout buildEmptyState(){
        LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);box.setGravity(Gravity.CENTER);box.setPadding(Ui.dp(this,22),Ui.dp(this,22),Ui.dp(this,22),Ui.dp(this,22));box.setBackground(Ui.card(this));box.setElevation(Ui.dp(this,Ui.CARD_ELEVATION_DP));
        TextView icon=Ui.text(this,"✓",28,Ui.GREEN,true);icon.setGravity(Gravity.CENTER);icon.setBackground(Ui.roundRect(Ui.GREEN_SOFT,999,this));icon.setMinWidth(Ui.dp(this,54));icon.setMinHeight(Ui.dp(this,54));box.addView(icon,new LinearLayout.LayoutParams(Ui.dp(this,54),Ui.dp(this,54)));
        homeEmptyTitle=Ui.text(this,"",17,Ui.TEXT,true);homeEmptyTitle.setGravity(Gravity.CENTER);LinearLayout.LayoutParams tp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);tp.topMargin=Ui.dp(this,12);box.addView(homeEmptyTitle,tp);
        homeEmptySubtitle=Ui.text(this,"",12,Ui.MUTED,false);homeEmptySubtitle.setGravity(Gravity.CENTER);homeEmptySubtitle.setLineSpacing(0,1.15f);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);sp.topMargin=Ui.dp(this,5);box.addView(homeEmptySubtitle,sp);return box;
    }

    private LinearLayout buildStatusPanel(){
        int statusPadV=Math.min(Ui.HOME_STATUS_PAD_V_DP,10);
        branchStatusPanel=new LinearLayout(this);branchStatusPanel.setOrientation(LinearLayout.VERTICAL);branchStatusPanel.setPadding(Ui.dp(this,Ui.HOME_STATUS_PAD_H_DP),Ui.dp(this,statusPadV),Ui.dp(this,Ui.HOME_STATUS_PAD_H_DP),Ui.dp(this,statusPadV));branchStatusPanel.setBackground(Ui.roundRect(Ui.STATUS_READY_BG,Ui.HOME_STATUS_RADIUS_DP,this));branchStatusPanel.setElevation(Ui.dp(this,Math.min(Ui.HOME_STATUS_ELEVATION_DP,3)));
        branchStatusIndicator=Ui.text(this,lang.isArabic()?"جاهز  ✓":"✓  READY",Math.max(18f,Ui.HOME_STATUS_TITLE_SP+3f),Ui.ON_STRONG,true);
        branchStatusIndicator.setGravity(Gravity.CENTER);
        branchStatusIndicator.setTextAlignment(View.TEXT_ALIGNMENT_CENTER);
        branchStatusIndicator.setTextDirection(View.TEXT_DIRECTION_LOCALE);
        branchStatusIndicator.setSingleLine(true);
        branchStatusIndicator.setPadding(0,0,0,0);
        branchStatusIndicator.setBackgroundColor(Color.TRANSPARENT);
        branchStatusPanel.addView(branchStatusIndicator,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.HOME_STATUS_TOP_HEIGHT_DP)));branchStatusValue=branchStatusIndicator;
        View titleDivider=new View(this);titleDivider.setBackgroundColor(0x66FFFFFF);LinearLayout.LayoutParams tdp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,1));tdp.topMargin=Ui.dp(this,4);branchStatusPanel.addView(titleDivider,tdp);
        LinearLayout stats=new LinearLayout(this);stats.setGravity(Gravity.CENTER);stats.setLayoutDirection(lang.direction());LinearLayout.LayoutParams stp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Math.min(Ui.HOME_STATUS_STATS_HEIGHT_DP,56)));stp.topMargin=Ui.dp(this,4);branchStatusPanel.addView(stats,stp);
        branchActiveValue=stat(stats,lang.t("Active orders","الطلبات النشطة"));
        View metricDivider=new View(this);metricDivider.setBackgroundColor(0x66FFFFFF);LinearLayout.LayoutParams mdp=new LinearLayout.LayoutParams(Ui.dp(this,1),ViewGroup.LayoutParams.MATCH_PARENT);mdp.topMargin=Ui.dp(this,8);mdp.bottomMargin=Ui.dp(this,8);stats.addView(metricDivider,mdp);
        branchDelayValue=stat(stats,lang.t("Extra ETA","وقت إضافي"));

        // v51: branch-level availability warning lives inside the homepage status card.
        // It is hidden when every item is available and becomes a high-contrast red alert when one or more items are unavailable.
        branchUnavailableAlert=new LinearLayout(this);branchUnavailableAlert.setGravity(Gravity.CENTER_VERTICAL);branchUnavailableAlert.setPadding(Ui.dp(this,Ui.HOME_AVAIL_ALERT_PAD_H_DP),0,Ui.dp(this,Ui.HOME_AVAIL_ALERT_PAD_H_DP),0);branchUnavailableAlert.setBackground(Ui.stroked(Ui.HOME_AVAIL_ALERT_BG,Ui.HOME_AVAIL_ALERT_BORDER,Ui.HOME_AVAIL_ALERT_RADIUS_DP,Ui.HOME_AVAIL_ALERT_BORDER_WIDTH,this));branchUnavailableAlert.setClickable(true);branchUnavailableAlert.setFocusable(true);branchUnavailableAlert.setOnClickListener(v->showScreen(Screen.AVAILABILITY));
        branchUnavailableAlertText=Ui.text(this,"⚠  "+ct("home.unavailableItems","Unavailable items","مواد غير متوفرة"),Ui.HOME_AVAIL_ALERT_TEXT_SP,Ui.HOME_AVAIL_ALERT_TEXT,true);branchUnavailableAlertText.setGravity(Gravity.CENTER_VERTICAL);branchUnavailableAlertText.setSingleLine(true);branchUnavailableAlertText.setEllipsize(android.text.TextUtils.TruncateAt.END);branchUnavailableAlert.addView(branchUnavailableAlertText,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1));
        branchUnavailableAlertCount=Ui.text(this,"0",Ui.HOME_AVAIL_ALERT_COUNT_SP,Ui.HOME_AVAIL_ALERT_COUNT_TEXT,true);branchUnavailableAlertCount.setGravity(Gravity.CENTER);branchUnavailableAlertCount.setBackground(Ui.roundRect(Ui.HOME_AVAIL_ALERT_COUNT_BG,999,this));LinearLayout.LayoutParams ucp=new LinearLayout.LayoutParams(Ui.dp(this,Ui.HOME_AVAIL_ALERT_COUNT_WIDTH_DP),Ui.dp(this,Ui.HOME_AVAIL_ALERT_COUNT_HEIGHT_DP));ucp.setMarginStart(Ui.dp(this,10));branchUnavailableAlert.addView(branchUnavailableAlertCount,ucp);
        LinearLayout.LayoutParams uap=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.HOME_AVAIL_ALERT_HEIGHT_DP));uap.topMargin=Ui.dp(this,Ui.HOME_AVAIL_ALERT_MARGIN_TOP_DP);branchStatusPanel.addView(branchUnavailableAlert,uap);branchUnavailableAlert.setVisibility(View.GONE);

        branchAreaAlertRow=new LinearLayout(this);branchAreaAlertRow.setGravity(Gravity.CENTER_VERTICAL);branchAreaAlertRow.setLayoutDirection(lang.direction());
        branchClosedAreasAlert=Ui.text(this,"",12,Ui.RED_DARK,true);branchClosedAreasAlert.setGravity(Gravity.CENTER);branchClosedAreasAlert.setPadding(Ui.dp(this,8),0,Ui.dp(this,8),0);branchClosedAreasAlert.setBackground(Ui.stroked(Ui.RED_SOFT,Ui.RED_LIGHT,10,1,this));branchClosedAreasAlert.setClickable(true);branchClosedAreasAlert.setFocusable(true);branchClosedAreasAlert.setOnClickListener(v->showScreen(Screen.AREAS));Ui.attachPressScale(branchClosedAreasAlert);
        branchExtraAreasAlert=Ui.text(this,"",12,Ui.WARNING_TEXT,true);branchExtraAreasAlert.setGravity(Gravity.CENTER);branchExtraAreasAlert.setPadding(Ui.dp(this,8),0,Ui.dp(this,8),0);branchExtraAreasAlert.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE_LIGHT,10,1,this));branchExtraAreasAlert.setClickable(true);branchExtraAreasAlert.setFocusable(true);branchExtraAreasAlert.setOnClickListener(v->showScreen(Screen.AREAS));Ui.attachPressScale(branchExtraAreasAlert);
        branchAreaAlertRow.addView(branchClosedAreasAlert,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1));LinearLayout.LayoutParams eap=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);eap.setMarginStart(Ui.dp(this,7));branchAreaAlertRow.addView(branchExtraAreasAlert,eap);LinearLayout.LayoutParams arp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,42));arp.topMargin=Ui.dp(this,8);branchStatusPanel.addView(branchAreaAlertRow,arp);branchAreaAlertRow.setVisibility(View.GONE);

        branchStatusValue.setOnClickListener(v->showScreen(Screen.BRANCH_STATUS));
        branchDelayValue.setOnClickListener(v->showScreen(Screen.BRANCH_STATUS));
        branchStatusValue.setClickable(true);branchDelayValue.setClickable(true);
        return branchStatusPanel;
    }

    private TextView stat(LinearLayout parent,String label){
        LinearLayout box=new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        TextView l=Ui.text(this,label,Math.max(11f,Ui.HOME_STATUS_LABEL_SP),0xEEFFFFFF,true);
        l.setGravity(Gravity.CENTER);
        l.setSingleLine(true);
        l.setEllipsize(android.text.TextUtils.TruncateAt.END);
        TextView v=Ui.text(this,"—",Math.max(18f,Ui.HOME_STATUS_VALUE_SP),Ui.ON_STRONG,true);
        v.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.HOME_STATUS_LABEL_HEIGHT_DP));
        box.addView(l,lp);
        LinearLayout.LayoutParams vp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.HOME_STATUS_VALUE_HEIGHT_DP));
        vp.topMargin=Ui.dp(this,Ui.HOME_STATUS_LABEL_VALUE_GAP_DP);
        box.addView(v,vp);
        parent.addView(box,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1));
        return v;
    }
    private TextView tab(String label,boolean active){TextView x=Ui.text(this,label,Ui.TAB_TEXT_SIZE_SP,Ui.TAB_INACTIVE_TEXT,true);x.setGravity(Gravity.CENTER);styleTab(x,active);return x;}
    private void styleTab(TextView tab,boolean active){
        if(tab==null)return;
        tab.setTextColor(active?Ui.TAB_ACTIVE_TEXT:Ui.TAB_INACTIVE_TEXT);
        tab.setBackground(Ui.ripple(this,active?Ui.TAB_ACTIVE_BG:Color.TRANSPARENT,Ui.BUTTON_RADIUS));
        tab.setSelected(active);
    }
    private void selectTab(LinearLayout tabs,TextView selected,View results){
        int direction=0;
        for(int i=0;i<tabs.getChildCount();i++){
            View child=tabs.getChildAt(i);
            if(!(child instanceof TextView)||child.isSelected()==(child==selected))continue;
            if(child.isSelected())direction=Integer.compare(selected.getLeft(),child.getLeft());
            styleTab((TextView)child,child==selected);
        }
        if(results!=null&&direction!=0)NavigationMotion.enterTab(results,direction);
    }
    private LinearLayout managementTabs(){
        LinearLayout tabs=new LinearLayout(this);
        tabs.setLayoutDirection(lang.direction());
        tabs.setPadding(Ui.dp(this,Ui.TAB_INSET_DP),Ui.dp(this,Ui.TAB_INSET_DP),Ui.dp(this,Ui.TAB_INSET_DP),Ui.dp(this,Ui.TAB_INSET_DP));
        tabs.setBackground(Ui.roundRect(Ui.TAB_CONTAINER_BG,Ui.BUTTON_RADIUS+1,this));
        return tabs;
    }
    private void renderHomeTabs(){if(tabActive==null)return;tabActive.setTextColor(upcoming?Ui.TAB_INACTIVE_TEXT:Ui.TAB_ACTIVE_TEXT);tabActive.setBackground(Ui.ripple(this,upcoming?Color.TRANSPARENT:Ui.TAB_ACTIVE_BG,Ui.BUTTON_RADIUS));tabUpcoming.setTextColor(upcoming?Ui.TAB_ACTIVE_TEXT:Ui.TAB_INACTIVE_TEXT);tabUpcoming.setBackground(Ui.ripple(this,upcoming?Ui.TAB_ACTIVE_BG:Color.TRANSPARENT,Ui.BUTTON_RADIUS));}
    private void renderHomeOrders(){
        if(homeList==null||homeScroll==null)return;
        List<OrderModel> rows;
        try{rows=repo.state().activeOrders(branch(),upcoming,System.currentTimeMillis());}
        catch(Throwable e){Log.e("CityCenterNative","Could not parse active orders",e);rows=new ArrayList<>();}

        LinkedHashSet<String> wanted=new LinkedHashSet<>();for(OrderModel o:rows)wanted.add(o.id);
        ArrayList<String> stale=new ArrayList<>();for(String id:homeCardViews.keySet())if(!wanted.contains(id))stale.add(id);
        for(String id:stale){View old=homeCardViews.remove(id);homeTimerViews.remove(id);homeRenderedOrders.remove(id);if(old!=null&&old.getParent()==homeList)homeList.removeView(old);}

        int rendered=0;int index=0;
        for(OrderModel o:rows){
            wanted.add(o.id);View card=homeCardViews.get(o.id);OrderModel previous=homeRenderedOrders.get(o.id);
            boolean workingNow=orderActionsInFlight.contains(o.id)||repo.state().hasOptimisticTransition(o.id);
            boolean cardWorking=card!=null&&Boolean.TRUE.equals(card.getTag());
            boolean rebuild=card==null||previous==null||!previous.fingerprint().equals(o.fingerprint())||cardWorking!=workingNow;
            if(rebuild){
                try{
                    if(card!=null&&card.getParent()==homeList)homeList.removeView(card);homeTimerViews.remove(o.id);homeRenderedOrders.remove(o.id);
                    card=buildHomeOrderCard(o);homeCardViews.put(o.id,card);
                    LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);cp.setMargins(Ui.dp(this,Ui.ORDER_CARD_MARGIN_H_DP),Ui.dp(this,Ui.ORDER_CARD_MARGIN_TOP_DP),Ui.dp(this,Ui.ORDER_CARD_MARGIN_H_DP),Ui.dp(this,Ui.ORDER_CARD_MARGIN_BOTTOM_DP));
                    homeList.addView(card,Math.min(index,homeList.getChildCount()),cp);card.setAlpha(1f);card.setTranslationY(0f);
                }catch(Throwable e){Log.e("CityCenterNative","Order card failed for #"+safeOrderNo(o),e);continue;}
            }else{
                int current=homeList.indexOfChild(card);if(current!=index&&current>=0){homeList.removeViewAt(current);homeList.addView(card,Math.min(index,homeList.getChildCount()));}
                homeRenderedOrders.put(o.id,o);
            }
            rendered++;index++;
        }
        if(homeEmpty!=null){
            boolean empty=rendered==0;homeEmpty.setVisibility(empty?View.VISIBLE:View.GONE);homeScroll.setVisibility(empty?View.GONE:View.VISIBLE);
            if(empty){homeEmptyTitle.setText(upcoming?lang.t("No scheduled orders","لا توجد طلبات مجدولة"):lang.t("No active orders","لا توجد طلبات نشطة"));homeEmptySubtitle.setText(upcoming?lang.t("Scheduled orders will appear here.","ستظهر الطلبات المجدولة هنا."):lang.t("New orders will appear here automatically.","أي طلب جديد سيظهر هنا تلقائياً."));}
        }
    }

    private View buildHomeOrderCard(OrderModel o){
        boolean actionWorking=orderActionsInFlight.contains(o.id)||repo.state().hasOptimisticTransition(o.id);
        LinearLayout root=new LinearLayout(this);root.setTag(Boolean.valueOf(actionWorking));root.setOrientation(LinearLayout.VERTICAL);root.setLayoutDirection(lang.direction());root.setPadding(Ui.dp(this,Ui.ORDER_CARD_PAD_H_DP),Ui.dp(this,Ui.ORDER_CARD_PAD_TOP_DP),Ui.dp(this,Ui.ORDER_CARD_PAD_H_DP),Ui.dp(this,Ui.ORDER_CARD_PAD_BOTTOM_DP));root.setBackground(Ui.roundRect(Ui.colorPath("components.orderCard.bg",Ui.SURFACE),Ui.CARD_RADIUS,this));root.setElevation(Ui.dp(this,Ui.ORDER_CARD_ELEVATION_DP));root.setClickable(true);root.setFocusable(true);root.setOnClickListener(v->showOrderDetails(o));
        LinearLayout top=new LinearLayout(this);top.setGravity(Gravity.CENTER_VERTICAL);top.setLayoutDirection(lang.direction());root.addView(top,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        TextView no=Ui.text(this,orderNoLabel(o),Ui.ORDER_NO_SP,Ui.TEXT,true);no.setTextDirection(View.TEXT_DIRECTION_LTR);top.addView(no,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));
        TextView st=Ui.text(this,lang.status(o.status),Ui.ORDER_STATUS_SP,statusColor(o.status),true);st.setGravity(Gravity.CENTER);st.setPadding(Ui.dp(this,Ui.ORDER_STATUS_PAD_H_DP),Ui.dp(this,Ui.ORDER_STATUS_PAD_V_DP),Ui.dp(this,Ui.ORDER_STATUS_PAD_H_DP),Ui.dp(this,Ui.ORDER_STATUS_PAD_V_DP));st.setBackground(Ui.roundRect(statusBg(o.status),999,this));if(Ui.bool("visibility.orderStatusBadge",true))top.addView(st);
        TextView name=Ui.text(this,o.customerName().isEmpty()?ct("common.customer","Customer","الزبون"):o.customerName(),Ui.ORDER_CUSTOMER_SP,Ui.TEXT,true);LinearLayout.LayoutParams np=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);np.topMargin=Ui.dp(this,8);if(Ui.SHOW_ORDER_CUSTOMER)root.addView(name,np);
        TextView timer=Ui.text(this,DisplayFormat.englishDigits(o.elapsedText(lang,System.currentTimeMillis())),Ui.ORDER_META_SP,Ui.MUTED,true);LinearLayout.LayoutParams tp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);tp.topMargin=Ui.dp(this,7);if(Ui.SHOW_ORDER_TIMER)root.addView(timer,tp);homeTimerViews.put(o.id,timer);homeRenderedOrders.put(o.id,o);
        String arrival = DisplayFormat.baghdadTime(o.expectedDeliveryMs(System.currentTimeMillis()));
        String deliveryMeta=deliveryTypeLabel(o)+"  •  "+lang.t("Expected arrival","الوقت المتوقع")+" "+arrival+"  •  "+itemCountLabel(o)+"  •  "+money(o.finalTotal);TextView important=Ui.text(this,DisplayFormat.englishDigits(deliveryMeta),13,Ui.TEXT,true);important.setPadding(Ui.dp(this,10),Ui.dp(this,7),Ui.dp(this,10),Ui.dp(this,7));important.setBackground(Ui.roundRect(Ui.SURFACE_ALT,9,this));LinearLayout.LayoutParams imp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);imp.topMargin=Ui.dp(this,8);root.addView(important,imp);
        StringBuilder list=new StringBuilder();int max=Math.min(3,o.items.size());for(int i=0;i<max;i++){OrderModel.OrderItem item=o.items.get(i);if(list.length()>0)list.append('\n');list.append(item.qty).append(" × ").append(lang.display(item.name));}if(o.items.size()>max)list.append("\n+ ").append(o.items.size()-max).append(lang.t(" more items"," مواد إضافية"));
        if(Ui.SHOW_ORDER_PREVIEW_ITEMS&&list.length()>0){TextView items=Ui.text(this,list.toString(),Ui.ORDER_ITEMS_SP,Ui.TEXT,false);items.setLineSpacing(0,1.15f);LinearLayout.LayoutParams ip=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ip.topMargin=Ui.dp(this,10);root.addView(items,ip);}
        if(o.hasPendingRevision()){TextView rev=Ui.text(this,lang.t("REVISION: ","تعديل جديد: ")+o.revisionText(),13,Ui.WARNING_TEXT,true);rev.setPadding(Ui.dp(this,10),Ui.dp(this,8),Ui.dp(this,10),Ui.dp(this,8));rev.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE_LIGHT,10,this));LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rp.topMargin=Ui.dp(this,9);root.addView(rev,rp);}
        if(o.hasPendingNoteNotice()){TextView note=Ui.text(this,lang.t("NOTE REQUIRES ACKNOWLEDGEMENT: ","ملاحظة تحتاج تأكيد الاطلاع: ")+o.branchNoteText(lang.isArabic()),13,Ui.WARNING_TEXT,true);note.setPadding(Ui.dp(this,10),Ui.dp(this,8),Ui.dp(this,10),Ui.dp(this,8));note.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE_LIGHT,10,this));LinearLayout.LayoutParams np2=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);np2.topMargin=Ui.dp(this,9);root.addView(note,np2);}
        if(!o.isDelivered()&&!o.isCancelled()&&!o.hasPendingBranchEvent()){
            LinearLayout actions=new LinearLayout(this);actions.setGravity(Gravity.CENTER_VERTICAL);LinearLayout.LayoutParams ax=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ax.topMargin=Ui.dp(this,12);root.addView(actions,ax);
            String label="";if("waiting".equals(o.status))label=lang.t("Accept & Print","قبول وطباعة");else if("accepted".equals(o.status))label=lang.t("Mark Dispatched","خرج للتوصيل");else if("dispatched".equals(o.status))label=lang.t("Mark Delivered","تم التوصيل");
            if(!label.isEmpty()&&Ui.bool("visibility.orderPrimaryAction",true)){boolean working=actionWorking;if(working)label=lang.t("Updating…","جارٍ التحديث…");int bg="waiting".equals(o.status)?Ui.GREEN:("dispatched".equals(o.status)?Ui.colorPath("components.orderActions.deliverBg",Ui.GREEN):Ui.colorPath("components.orderActions.dispatchBg",Ui.DARK));TextView primary=Ui.button(this,label,bg,Ui.colorPath("components.orderActions.text",Ui.ON_STRONG),Ui.BUTTON_RADIUS);primary.setEnabled(!working);primary.setAlpha(working ? .72f : 1f);primary.setOnClickListener(v->primaryOrderAction(o,primary));actions.addView(primary,new LinearLayout.LayoutParams(0,Ui.dp(this,Ui.ORDER_ACTION_HEIGHT_DP),1));}
            if("waiting".equals(o.status)&&Ui.bool("visibility.orderRejectAction",true)){TextView reject=Ui.dangerButton(this,lang.t("Reject","رفض"));reject.setOnClickListener(v->showRejectDialog(o));LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(Ui.dp(this,92),Ui.dp(this,Ui.ORDER_ACTION_HEIGHT_DP));rp.setMarginStart(Ui.dp(this,8));actions.addView(reject,rp);}
            if(("accepted".equals(o.status)||"dispatched".equals(o.status))&&Ui.bool("visibility.orderPrintAction",true)){TextView print=Ui.secondaryButton(this,lang.t("Print","طباعة"));print.setOnClickListener(v->printOrder(o,print));LinearLayout.LayoutParams pp=new LinearLayout.LayoutParams(Ui.dp(this,Ui.ORDER_PRINT_WIDTH_DP),Ui.dp(this,Ui.ORDER_ACTION_HEIGHT_DP));pp.setMarginStart(Ui.dp(this,8));actions.addView(print,pp);}
        }
        return root;
    }

    private View buildFallbackOrderCard(OrderModel o){
        LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);box.setPadding(Ui.dp(this,16),Ui.dp(this,14),Ui.dp(this,16),Ui.dp(this,14));box.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE,14,this));box.setOnClickListener(v->showOrderDetails(o));
        TextView no=Ui.text(this,lang.t("Order #","الطلب #")+safeOrderNo(o),18,Ui.TEXT,true);box.addView(no);
        TextView msg=Ui.text(this,lang.t("This order could not be fully displayed. Tap to open it.","تعذر عرض تفاصيل هذا الطلب بالكامل. اضغط لفتحه."),12,Ui.WARNING_TEXT,true);LinearLayout.LayoutParams mp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);mp.topMargin=Ui.dp(this,6);box.addView(msg,mp);
        return box;
    }

    private String safeOrderNo(OrderModel o){if(o==null)return "—";String x=o.orderNo;return x==null||x.trim().isEmpty()?"—":x.trim();}
    private String orderNoLabel(OrderModel o){return "\u2066#"+safeOrderNo(o)+"\u2069";}
    private String deliveryTypeLabel(OrderModel o){return "later".equalsIgnoreCase(o.deliveryWhen)?lang.t("Scheduled","مجدول"):lang.t("Delivery now","توصيل الآن");}
    private String itemCountLabel(OrderModel o){int count=0;for(OrderModel.OrderItem item:o.items)count+=Math.max(1,item.qty);return lang.isArabic()?count+" مادة":count+(count==1?" item":" items");}

    private void updateHomeTimers(){
        if(screen!=Screen.HOME||homeTimerViews.isEmpty())return;
        long now=System.currentTimeMillis();
        for(Map.Entry<String,TextView> e:homeTimerViews.entrySet()){
            OrderModel o=homeRenderedOrders.get(e.getKey());TextView t=e.getValue();
            if(o==null||t==null)continue;try{t.setText(DisplayFormat.englishDigits(o.elapsedText(lang,now)));}catch(Throwable ignored){}
        }
    }

    private void renderHomeBranchStatus(){
        if(branchStatusValue==null)return;
        JSONObject st=visibleBranchSettings();int active=repo.state().activeCount(branch(),System.currentTimeMillis());boolean manual=st.optBoolean("manualBusy",false);boolean autoBusy=st.optBoolean("autoBusy",true)&&active>=Math.max(1,st.optInt("maxActive",8));boolean busy=manual||autoBusy;int delay=Math.max(0,st.optInt("delayMinutes",0));int unavailable=repo.state().unavailableCount(branch());

        if(branchUnavailableAlert!=null){
            boolean show=Ui.SHOW_HOME_AVAIL_ALERT&&unavailable>0;
            branchUnavailableAlert.setVisibility(show?View.VISIBLE:View.GONE);
            if(show){
                if(branchUnavailableAlertText!=null)branchUnavailableAlertText.setText("⚠  "+ct("home.unavailableItems","Unavailable items","مواد غير متوفرة"));
                if(branchUnavailableAlertCount!=null)branchUnavailableAlertCount.setText(String.valueOf(unavailable));
            }
        }

        int closedAreas=0,extraAreas=0;
        JSONObject overrides=repo.state().areaOverrides();
        JSONObject nested=st.optJSONObject("areaOverrides");
        HashSet<String> countedAreaKeys=new HashSet<>();
        JSONArray assignedAreas=areaAssignmentsForBranch(st);
        for(int i=0;i<assignedAreas.length();i++){
            JSONObject route=assignedAreas.optJSONObject(i);if(route==null)continue;String key=route.optString("key",route.optString("id",areaKey(route)));if(key.isEmpty()||!countedAreaKeys.add(key))continue;JSONObject override=areaOverride(key,nested,overrides);if(override.optBoolean("closed",false))closedAreas++;if(Math.max(0,override.optInt("extraMinutes",0))>0)extraAreas++;
        }
        if(branchAreaAlertRow!=null){
            boolean showClosed=closedAreas>0,showExtra=extraAreas>0;branchAreaAlertRow.setVisibility(showClosed||showExtra?View.VISIBLE:View.GONE);branchClosedAreasAlert.setVisibility(showClosed?View.VISIBLE:View.GONE);branchExtraAreasAlert.setVisibility(showExtra?View.VISIBLE:View.GONE);
            if(showClosed)branchClosedAreasAlert.setText(lang.isArabic()?"مناطق مغلقة: "+closedAreas:"Closed areas: "+closedAreas);
            if(showExtra)branchExtraAreasAlert.setText(lang.isArabic()?"وقت إضافي للمناطق: "+extraAreas:"Area delays: "+extraAreas);
        }

        // Operational color language is shared with Windows: READY green, BUSY red, OFFLINE orange.
        // Extra ETA is an amber/yellow indication and never reuses the OFFLINE orange state.
        boolean deviceOnline=repo.branchDeviceOnline()&&(!hasConnectionState||lastConnectionOnline);
        branchStatusValue.setTextColor(Ui.ON_STRONG);branchActiveValue.setTextColor(Ui.ON_STRONG);branchDelayValue.setTextColor(Ui.ON_STRONG);
        branchActiveValue.setText(String.valueOf(active));
        branchDelayValue.setText(lang.isArabic()?(delay>0?"+"+delay+" دقيقة":"0 دقيقة"):(delay>0?"+"+delay+" min":"0 min"));

        int panelColor;String indicator;
        if(!deviceOnline){
            panelColor=Ui.STATUS_OFFLINE_BG;
            indicator=lang.t("OFFLINE","غير متصل");
        }else if(busy&&delay>0){
            panelColor=Ui.STATUS_BUSY_BG;
            indicator=lang.t("BUSY","مشغول");
        }else if(busy){
            panelColor=Ui.STATUS_BUSY_BG;
            indicator=lang.t("BUSY","مشغول");
        }else if(delay>0){
            panelColor=Ui.STATUS_DELAY_BG;
            indicator=lang.isArabic()?"جاهز  ✓":"✓  READY";
        }else{
            panelColor=Ui.STATUS_READY_BG;
            indicator=lang.isArabic()?"جاهز  ✓":"✓  READY";
        }
        if(branchStatusIndicator!=null){branchStatusIndicator.setText(indicator);branchStatusIndicator.setTextColor(Ui.ON_STRONG);branchStatusIndicator.setBackgroundColor(Color.TRANSPARENT);}
        if(branchStatusPanel!=null)branchStatusPanel.setBackground(Ui.roundRect(panelColor,Ui.HOME_STATUS_RADIUS_DP,this));
    }

    private void showBranchStatus(){
        toolbarTitle.setText(ct("nav.branchStatus","Branch Status","حالة الفرع"));
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(false);scroll.setClipToPadding(false);
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setPadding(Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP),Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_BOTTOM_DP));page.setLayoutDirection(lang.direction());page.setBackgroundColor(Ui.screenBg("branchStatus"));
        scroll.addView(page,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));content.addView(scroll,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        LinearLayout summary=new LinearLayout(this);summary.setOrientation(LinearLayout.VERTICAL);summary.setPadding(Ui.dp(this,Ui.BRANCH_SUMMARY_PAD_H_DP),Ui.dp(this,Ui.BRANCH_SUMMARY_PAD_V_DP),Ui.dp(this,Ui.BRANCH_SUMMARY_PAD_H_DP),Ui.dp(this,Ui.BRANCH_SUMMARY_PAD_V_DP));summary.setBackground(Ui.roundRect(Ui.BRANCH_SUMMARY_BG,Ui.CARD_RADIUS,this));summary.setElevation(Ui.dp(this,Ui.BRANCH_SUMMARY_ELEVATION_DP));
        TextView label=Ui.text(this,lang.t("Current status","الحالة الحالية"),10,Ui.LINE_STRONG,true);summary.addView(label);
        branchPageStatusValue=Ui.text(this,"—",Ui.BRANCH_SUMMARY_STATUS_SP,Ui.ON_STRONG,true);LinearLayout.LayoutParams sv=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);sv.topMargin=Ui.dp(this,5);summary.addView(branchPageStatusValue,sv);
        branchPageDelayValue=Ui.text(this,"",Ui.BRANCH_SUMMARY_META_SP,Ui.LINE,true);LinearLayout.LayoutParams dv=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);dv.topMargin=Ui.dp(this,8);summary.addView(branchPageDelayValue,dv);page.addView(summary,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        TextView receivingTitle=Ui.text(this,lang.t("Order Receiving","استقبال الطلبات"),15,Ui.TEXT,true);LinearLayout.LayoutParams rt=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rt.topMargin=Ui.dp(this,20);page.addView(receivingTitle,rt);
        TextView receivingHelp=Ui.text(this,lang.t("Switch the branch between Ready and Busy.","غيّر حالة الفرع بين جاهز ومشغول."),12,Ui.MUTED,false);LinearLayout.LayoutParams rh=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rh.topMargin=Ui.dp(this,5);page.addView(receivingHelp,rh);
        busyButton=Ui.warningButton(this,"");LinearLayout.LayoutParams bb=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.BRANCH_BUSY_BUTTON_HEIGHT_DP));bb.topMargin=Ui.dp(this,10);if(Ui.bool("visibility.branchBusyControl",true))page.addView(busyButton,bb);busyButton.setOnClickListener(v->toggleBusy());
        TextView etaTitle=Ui.text(this,lang.t("Extra ETA","الوقت الإضافي"),15,Ui.TEXT,true);LinearLayout.LayoutParams et=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);et.topMargin=Ui.dp(this,22);page.addView(etaTitle,et);
        TextView etaHelp=Ui.text(this,lang.t("Add extra time to new orders only.","أضف وقتاً إضافياً للطلبات الجديدة فقط."),12,Ui.MUTED,false);LinearLayout.LayoutParams eh=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);eh.topMargin=Ui.dp(this,5);page.addView(etaHelp,eh);
        LinearLayout delays=new LinearLayout(this);delays.setLayoutDirection(lang.direction());LinearLayout.LayoutParams dl=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.BRANCH_DELAY_BUTTON_HEIGHT_DP));dl.topMargin=Ui.dp(this,10);page.addView(delays,dl);
        branchDelay15Button=Ui.outlineButton(this,lang.t("+15 MIN","+15 دقيقة"));branchDelay15Button.setTextDirection(View.TEXT_DIRECTION_LTR);if(Ui.bool("visibility.branchDelay15",true))delays.addView(branchDelay15Button,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1));
        branchDelay30Button=Ui.outlineButton(this,lang.t("+30 MIN","+30 دقيقة"));branchDelay30Button.setTextDirection(View.TEXT_DIRECTION_LTR);LinearLayout.LayoutParams d30p=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);d30p.setMarginStart(Ui.dp(this,8));if(Ui.bool("visibility.branchDelay30",true))delays.addView(branchDelay30Button,d30p);
        resetDelayButton=Ui.delayCancelButton(this,lang.t("CANCEL EXTRA TIME","إلغاء الوقت الإضافي"));LinearLayout.LayoutParams rr=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.DELAY_CANCEL_HEIGHT_DP));rr.topMargin=Ui.dp(this,12);if(Ui.bool("visibility.branchDelayCancel",true))page.addView(resetDelayButton,rr);
        branchDelay15Button.setOnClickListener(v->changeDelay(15,false));branchDelay30Button.setOnClickListener(v->changeDelay(30,false));resetDelayButton.setOnClickListener(v->changeDelay(0,true));renderBranchStatusPage();
    }

    private void renderBranchStatusPage(){
        if(screen!=Screen.BRANCH_STATUS||branchPageStatusValue==null)return;
        JSONObject st=visibleBranchSettings();boolean manual=st.optBoolean("manualBusy",false);boolean autoBusy=st.optBoolean("autoBusy",true)&&repo.state().activeCount(branch(),System.currentTimeMillis())>=Math.max(1,st.optInt("maxActive",8));boolean busy=manual||autoBusy;int delay=Math.max(0,st.optInt("delayMinutes",0));boolean deviceOnline=repo.branchDeviceOnline()&&(!hasConnectionState||lastConnectionOnline);
        branchPageStatusValue.setText(!deviceOnline?lang.t("OFFLINE","غير متصل"):busy?lang.t("BUSY","مشغول"):lang.t("READY","جاهز لاستقبال الطلبات"));branchPageStatusValue.setTextColor(!deviceOnline?Ui.ORANGE_LIGHT:busy?Ui.RED_LIGHT:Ui.GREEN_LIGHT);branchPageDelayValue.setText(delay>0?(lang.isArabic()?"● وقت إضافي فعّال: +"+delay+" دقيقة":"● EXTRA ETA ACTIVE: +"+delay+" MIN"):lang.t("No extra ETA","لا يوجد وقت إضافي"));branchPageDelayValue.setTextColor(delay>0?Ui.YELLOW_LIGHT:Ui.LINE);branchPageDelayValue.setTextSize((delay>0?14:13)*Ui.TEXT_SCALE);
        if(busyButton!=null){busyButton.setEnabled(deviceOnline);busyButton.setAlpha(deviceOnline?1f:.55f);busyButton.setText(manual?lang.t("MARK READY","تعيين كجاهز"):lang.t("MARK BUSY","تعيين كمشغول"));busyButton.setBackground(manual?Ui.stroked(Ui.colorPath("components.branchPage.markReadyBg",Ui.GREEN),Ui.colorPath("components.branchPage.markReadyBorder",Ui.GREEN_DARK),Ui.BUTTON_RADIUS,1,this):Ui.stroked(Ui.colorPath("components.branchPage.markBusyBg",Ui.ORANGE),Ui.colorPath("components.branchPage.markBusyBorder",Ui.ORANGE_DARK),Ui.BUTTON_RADIUS,1,this));busyButton.setTextColor(Ui.ON_STRONG);}if(resetDelayButton!=null){resetDelayButton.setVisibility(delay>0&&Ui.bool("visibility.branchDelayCancel",true)?View.VISIBLE:View.GONE);if(delay>0){resetDelayButton.setText(lang.isArabic()?"✕  إلغاء الوقت الإضافي  (+"+delay+" دقيقة)":"✕  CANCEL EXTRA TIME  (+"+delay+" MIN)");resetDelayButton.setBackground(Ui.stroked(Ui.DELAY_CANCEL_BG,Ui.DELAY_CANCEL_BORDER,Ui.BUTTON_RADIUS,Ui.DELAY_CANCEL_BORDER_WIDTH,this));resetDelayButton.setTextColor(Ui.DELAY_CANCEL_TEXT);resetDelayButton.setTextSize(Ui.DELAY_CANCEL_TEXT_SIZE_SP*Ui.TEXT_SCALE);resetDelayButton.setElevation(Ui.dp(this,Ui.DELAY_CANCEL_ELEVATION_DP));}}
        boolean busyPending=optimisticManualBusy!=null,delayPending=optimisticBranchDelay!=null;
        if(busyButton!=null){busyButton.setEnabled(deviceOnline&&!busyPending);if(busyPending)busyButton.setText(lang.t("UPDATING…","جارٍ التحديث…"));busyButton.setAlpha(deviceOnline?(busyPending?.72f:1f):.55f);}
        if(branchDelay15Button!=null){branchDelay15Button.setEnabled(deviceOnline&&!delayPending);branchDelay15Button.setAlpha(delayPending?.72f:1f);}
        if(branchDelay30Button!=null){branchDelay30Button.setEnabled(deviceOnline&&!delayPending);branchDelay30Button.setAlpha(delayPending?.72f:1f);}
        if(resetDelayButton!=null){resetDelayButton.setEnabled(deviceOnline&&!delayPending);resetDelayButton.setAlpha(delayPending?.72f:1f);}
    }

    private JSONObject visibleBranchSettings(){
        JSONObject st=repo.state().branchSettings(branch());
        try{if(optimisticManualBusy!=null)st.put("manualBusy",optimisticManualBusy.booleanValue());if(optimisticBranchDelay!=null)st.put("delayMinutes",optimisticBranchDelay.intValue());}catch(Exception ignored){}
        return st;
    }
    private void renderVisibleBranchStatus(){if(screen==Screen.BRANCH_STATUS)renderBranchStatusPage();if(screen==Screen.HOME)renderHomeBranchStatus();}
    private void toggleBusy(){
        if(optimisticManualBusy!=null)return;JSONObject st=visibleBranchSettings();final boolean next=!st.optBoolean("manualBusy",false);optimisticManualBusy=Boolean.valueOf(next);renderVisibleBranchStatus();
        repo.updateBranchBusy(branch(),next,(ok,error)->{optimisticManualBusy=null;if(!ok)feedbackError(error);else feedbackSuccess(next?lang.t("Branch marked busy","تم تعيين الفرع كمشغول"):lang.t("Branch ready for orders","الفرع جاهز لاستقبال الطلبات"));renderVisibleBranchStatus();});
    }
    private void changeDelay(int add,boolean reset){
        if(optimisticBranchDelay!=null)return;JSONObject st=visibleBranchSettings();int current=Math.max(0,st.optInt("delayMinutes",0));final int next=reset?0:Math.min(180,current+add);optimisticBranchDelay=Integer.valueOf(next);renderVisibleBranchStatus();
        repo.adjustBranchDelay(branch(),add,reset,(ok,error)->{optimisticBranchDelay=null;if(!ok)feedbackError(error);else feedbackSuccess(lang.t("ETA adjustment saved","تم حفظ تعديل الوقت الإضافي"));renderVisibleBranchStatus();});
    }

    private void showAvailability(){
        toolbarTitle.setText(ct("nav.availability","Availability","توفر المواد"));
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setPadding(Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP),Ui.dp(this,Ui.SCREEN_PAD_H_DP),0);page.setLayoutDirection(lang.direction());page.setBackgroundColor(Ui.screenBg("availability"));
        content.addView(page,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));

        availabilitySearch=input(lang.t("Search items","ابحث عن مادة"),false);availabilitySearch.setText(availabilityQuery);page.addView(availabilitySearch,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,52)));availabilitySearch.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int st,int c,int a){}public void onTextChanged(CharSequence s,int st,int b,int c){availabilityQuery=s.toString();main.removeCallbacks(managementSearchRunnable);main.postDelayed(managementSearchRunnable,100L);}public void afterTextChanged(Editable e){}});
        LinearLayout filters=managementTabs();
        String[] fk={"all","available","unavailable"};
        String[] fl=lang.isArabic()?new String[]{"الكل","المتوفر","غير المتوفر"}:new String[]{"All","Available","Unavailable"};
        for(int i=0;i<fk.length;i++){
            final String key=fk[i];TextView b=tab(fl[i],key.equals(availabilityFilter));
            b.setOnClickListener(v->{if(key.equals(availabilityFilter))return;availabilityFilter=key;selectTab(filters,b,(View)availabilityList.getParent());renderAvailabilityItems();});
            LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);if(i>0)p.setMarginStart(Ui.dp(this,Ui.TAB_GAP_DP));filters.addView(b,p);
        }
        LinearLayout.LayoutParams fp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.TAB_HEIGHT_DP));fp.topMargin=Ui.dp(this,7);page.addView(filters,fp);
        availabilityResetButton=Ui.successButton(this,lang.t("MAKE ALL ITEMS AVAILABLE","إتاحة جميع المواد"));availabilityResetButton.setOnClickListener(v->confirmBulkReset("items",lang.t("Make every item available for this branch?","إتاحة جميع المواد لهذا الفرع؟"),lang.t("All items are available","تمت إتاحة جميع المواد")));LinearLayout.LayoutParams ap=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,50));ap.topMargin=Ui.dp(this,7);page.addView(availabilityResetButton,ap);
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(false);scroll.setClipToPadding(false);
        availabilityList=new LinearLayout(this);availabilityList.setOrientation(LinearLayout.VERTICAL);availabilityList.setLayoutDirection(lang.direction());availabilityList.setPadding(0,0,0,Ui.dp(this,22));
        scroll.addView(availabilityList,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        page.addView(scroll,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1));
        renderAvailabilityItems();
    }

    /*
     * Availability v42: category-first accordion.
     * The branch sees categories first. Tapping one category expands its items in place.
     * Product photos/SKUs are deliberately omitted: the action is item availability only.
     */
    private void renderAvailabilityItems(){
        if(screen!=Screen.AVAILABILITY||availabilityList==null)return;
        availabilityList.removeAllViews();
        availabilityRowViews.clear();availabilityToggleViews.clear();

        List<MenuItemModel> fullMenu=repo.state().menu(branch());int totalUnavailable=0;for(MenuItemModel m:fullMenu)if(!m.available)totalUnavailable++;
        if(availabilityResetButton!=null){availabilityResetButton.setEnabled(totalUnavailable>0);availabilityResetButton.setAlpha(totalUnavailable>0?1f:.5f);availabilityResetButton.setText(totalUnavailable>0?lang.t("MAKE ALL ITEMS AVAILABLE","إتاحة جميع المواد"):lang.t("ALL ITEMS ARE AVAILABLE","جميع المواد متاحة"));}
        String q=availabilityQuery.trim().toLowerCase(Locale.US);ArrayList<MenuItemModel> filtered=new ArrayList<>();for(MenuItemModel m:fullMenu){if(!q.isEmpty()&&!m.name.toLowerCase(Locale.US).contains(q))continue;if("available".equals(availabilityFilter)&&!m.available)continue;if("unavailable".equals(availabilityFilter)&&m.available)continue;filtered.add(m);}Collections.sort(filtered,(a,b)->{if(a.available!=b.available)return a.available?1:-1;int c=a.category.compareToIgnoreCase(b.category);return c!=0?c:a.name.compareToIgnoreCase(b.name);});List<MenuItemModel> menu=filtered;
        if(Ui.SHOW_AVAILABILITY_SUMMARY)addAvailabilitySummary(totalUnavailable);

        ArrayList<String> orderedCats=new ArrayList<>();
        for(MenuItemModel m:menu){String cat=m.category==null?"":m.category.trim();if(!cat.isEmpty()&&!orderedCats.contains(cat))orderedCats.add(cat);}

        if(!availabilityCategory.isEmpty()&&!orderedCats.contains(availabilityCategory))availabilityCategory="";
        if(orderedCats.isEmpty()){
            boolean menuLoaded=!repo.state().menu(branch()).isEmpty();
            String emptyLabel=menuLoaded
                ?("unavailable".equals(availabilityFilter)&&q.isEmpty()?lang.t("No unavailable items.","لا توجد مواد غير متوفرة."):lang.t("No items match this filter or search.","لا توجد مواد مطابقة لهذا الفلتر أو البحث."))
                :lang.t("No menu categories","لا توجد فئات في القائمة");
            TextView empty=Ui.text(this,emptyLabel,14,Ui.MUTED,true);empty.setGravity(Gravity.CENTER);
            LinearLayout.LayoutParams ep=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,96));availabilityList.addView(empty,ep);return;
        }

        for(String cat:orderedCats){
            ArrayList<MenuItemModel> items=new ArrayList<>();
            int unavailable=0;
            for(MenuItemModel m:menu){String itemCat=m.category==null?"":m.category.trim();if(cat.equals(itemCat)){items.add(m);if(!m.available)unavailable++;}}
            if(items.isEmpty())continue;
            addAvailabilityCategory(cat,items,unavailable,cat.equals(availabilityCategory));
        }
    }

    private void addAvailabilitySummary(int unavailable){
        boolean warning=unavailable>0;
        int bg=warning?Ui.AVAIL_SUMMARY_UNAVAILABLE_BG:Ui.AVAIL_SUMMARY_AVAILABLE_BG;
        int border=warning?Ui.RED_DARK:Ui.GREEN_DARK;
        LinearLayout card=new LinearLayout(this);card.setGravity(Gravity.CENTER_VERTICAL);card.setPadding(Ui.dp(this,16),0,Ui.dp(this,16),0);card.setLayoutDirection(lang.direction());card.setBackground(Ui.stroked(bg,border,Ui.CARD_RADIUS,1,this));card.setElevation(Ui.dp(this,Ui.CARD_ELEVATION_DP));
        LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.AVAIL_SUMMARY_HEIGHT_DP));cp.setMargins(Ui.dp(this,2),Ui.dp(this,8),Ui.dp(this,2),Ui.dp(this,12));availabilityList.addView(card,cp);

        TextView title=Ui.text(this,unavailable==0?ct("availability.allAvailable","All products available","كل المنتجات متوفرة"):ct("availability.unavailable","Products unavailable","منتج غير متوفر"),17,Ui.ON_STRONG,true);
        card.addView(title,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));
        TextView count=Ui.text(this,String.valueOf(unavailable),18,bg,true);count.setGravity(Gravity.CENTER);count.setBackground(Ui.roundRect(Ui.SURFACE,Ui.BUTTON_RADIUS,this));
        card.addView(count,new LinearLayout.LayoutParams(Ui.dp(this,42),Ui.dp(this,38)));
    }

    private void addAvailabilityCategory(String category,List<MenuItemModel> items,int unavailable,boolean expanded){
        LinearLayout group=new LinearLayout(this);group.setOrientation(LinearLayout.VERTICAL);group.setLayoutDirection(lang.direction());group.setBackground(Ui.roundRect(Ui.colorPath("components.availability.categoryBg",Ui.SURFACE),Ui.CARD_RADIUS,this));group.setElevation(Ui.dp(this,Ui.AVAIL_CATEGORY_ELEVATION_DP));
        LinearLayout.LayoutParams gp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);gp.setMargins(Ui.dp(this,2),Ui.dp(this,5),Ui.dp(this,2),Ui.dp(this,5));availabilityList.addView(group,gp);

        LinearLayout header=new LinearLayout(this);header.setGravity(Gravity.CENTER_VERTICAL);header.setPadding(Ui.dp(this,16),0,Ui.dp(this,14),0);header.setLayoutDirection(lang.direction());header.setClickable(true);header.setFocusable(true);header.setBackground(Ui.ripple(this,Ui.SURFACE,Ui.CARD_RADIUS));
        group.addView(header,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.AVAIL_CATEGORY_HEIGHT_DP)));

        TextView name=Ui.text(this,lang.display(category),Ui.AVAIL_CATEGORY_TEXT_SP,Ui.TEXT,true);name.setMaxLines(2);header.addView(name,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));
        if(unavailable>0){
            TextView badge=Ui.text(this,String.valueOf(unavailable),Ui.AVAIL_BADGE_TEXT_SP,Ui.ON_STRONG,true);badge.setGravity(Gravity.CENTER);badge.setBackground(Ui.roundRect(Ui.AVAIL_BADGE_BG,7,this));
            LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(Ui.dp(this,Ui.AVAIL_BADGE_WIDTH_DP),Ui.dp(this,Ui.AVAIL_BADGE_HEIGHT_DP));bp.setMarginStart(Ui.dp(this,10));header.addView(badge,bp);
        }
        TextView arrow=Ui.text(this,expanded?"⌃":"⌄",23,Ui.MUTED,true);arrow.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams ap=new LinearLayout.LayoutParams(Ui.dp(this,38),ViewGroup.LayoutParams.MATCH_PARENT);ap.setMarginStart(Ui.dp(this,8));header.addView(arrow,ap);
        header.setOnClickListener(v->{availabilityCategory=expanded?"":category;renderAvailabilityItems();});

        if(!expanded)return;
        View divider=new View(this);divider.setBackgroundColor(Ui.LINE);LinearLayout.LayoutParams dp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,1));dp.setMargins(Ui.dp(this,14),0,Ui.dp(this,14),0);group.addView(divider,dp);
        for(MenuItemModel item:items)addAvailabilityItem(group,item);
    }

    private void addAvailabilityItem(LinearLayout parent,MenuItemModel m){
        boolean working=availabilityBusy.contains(m.sku);
        LinearLayout row=new LinearLayout(this);row.setGravity(Gravity.CENTER_VERTICAL);row.setPadding(Ui.dp(this,16),Ui.dp(this,8),Ui.dp(this,14),Ui.dp(this,8));row.setLayoutDirection(lang.direction());
        parent.addView(row,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.AVAIL_ITEM_HEIGHT_DP)));

        TextView name=Ui.text(this,lang.display(m.name),Ui.AVAIL_ITEM_TEXT_SP,working?Ui.SLATE:Ui.TEXT,false);name.setMaxLines(2);row.addView(name,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));
        FrameLayout toggle=availabilitySwitch(m.available,working);
        LinearLayout.LayoutParams tp=new LinearLayout.LayoutParams(Ui.dp(this,Ui.AVAIL_SWITCH_WIDTH_DP),Ui.dp(this,Ui.AVAIL_SWITCH_HEIGHT_DP));tp.setMarginStart(Ui.dp(this,12));boolean showToggle=Ui.bool("visibility.availabilitySwitches",true);if(showToggle)row.addView(toggle,tp);
        availabilityRowViews.put(m.sku,row);availabilityToggleViews.put(m.sku,toggle);

        View.OnClickListener change=v->{
            if(availabilityBusy.contains(m.sku))return;
            final boolean next=!m.available;
            availabilityBusy.add(m.sku);
            row.setEnabled(false);row.setAlpha(.72f);if(showToggle)updateAvailabilitySwitch(toggle,next,true);
            repo.setAvailability(branch(),m.sku,next,(ok,error)->{
                availabilityBusy.remove(m.sku);
                View currentRow=availabilityRowViews.get(m.sku);FrameLayout currentToggle=availabilityToggleViews.get(m.sku);
                if(currentRow!=null){currentRow.setEnabled(true);currentRow.setAlpha(1f);currentRow.setClickable(showToggle);currentRow.setFocusable(showToggle);}
                if(!ok){if(currentToggle!=null)updateAvailabilitySwitch(currentToggle,m.available,false);feedbackError(error);}
                else if(currentToggle!=null)updateAvailabilitySwitch(currentToggle,next,false);
                // Success is rendered by the key-aware cc6_avail state callback. No duplicate full-page rebuild here.
            });
        };
        if(showToggle){toggle.setOnClickListener(change);row.setOnClickListener(change);row.setClickable(!working);row.setFocusable(!working);toggle.setEnabled(!working);}else{row.setClickable(false);row.setFocusable(false);}
    }

    private FrameLayout availabilitySwitch(boolean available,boolean working){
        FrameLayout track=new FrameLayout(this);track.setClickable(!working);track.setFocusable(!working);
        View knob=new View(this);knob.setBackground(Ui.roundRect(Ui.SURFACE,999,this));knob.setElevation(Ui.dp(this,1));
        FrameLayout.LayoutParams kp=new FrameLayout.LayoutParams(Ui.dp(this,Ui.AVAIL_SWITCH_KNOB_DP),Ui.dp(this,Ui.AVAIL_SWITCH_KNOB_DP));kp.setMargins(Ui.dp(this,3),0,Ui.dp(this,3),0);track.addView(knob,kp);
        updateAvailabilitySwitch(track,available,working);
        return track;
    }
    private void updateAvailabilitySwitch(FrameLayout track,boolean available,boolean working){
        if(track==null)return;track.setEnabled(!working);track.setClickable(!working);track.setFocusable(!working);
        int bg=working?Ui.LINE_STRONG:(available?Ui.AVAIL_SWITCH_ON_BG:Ui.AVAIL_SWITCH_OFF_BG);track.setBackground(Ui.roundRect(bg,999,this));
        if(track.getChildCount()>0){View knob=track.getChildAt(0);FrameLayout.LayoutParams kp=(FrameLayout.LayoutParams)knob.getLayoutParams();kp.gravity=Gravity.CENTER_VERTICAL|(available?Gravity.END:Gravity.START);knob.setLayoutParams(kp);}
    }

    private void showModifierAvailability(){
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setPadding(Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP),Ui.dp(this,Ui.SCREEN_PAD_H_DP),0);page.setLayoutDirection(lang.direction());page.setBackgroundColor(Ui.screenBg("availability"));content.addView(page,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        modifierSearch=input(lang.t("Search modifiers","ابحث عن إضافة"),false);modifierSearch.setText(modifierQuery);page.addView(modifierSearch,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,52)));modifierSearch.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int st,int c,int a){}public void onTextChanged(CharSequence s,int st,int b,int c){modifierQuery=s.toString();main.removeCallbacks(managementSearchRunnable);main.postDelayed(managementSearchRunnable,100L);}public void afterTextChanged(Editable e){}});
        LinearLayout filters=managementTabs();
        String[] keys={"all","available","unavailable"};
        String[] labels=lang.isArabic()?new String[]{"الكل","المتوفر","غير المتوفر"}:new String[]{"All","Available","Unavailable"};
        for(int i=0;i<keys.length;i++){
            final String key=keys[i];TextView b=tab(labels[i],key.equals(modifierFilter));
            b.setOnClickListener(v->{if(key.equals(modifierFilter))return;modifierFilter=key;selectTab(filters,b,(View)modifierList.getParent());renderModifierAvailability();});
            LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);if(i>0)p.setMarginStart(Ui.dp(this,Ui.TAB_GAP_DP));filters.addView(b,p);
        }
        LinearLayout.LayoutParams fp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.TAB_HEIGHT_DP));fp.topMargin=Ui.dp(this,7);page.addView(filters,fp);
        modifierResetButton=Ui.successButton(this,lang.t("MAKE ALL MODIFIERS AVAILABLE","إتاحة جميع الإضافات"));modifierResetButton.setOnClickListener(v->confirmBulkReset("modifiers",lang.t("Make every modifier available for this branch?","إتاحة جميع الإضافات لهذا الفرع؟"),lang.t("All modifiers are available","تمت إتاحة جميع الإضافات")));LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,50));rp.topMargin=Ui.dp(this,7);page.addView(modifierResetButton,rp);
        ScrollView scroll=new ScrollView(this);modifierList=new LinearLayout(this);modifierList.setOrientation(LinearLayout.VERTICAL);modifierList.setLayoutDirection(lang.direction());modifierList.setPadding(0,Ui.dp(this,8),0,Ui.dp(this,22));scroll.addView(modifierList,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));page.addView(scroll,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1));renderModifierAvailability();
    }

    private void renderModifierAvailability(){
        if(screen!=Screen.MODIFIER_AVAILABILITY||modifierList==null)return;
        modifierList.removeAllViews();
        JSONObject defs=repo.state().itemModifiersAll();JSONArray groups=defs.optJSONArray("__modifier_groups");
        JSONObject all=repo.state().modifierAvailabilityAll();JSONObject branchState=all.optJSONObject(branch());if(branchState==null)branchState=new JSONObject();
        int total=0,unavailable=0;
        if(groups!=null)for(int gi=0;gi<groups.length();gi++){JSONObject group=groups.optJSONObject(gi);if(group==null||!group.optBoolean("active",true))continue;JSONArray options=group.optJSONArray("options");if(options==null)continue;for(int oi=0;oi<options.length();oi++){JSONObject option=options.optJSONObject(oi);if(option==null||!option.optBoolean("active",true))continue;String id=option.optString("id","").trim();if(id.isEmpty())continue;total++;if(!branchState.optBoolean(id,true))unavailable++;}}
        if(modifierResetButton!=null){modifierResetButton.setEnabled(unavailable>0);modifierResetButton.setAlpha(unavailable>0?1f:.5f);modifierResetButton.setText(unavailable>0?lang.t("MAKE ALL MODIFIERS AVAILABLE","إتاحة جميع الإضافات"):lang.t("ALL MODIFIERS ARE AVAILABLE","جميع الإضافات متاحة"));}
        addModifierSummary(total,unavailable);
        String q=modifierQuery.trim().toLowerCase(Locale.US);int shownGroups=0;
        if(groups!=null)for(int gi=0;gi<groups.length();gi++){
            JSONObject group=groups.optJSONObject(gi);if(group==null||!group.optBoolean("active",true))continue;JSONArray options=group.optJSONArray("options");if(options==null)continue;
            String groupName=modifierDisplayName(group);if(groupName.isEmpty())groupName=lang.t("Modifier group","مجموعة إضافات");
            String groupKey=group.optString("id",group.optString("code","group_"+gi));ArrayList<JSONObject> visibleOptions=new ArrayList<>();int groupTotal=0,groupAvailable=0;
            for(int oi=0;oi<options.length();oi++){
                JSONObject option=options.optJSONObject(oi);if(option==null||!option.optBoolean("active",true))continue;String optionKey=option.optString("id","").trim();if(optionKey.isEmpty())continue;
                String optionName=modifierDisplayName(option);if(optionName.isEmpty())continue;
                boolean available=branchState.optBoolean(optionKey,true);groupTotal++;if(available)groupAvailable++;
                if(!q.isEmpty()&&!(groupName+" "+optionName).toLowerCase(Locale.US).contains(q))continue;if("available".equals(modifierFilter)&&!available)continue;if("unavailable".equals(modifierFilter)&&available)continue;visibleOptions.add(option);
            }
            if(visibleOptions.isEmpty())continue;
            boolean expanded=!q.isEmpty()||groupKey.equals(modifierExpandedGroupId);int groupStatusColor=groupAvailable==groupTotal?Ui.GREEN_DARK:groupAvailable==0?Ui.RED_DARK:Ui.ORANGE_DARK;int groupStatusBg=groupAvailable==groupTotal?Ui.GREEN_SOFT:groupAvailable==0?Ui.RED_SOFT:Ui.ORANGE_SOFT;
            LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setLayoutDirection(lang.direction());card.setPadding(Ui.dp(this,12),Ui.dp(this,8),Ui.dp(this,12),expanded?Ui.dp(this,10):Ui.dp(this,8));card.setBackground(Ui.stroked(groupStatusBg,groupStatusColor,12,1,this));
            LinearLayout header=new LinearLayout(this);header.setGravity(Gravity.CENTER_VERTICAL);header.setLayoutDirection(lang.direction());header.setPadding(Ui.dp(this,6),Ui.dp(this,5),Ui.dp(this,6),Ui.dp(this,5));header.setMinimumHeight(Ui.dp(this,54));
            TextView title=Ui.text(this,lang.display(groupName),17,Ui.TEXT,true);header.addView(title,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));TextView count=Ui.text(this,groupAvailable+" / "+groupTotal,14,groupStatusColor,true);count.setTextDirection(View.TEXT_DIRECTION_LTR);count.setGravity(Gravity.CENTER);header.addView(count,new LinearLayout.LayoutParams(Ui.dp(this,72),Ui.dp(this,38)));TextView arrow=Ui.text(this,expanded?"▲":"▼",15,groupStatusColor,true);arrow.setGravity(Gravity.CENTER);header.addView(arrow,new LinearLayout.LayoutParams(Ui.dp(this,36),Ui.dp(this,38)));final String toggleGroupKey=groupKey;header.setOnClickListener(v->{if(!modifierQuery.trim().isEmpty())return;modifierExpandedGroupId=toggleGroupKey.equals(modifierExpandedGroupId)?"":toggleGroupKey;renderModifierAvailability();});header.setClickable(true);header.setFocusable(true);card.addView(header);
            if(expanded)for(JSONObject option:visibleOptions){
                String optionKey=option.optString("id","").trim(),optionName=modifierDisplayName(option);boolean available=branchState.optBoolean(optionKey,true);
                final boolean next=!available;final String key=optionKey;LinearLayout row=new LinearLayout(this);row.setGravity(Gravity.CENTER_VERTICAL);row.setLayoutDirection(lang.direction());row.setPadding(Ui.dp(this,10),Ui.dp(this,4),Ui.dp(this,10),Ui.dp(this,4));row.setMinimumHeight(Ui.dp(this,58));row.setBackground(Ui.roundRect(available?Ui.SURFACE:Ui.RED_SOFT,10,this));
                TextView name=Ui.text(this,lang.display(optionName),15,available?Ui.TEXT:Ui.RED_DARK,!available);name.setMaxLines(2);row.addView(name,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));FrameLayout toggle=availabilitySwitch(available,modifierBusy.contains(key));LinearLayout.LayoutParams swp=new LinearLayout.LayoutParams(Ui.dp(this,Ui.AVAIL_SWITCH_WIDTH_DP),Ui.dp(this,Ui.AVAIL_SWITCH_HEIGHT_DP));swp.setMarginStart(Ui.dp(this,12));row.addView(toggle,swp);
                View.OnClickListener change=v->{if(modifierBusy.contains(key))return;modifierBusy.add(key);renderModifierAvailability();repo.setModifierAvailability(branch(),"",key,next,(ok,error)->{modifierBusy.remove(key);if(!ok)feedbackError(error);else feedbackSuccess(next?lang.t("Modifier available","تمت إتاحة الإضافة"):lang.t("Modifier unavailable","تم إيقاف الإضافة"));if(screen==Screen.MODIFIER_AVAILABILITY)renderModifierAvailability();});};row.setOnClickListener(change);toggle.setOnClickListener(change);row.setClickable(true);row.setFocusable(true);LinearLayout.LayoutParams rowp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rowp.topMargin=Ui.dp(this,6);card.addView(row,rowp);
            }
            LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);cp.bottomMargin=Ui.dp(this,8);modifierList.addView(card,cp);shownGroups++;
        }
        if(shownGroups==0){String msg="unavailable".equals(modifierFilter)&&q.isEmpty()?lang.t("No unavailable modifiers.","لا توجد إضافات غير متوفرة."):lang.t("No modifiers match this filter or search.","لا توجد إضافات مطابقة لهذا الفلتر أو البحث.");TextView empty=Ui.text(this,msg,14,Ui.MUTED,true);empty.setGravity(Gravity.CENTER);modifierList.addView(empty,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,96)));}
    }

    private void addModifierSummary(int total,int unavailable){
        boolean warning=unavailable>0;LinearLayout card=new LinearLayout(this);card.setGravity(Gravity.CENTER_VERTICAL);card.setLayoutDirection(lang.direction());card.setPadding(Ui.dp(this,16),0,Ui.dp(this,16),0);card.setBackground(Ui.stroked(warning?Ui.RED_SOFT:Ui.GREEN_SOFT,warning?Ui.RED_LIGHT:Ui.GREEN_LIGHT,Ui.CARD_RADIUS,1,this));
        TextView title=Ui.text(this,warning?(lang.isArabic()?unavailable+" إضافة غير متوفرة":unavailable+" unavailable modifiers"):lang.t("All modifiers are available","جميع الإضافات متاحة"),16,warning?Ui.RED_DARK:Ui.GREEN_DARK,true);card.addView(title,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));TextView count=Ui.text(this,unavailable+" / "+total,14,Ui.TEXT,true);count.setGravity(Gravity.CENTER);count.setTextDirection(View.TEXT_DIRECTION_LTR);card.addView(count,new LinearLayout.LayoutParams(Ui.dp(this,70),Ui.dp(this,38)));LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,64));p.bottomMargin=Ui.dp(this,8);modifierList.addView(card,p);
    }

    private String modifierDisplayName(JSONObject value){
        if(value==null)return "";
        String[] preferred=lang.isArabic()?new String[]{"nameAr","labelAr","titleAr","optionNameAr","name_ar","label_ar"}:new String[]{"nameEn","labelEn","titleEn","optionNameEn","name_en","label_en"};
        String[] fallback=lang.isArabic()?new String[]{"nameEn","labelEn","titleEn","optionNameEn","name","label","title","text","value"}:new String[]{"nameAr","labelAr","titleAr","optionNameAr","name","label","title","text","value"};
        for(String key:preferred){String text=value.optString(key,"").trim();if(!text.isEmpty())return modifierDisplayText(text);}
        for(String key:fallback){String text=value.optString(key,"").trim();if(!text.isEmpty())return modifierDisplayText(text);}
        return "";
    }

    private String modifierDisplayText(String text){String clean=text==null?"":text.trim();if(lang.isArabic()){String low=clean.toLowerCase(Locale.US);if("new modifier group".equals(low)||"modifier group".equals(low))return "مجموعة إضافات";if("option".equals(low)||"new option".equals(low))return "إضافة";}return lang.display(clean);}

    private void confirmBulkReset(String target,String message,String success){
        showOperatorDialog(confirmation(lang.t("Confirm bulk action","تأكيد الإجراء الشامل"),message,lang.t("Confirm","تأكيد"),
            lang.t("Cancel","إلغاء"),Ui.ORANGE_DARK,Ui.DARK,()->repo.resetBranchOperations(branch(),target,(ok,error)->{
                if(!ok)feedbackError(error);else feedbackSuccess(success);
            })),null);
    }

    private boolean areaIncludesBranch(JSONObject route,String target){
        if(route==null||target==null)return false;
        if(sameBranch(target,primaryBranchName(route)))return true;
        JSONArray backups=route.optJSONArray("backups");if(backups==null)return false;
        for(int i=0;i<backups.length();i++){
            Object x=backups.opt(i);
            if(sameBranch(target,backupBranchName(x)))return true;
        }
        return false;
    }

    private boolean sameBranch(String first,String second){return first!=null&&second!=null&&first.trim().equalsIgnoreCase(second.trim());}
    private String primaryBranchName(JSONObject route){return route==null?"":route.optString("branch",route.optString("primaryBranch",route.optString("primary_branch","")));}
    private String backupBranchName(Object value){
        if(!(value instanceof JSONObject))return value==null?"":String.valueOf(value);
        JSONObject x=(JSONObject)value;return x.optString("branch",x.optString("branchName",x.optString("branch_name",x.optString("name",""))));
    }

    private String areaRole(JSONObject route,String target){
        if(sameBranch(target,primaryBranchName(route)))return lang.t("Primary","رئيسي");
        JSONArray backups=route.optJSONArray("backups");if(backups!=null)for(int i=0;i<backups.length();i++){
            Object x=backups.opt(i);String b=backupBranchName(x);
            if(sameBranch(target,b)){int rank=x instanceof JSONObject?((JSONObject)x).optInt("rank",i+1):i+1;return lang.t("Backup #","احتياط #")+rank;}
        }
        return "";
    }

    private String areaKey(JSONObject route){
        String id=route==null?"":route.optString("id","").trim();
        if(!id.isEmpty())return id;
        String a=route==null?"":route.optString("area",route.optString("name","")).trim();
        return a.isEmpty()?"area":a;
    }

    private JSONObject areaOverride(String areaKey, JSONObject nested, JSONObject top){
        JSONObject optimistic=optimisticAreaOverrides.get(areaKey);if(optimistic!=null)return optimistic;
        JSONObject selected=nested==null?null:nested.optJSONObject(areaKey);
        // Accept the legacy/top-level state shape as a read fallback while branch_load remains
        // the write authority. This keeps Home and Area Management consistent during migration.
        JSONObject byBranch=top.optJSONObject(branch());JSONObject candidate=byBranch==null?null:byBranch.optJSONObject(areaKey);
        JSONObject byArea=top.optJSONObject(areaKey);if(byArea!=null){JSONObject branchValue=byArea.optJSONObject(branch());candidate=newerAreaOverride(candidate,branchValue==null&&byArea.has("closed")?byArea:branchValue);}
        selected=newerAreaOverride(selected,candidate);return selected==null?new JSONObject():selected;
    }

    private JSONObject newerAreaOverride(JSONObject first,JSONObject second){
        if(first==null)return second;if(second==null)return first;String a=first.optString("updatedAt","");String b=second.optString("updatedAt","");return !b.isEmpty()&&(a.isEmpty()||b.compareTo(a)>0)?second:first;
    }

    private void showAreas(){
        toolbarTitle.setText(lang.t("Area Management","ادارة المناطق"));
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackgroundColor(Ui.screenBg("availability"));
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setPadding(Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP),Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_BOTTOM_DP));page.setLayoutDirection(lang.direction());
        content.addView(page,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        areaSearch=input(lang.t("Search areas","ابحث عن منطقة"),false);areaSearch.setText(areaQuery);page.addView(areaSearch,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,52)));areaSearch.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int st,int c,int a){}public void onTextChanged(CharSequence s,int st,int b,int c){areaQuery=s.toString();main.removeCallbacks(managementSearchRunnable);main.postDelayed(managementSearchRunnable,100L);}public void afterTextChanged(Editable e){}});
        LinearLayout filters=managementTabs();
        String[] keys={"all","open","closed","extra"};
        String[] labels=lang.isArabic()?new String[]{"الكل","المفتوحة","المغلقة","وقت إضافي"}:new String[]{"All","Open","Closed","Extra time"};
        for(int i=0;i<keys.length;i++){
            final String key=keys[i];TextView b=tab(labels[i],key.equals(areaFilter));b.setTextSize(12);b.setOnClickListener(v->{if(key.equals(areaFilter))return;areaFilter=key;selectTab(filters,b,(View)areaList.getParent());renderAreaItems();areaList.setSelection(0);});
            LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);if(i>0)p.setMarginStart(Ui.dp(this,Ui.TAB_GAP_DP));filters.addView(b,p);
        }
        LinearLayout.LayoutParams fp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.TAB_HEIGHT_DP));fp.topMargin=Ui.dp(this,7);page.addView(filters,fp);
        areaResetButton=Ui.successButton(this,lang.t("OPEN ALL AREAS & CLEAR EXTRA TIME","فتح جميع المناطق وإلغاء الوقت الإضافي"));areaResetButton.setOnClickListener(v->confirmBulkReset("areas",lang.t("Open every area and remove all extra time for this branch?","فتح جميع المناطق وإلغاء الوقت الإضافي لهذا الفرع؟"),lang.t("All areas are open with no extra time","جميع المناطق مفتوحة بدون وقت إضافي")));LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,52));bp.topMargin=Ui.dp(this,7);page.addView(areaResetButton,bp);
        areaSummary=Ui.text(this,"",15,Ui.GREEN_DARK,true);
        areaSummary.setGravity(Gravity.CENTER);
        areaSummary.setPadding(Ui.dp(this,10),Ui.dp(this,10),Ui.dp(this,10),Ui.dp(this,10));
        LinearLayout.LayoutParams summaryParams=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);
        summaryParams.topMargin=Ui.dp(this,10);
        summaryParams.bottomMargin=Ui.dp(this,8);
        page.addView(areaSummary,summaryParams);

        FrameLayout listFrame=new FrameLayout(this);
        page.addView(listFrame,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1));
        areaList=new ListView(this);
        areaList.setDivider(null);
        areaList.setItemsCanFocus(true);
        areaList.setClipToPadding(false);
        areaList.setPadding(0,0,0,Ui.dp(this,12));
        areaAdapter=new AreaAdapter();
        areaList.setAdapter(areaAdapter);
        listFrame.addView(areaList,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));

        LinearLayout emptyPanel=new LinearLayout(this);
        emptyPanel.setOrientation(LinearLayout.VERTICAL);
        emptyPanel.setPadding(Ui.dp(this,12),0,Ui.dp(this,12),0);
        listFrame.addView(emptyPanel,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT,Gravity.CENTER));
        areaEmpty=Ui.text(this,"",15,Ui.MUTED,false);
        areaEmpty.setGravity(Gravity.CENTER);
        emptyPanel.addView(areaEmpty);
        areaRetry=Ui.secondaryButton(this,lang.t("Refresh areas","تحديث المناطق"));
        areaRetry.setOnClickListener(v->{repo.bootstrap();feedbackSuccess(lang.t("Refreshing areas…","جارٍ تحديث المناطق…"));});
        LinearLayout.LayoutParams retryParams=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);
        retryParams.topMargin=Ui.dp(this,12);
        emptyPanel.addView(areaRetry,retryParams);
        areaList.setEmptyView(emptyPanel);
        renderAreaItems();
    }

    private JSONArray areaAssignmentsForBranch(JSONObject settings){
        final String target=branch();
        // Prefer authoritative routes when the backend exposes them. Branch Manager
        // bootstrap currently uses branch-scoped derived assignments, so keep that
        // path as the backward-compatible fallback.
        JSONArray direct=repo.state().areaRoutes();
        if(direct!=null&&direct.length()>0){
            JSONArray out=new JSONArray();
            for(int i=0;i<direct.length();i++){
                JSONObject route=direct.optJSONObject(i);if(route==null||!areaIncludesBranch(route,target))continue;
                try{
                    JSONObject x=new JSONObject();
                    String key=areaKey(route),area=route.optString("area",route.optString("name",""));
                    x.put("key",key);x.put("id",route.optString("id",key));x.put("area",area);x.put("primaryBranch",primaryBranchName(route));
                    x.put("fee",Math.max(0,route.optInt("fee",0)));x.put("eta",Math.max(0,route.optInt("eta",45)));
                    if(sameBranch(target,primaryBranchName(route))){x.put("role","primary");}
                    else{
                        x.put("role","backup");int rank=1;JSONArray backups=route.optJSONArray("backups");
                        if(backups!=null)for(int j=0;j<backups.length();j++){Object b=backups.opt(j);if(sameBranch(target,backupBranchName(b))){rank=b instanceof JSONObject?Math.max(1,((JSONObject)b).optInt("rank",j+1)):j+1;break;}}
                        x.put("backupRank",rank);
                    }
                    out.put(x);
                }catch(Exception ignored){}
            }
            if(out.length()>0)return out;
        }
        JSONArray cached=settings.optJSONArray("areaAssignments");
        return cached==null?new JSONArray():cached;
    }

    private static final class AreaRow {
        final String key, name;
        final boolean primary, closed, pending;
        final int backupRank, extra;

        AreaRow(JSONObject route, String key, JSONObject override, boolean pending){
            this.key=key;
            this.name=route.optString("area","");
            this.primary="primary".equalsIgnoreCase(route.optString("role",""));
            this.backupRank=Math.max(1,route.optInt("backupRank",1));
            this.closed=override.optBoolean("closed",false);
            this.extra=Math.max(0,Math.min(180,override.optInt("extraMinutes",0)));
            this.pending=pending;
        }

        int priority(){return closed?0:extra>0?1:2;}
    }

    private final class AreaAdapter extends BaseAdapter {
        private List<AreaRow> rows=Collections.emptyList();

        void setRows(List<AreaRow> next){rows=next;notifyDataSetChanged();}
        @Override public int getCount(){return rows.size();}
        @Override public AreaRow getItem(int position){return rows.get(position);}
        @Override public long getItemId(int position){return position;}
        @Override public boolean isEnabled(int position){return false;}
        @Override public View getView(int position, View recycled, ViewGroup parent){
            AreaCard card=recycled==null?new AreaCard():(AreaCard)recycled;
            card.bind(getItem(position));
            return card;
        }
    }

    private void renderAreaItems(){
        if(areaAdapter==null)return;
        JSONObject settings=repo.state().branchSettings(branch());
        JSONObject nested=settings.optJSONObject("areaOverrides"), overrides=repo.state().areaOverrides();
        JSONArray routes=areaAssignmentsForBranch(settings);
        List<AreaRow> visible=new ArrayList<>();
        int closedCount=0,extraCount=0;
        String query=areaQuery.trim().toLowerCase(Locale.US);
        for(int i=0;i<routes.length();i++){
            JSONObject route=routes.optJSONObject(i);
            if(route==null)continue;
            String key=route.optString("key",route.optString("id","area"));
            AreaRow row=new AreaRow(route,key,areaOverride(key,nested,overrides),areaBusy.contains(key));
            if(row.closed)closedCount++;
            if(row.extra>0)extraCount++;
            if(!query.isEmpty()&&!row.name.toLowerCase(Locale.US).contains(query))continue;
            if(("open".equals(areaFilter)&&row.closed)||("closed".equals(areaFilter)&&!row.closed)||("extra".equals(areaFilter)&&row.extra==0))continue;
            visible.add(row);
        }
        Collections.sort(visible,(a,b)->a.priority()!=b.priority()?Integer.compare(a.priority(),b.priority()):a.name.compareToIgnoreCase(b.name));
        boolean hasChanges=closedCount>0||extraCount>0;
        areaResetButton.setEnabled(hasChanges);
        areaResetButton.setAlpha(hasChanges?1f:.5f);
        areaResetButton.setText(hasChanges?lang.t("OPEN ALL AREAS & CLEAR EXTRA TIME","فتح جميع المناطق وإلغاء الوقت الإضافي"):lang.t("ALL AREAS OPEN — NO EXTRA TIME","جميع المناطق مفتوحة بدون وقت إضافي"));
        areaSummary.setText((lang.isArabic()?"مغلقة: ":"Closed: ")+closedCount+"  •  "+(lang.isArabic()?"وقت إضافي: ":"Extra time: ")+extraCount);
        areaSummary.setTextColor(hasChanges?Ui.WARNING_TEXT:Ui.GREEN_DARK);
        areaSummary.setBackground(Ui.stroked(hasChanges?Ui.ORANGE_SOFT:Ui.GREEN_SOFT,hasChanges?Ui.ORANGE_LIGHT:Ui.GREEN_LIGHT,Ui.CARD_RADIUS,1,this));
        if(visible.isEmpty()){
            boolean loaded=routes.length()>0||settings.has("areaAssignments")||repo.state().areaRoutes().length()>0;
            areaEmpty.setText(routes.length()>0?lang.t("No areas match this filter.","لا توجد مناطق مطابقة لهذا الفلتر.")
                :loaded?lang.t("No delivery areas are assigned to this branch as primary or backup.","لا توجد مناطق توصيل مرتبطة بهذا الفرع كرئيسي أو احتياط.")
                :lang.t("Area assignments are temporarily unavailable.","تعيينات المناطق غير متوفرة مؤقتاً."));
            areaEmpty.setTextColor(loaded?Ui.MUTED:Ui.RED_DARK);
            areaRetry.setVisibility(loaded?View.GONE:View.VISIBLE);
        }
        areaAdapter.setRows(visible);
    }

    private final class AreaCard extends FrameLayout {
        private final LinearLayout card;
        private final TextView name, role, status, plus15, plus30, reset;
        private AreaRow row;

        AreaCard(){
            super(MainActivity.this);
            Context context=getContext();
            card=new LinearLayout(context);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setPadding(Ui.dp(context,14),Ui.dp(context,12),Ui.dp(context,14),Ui.dp(context,12));
            FrameLayout.LayoutParams cardParams=new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);
            cardParams.bottomMargin=Ui.dp(context,10);
            addView(card,cardParams);

            LinearLayout head=new LinearLayout(context);
            head.setGravity(Gravity.CENTER_VERTICAL);
            card.addView(head);
            LinearLayout labels=new LinearLayout(context);
            labels.setOrientation(LinearLayout.VERTICAL);
            head.addView(labels,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));
            name=Ui.text(context,"",17,Ui.TEXT,true);
            labels.addView(name);
            role=Ui.text(context,"",13,Ui.MUTED,true);
            LinearLayout.LayoutParams roleParams=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);
            roleParams.topMargin=Ui.dp(context,4);
            labels.addView(role,roleParams);
            status=Ui.primaryButton(context,"");
            LinearLayout.LayoutParams statusParams=new LinearLayout.LayoutParams(Ui.dp(context,132),ViewGroup.LayoutParams.WRAP_CONTENT);
            statusParams.setMarginStart(Ui.dp(context,8));
            head.addView(status,statusParams);
            status.setOnClickListener(v->submitAreaOverride(row.key,!row.closed,row.extra));

            TextView etaLabel=Ui.text(context,lang.t("Extra ETA","وقت إضافي"),12,Ui.MUTED,true);
            LinearLayout.LayoutParams labelParams=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);
            labelParams.topMargin=Ui.dp(context,10);
            card.addView(etaLabel,labelParams);
            LinearLayout time=new LinearLayout(context);
            time.setGravity(Gravity.CENTER_VERTICAL);
            LinearLayout.LayoutParams timeParams=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);
            timeParams.topMargin=Ui.dp(context,5);
            card.addView(time,timeParams);
            plus15=addTimeButton(time,"+15",1,15);
            plus30=addTimeButton(time,"+30",1,30);
            plus15.setTextDirection(View.TEXT_DIRECTION_LTR);
            plus30.setTextDirection(View.TEXT_DIRECTION_LTR);
            reset=addTimeButton(time,lang.t("Clear Extra Time","إلغاء الوقت الإضافي"),1.7f,0);
        }

        private TextView addTimeButton(LinearLayout parent,String label,float weight,int minutes){
            TextView button=Ui.secondaryButton(getContext(),label);
            button.setElevation(0);
            LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,weight);
            if(parent.getChildCount()>0)params.setMarginStart(Ui.dp(getContext(),6));
            parent.addView(button,params);
            button.setOnClickListener(v->submitAreaOverride(row.key,row.closed,minutes==0?0:Math.min(180,row.extra+minutes)));
            return button;
        }

        void bind(AreaRow value){
            if(row==value)return;
            row=value;
            Context context=getContext();
            card.setBackground(Ui.stroked(row.closed?Ui.RED_SOFT:row.extra>0?Ui.ORANGE_SOFT:Ui.SURFACE,
                row.closed?Ui.RED_LIGHT:row.extra>0?Ui.ORANGE_LIGHT:Ui.LINE,Ui.CARD_RADIUS,1,context));
            String roleName=row.primary?lang.t("Primary","رئيسي"):lang.t("Backup #","احتياط #")+row.backupRank;
            name.setText(lang.display(row.name));
            role.setText(roleName+" · "+(row.closed?lang.t("Closed","مغلقة"):lang.t("Open","مفتوحة"))
                +(row.extra>0?" · +"+row.extra+" "+lang.t("min","دقيقة"):""));
            role.setTextColor(row.closed?Ui.RED_DARK:row.extra>0?Ui.WARNING_TEXT:Ui.GREEN_DARK);
            status.setText(row.pending?lang.t("Updating…","جارٍ التحديث…"):row.closed?lang.t("Open area","فتح المنطقة"):lang.t("Close area","إغلاق المنطقة"));
            status.setTextColor(row.pending?Ui.MUTED:row.closed?Ui.BUTTON_PRIMARY_FG:Ui.WARNING_TEXT);
            status.setBackground(Ui.ripple(context,row.pending?Ui.SURFACE_ALT:row.closed?Ui.BUTTON_PRIMARY_BG:Ui.ORANGE_SOFT,Ui.BUTTON_RADIUS));
            status.setElevation(0);
            status.setEnabled(!row.pending);
            plus15.setEnabled(!row.pending);
            plus30.setEnabled(!row.pending);
            reset.setEnabled(!row.pending);
            reset.setVisibility(row.extra>0?View.VISIBLE:View.GONE);
        }
    }

    private void submitAreaOverride(String key,boolean closed,int extraMinutes){
        if(areaBusy.contains(key))return;
        JSONObject optimistic=new JSONObject();try{optimistic.put("closed",closed);optimistic.put("extraMinutes",Math.max(0,Math.min(180,extraMinutes)));}catch(Exception ignored){}
        areaBusy.add(key);optimisticAreaOverrides.put(key,optimistic);renderAreaItems();
        repo.updateAreaOverride(branch(),key,closed,extraMinutes,(ok,error)->{
            areaBusy.remove(key);optimisticAreaOverrides.remove(key);
            if(screen==Screen.AREAS)renderAreaItems();
            if(!ok)feedbackError(error);
            else feedbackSuccess(extraMinutes>0?lang.t("Area updated","تم تحديث المنطقة والوقت"):lang.t("Area updated","تم تحديث المنطقة"));
        });
    }

    private void showHistory(){
        historyLoading=false;historyRefreshPending=false;historyCursor=null;historyPrevious.clear();historyFilterKey="";
        toolbarTitle.setText(ct("nav.history","Order History","سجل الطلبات"));
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setPadding(Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP),Ui.dp(this,Ui.SCREEN_PAD_H_DP),0);page.setLayoutDirection(lang.direction());page.setBackgroundColor(Ui.screenBg("history"));content.addView(page,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        historySearch=input(lang.t("Search order, customer or phone","ابحث برقم الطلب أو الزبون أو الهاتف"),false);historySearch.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(100)});historySearch.setText(historyQuery);if(Ui.SHOW_HISTORY_SEARCH)page.addView(historySearch,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.HISTORY_SEARCH_HEIGHT_DP)));
        historySearch.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int st,int c,int a){}public void onTextChanged(CharSequence s,int st,int b,int c){historyQuery=s.toString();if(screen==Screen.HISTORY){main.removeCallbacks(historyRefreshRunnable);main.postDelayed(historyRefreshRunnable,140L);}}public void afterTextChanged(Editable e){}});
        LinearLayout dateRow=new LinearLayout(this);dateRow.setGravity(Gravity.CENTER_VERTICAL);dateRow.setLayoutDirection(lang.direction());LinearLayout.LayoutParams drp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.HISTORY_DATE_HEIGHT_DP));drp.topMargin=Ui.dp(this,6);if(Ui.SHOW_HISTORY_DATE_FILTER)page.addView(dateRow,drp);
        historyDateButton=Ui.outlineButton(this,historyDateLabel());dateRow.addView(historyDateButton,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1));
        historyDateClear=Ui.secondaryButton(this,lang.t("ALL DATES","كل التواريخ"));historyDateClear.setTextColor(Ui.MUTED);LinearLayout.LayoutParams clearP=new LinearLayout.LayoutParams(Ui.dp(this,Ui.HISTORY_DATE_CLEAR_WIDTH_DP),ViewGroup.LayoutParams.MATCH_PARENT);clearP.setMarginStart(Ui.dp(this,6));dateRow.addView(historyDateClear,clearP);historyDateClear.setVisibility(historyDateKey.isEmpty()?View.GONE:View.VISIBLE);
        historyDateButton.setOnClickListener(v->pickHistoryDate());historyDateClear.setOnClickListener(v->{historyDateKey="";updateHistoryDateControls();renderHistoryItems();});
        LinearLayout tabs=new LinearLayout(this);tabs.setPadding(Ui.dp(this,Ui.TAB_INSET_DP),Ui.dp(this,Ui.TAB_INSET_DP),Ui.dp(this,Ui.TAB_INSET_DP),Ui.dp(this,Ui.TAB_INSET_DP));tabs.setBackground(Ui.roundRect(Ui.TAB_CONTAINER_BG,13,this));tabs.setLayoutDirection(lang.direction());
        historyDelivered=tab(ct("history.delivered","Delivered","تم التوصيل"),"delivered".equals(historyKind));historyCancelled=tab(ct("history.cancelled","Cancelled","ملغاة"),"cancelled".equals(historyKind));historyFailed=tab(lang.t("Failed","تعذر التوصيل"),"failed".equals(historyKind));tabs.addView(historyDelivered,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1));LinearLayout.LayoutParams c=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);c.setMarginStart(Ui.dp(this,4));tabs.addView(historyCancelled,c);LinearLayout.LayoutParams f=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);f.setMarginStart(Ui.dp(this,4));tabs.addView(historyFailed,f);LinearLayout.LayoutParams t=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.HISTORY_TAB_HEIGHT_DP));t.topMargin=Ui.dp(this,6);page.addView(tabs,t);
        historyDelivered.setOnClickListener(v->showHistoryKind("delivered",tabs,historyDelivered));
        historyCancelled.setOnClickListener(v->showHistoryKind("cancelled",tabs,historyCancelled));
        historyFailed.setOnClickListener(v->showHistoryKind("failed",tabs,historyFailed));
        historyNavigation=new LinearLayout(this);
        historyPreviousButton=Ui.outlineButton(this,lang.t("Previous","السابق"));
        TextView refresh=Ui.outlineButton(this,lang.t("Refresh","تحديث"));
        historyNextButton=Ui.outlineButton(this,lang.t("Next","التالي"));
        historyNavigation.addView(historyPreviousButton,new LinearLayout.LayoutParams(0,Ui.dp(this,48),1));
        historyNavigation.addView(refresh,new LinearLayout.LayoutParams(0,Ui.dp(this,48),1));
        historyNavigation.addView(historyNextButton,new LinearLayout.LayoutParams(0,Ui.dp(this,48),1));
        page.addView(historyNavigation,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        refresh.setOnClickListener(v->{historyCursor=null;historyPrevious.clear();renderHistoryItems();});

        FrameLayout listFrame=new FrameLayout(this);
        page.addView(listFrame,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1));
        historyList=new ListView(this);
        historyList.setDivider(null);
        historyList.setItemsCanFocus(true);
        historyList.setClipToPadding(false);
        historyList.setPadding(0,0,0,Ui.dp(this,12));
        historyAdapter=new HistoryAdapter();
        historyList.setAdapter(historyAdapter);
        listFrame.addView(historyList,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        historyList.setOnItemClickListener((parent,view,position,id)->showOrderDetails(historyAdapter.getItem(position)));

        LinearLayout emptyPanel=new LinearLayout(this);
        emptyPanel.setOrientation(LinearLayout.VERTICAL);
        emptyPanel.setPadding(Ui.dp(this,16),0,Ui.dp(this,16),0);
        listFrame.addView(emptyPanel,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT,Gravity.CENTER));
        historyMessage=Ui.text(this,"",15,Ui.MUTED,false);
        historyMessage.setGravity(Gravity.CENTER);
        emptyPanel.addView(historyMessage);
        historyRetry=Ui.outlineButton(this,lang.t("Retry","إعادة المحاولة"));
        historyRetry.setOnClickListener(v->renderHistoryItems());
        LinearLayout.LayoutParams retryParams=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);
        retryParams.topMargin=Ui.dp(this,10);
        emptyPanel.addView(historyRetry,retryParams);
        historyList.setEmptyView(emptyPanel);
        renderHistoryItems();
    }

    private String historyDateLabel(){return historyDateKey.isEmpty()?lang.t("Choose date","اختر التاريخ"):historyDateKey.substring(8,10)+"-"+historyDateKey.substring(5,7)+"-"+historyDateKey.substring(0,4);}
    private void updateHistoryDateControls(){if(historyDateButton!=null)historyDateButton.setText(historyDateLabel());if(historyDateClear!=null)historyDateClear.setVisibility(historyDateKey.isEmpty()?View.GONE:View.VISIBLE);}
    private void pickHistoryDate(){Calendar c=Calendar.getInstance();if(!historyDateKey.isEmpty()){try{Date d=new SimpleDateFormat("yyyy-MM-dd",Locale.US).parse(historyDateKey);if(d!=null)c.setTime(d);}catch(Exception ignored){}}showOperatorDialog(new DatePickerDialog(this,(view,year,month,day)->{historyDateKey=String.format(Locale.US,"%04d-%02d-%02d",year,month+1,day);updateHistoryDateControls();renderHistoryItems();},c.get(Calendar.YEAR),c.get(Calendar.MONTH),c.get(Calendar.DAY_OF_MONTH)),null);}
    private boolean matchesHistoryDate(OrderModel o){if(historyDateKey.isEmpty())return true;long ms=o.createdMs();if(ms<=0)return false;return historyDateKey.equals(new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date(ms)));}
    private void showHistoryKind(String kind,LinearLayout tabs,TextView button){
        if(historyKind.equals(kind))return;
        historyKind=kind;
        selectTab(tabs,button,(View)historyList.getParent());
        renderHistoryItems();
    }

    private void renderHistoryItems(){renderHistoryItems(false);}

    private void renderHistoryItems(boolean fromOrderUpdate){
        if(screen!=Screen.HISTORY||historyList==null)return;
        String filter=branch()+"|"+historyKind+"|"+historyQuery+"|"+historyDateKey;
        if(!filter.equals(historyFilterKey)){historyFilterKey=filter;historyCursor=null;historyPrevious.clear();historyLoading=false;}
        if(historyLoading){historyRefreshPending=true;return;}
        historyRefreshPending=false;
        final long generation=++historyRenderGeneration;
        boolean retainRows=fromOrderUpdate&&historyAdapter.getCount()>0;
        historyLoading=true;
        if(!retainRows){
            historyMessage.setText(lang.t("Loading history…","جارٍ تحميل السجل…"));
            historyRetry.setVisibility(View.GONE);
            historyNavigation.setVisibility(View.GONE);
            historyAdapter.setRows(Collections.emptyList());
        }
        repo.loadHistory(historyKind,historyQuery.trim(),historyDateKey,historyCursor,(ok,rows,next)->{
            if(generation!=historyRenderGeneration)return;
            historyLoading=false;
            if(screen!=Screen.HISTORY||historyList==null)return;
            // A search edit may have occurred while its debounced request was waiting to start.
            if(!filter.equals(branch()+"|"+historyKind+"|"+historyQuery+"|"+historyDateKey))return;
            if(historyRefreshPending){
                historyRefreshAfterAlert=true;
                main.removeCallbacks(liveHistoryRefreshRunnable);
                main.postDelayed(liveHistoryRefreshRunnable,350L);
            }
            if(!ok){
                if(retainRows)return;
                historyMessage.setText(lang.t("Could not load history. Your active orders are unaffected.","تعذر تحميل السجل. الطلبات النشطة لم تتأثر."));
                historyRetry.setVisibility(View.VISIBLE);
                return;
            }
            historyNavigation.setVisibility(View.VISIBLE);
            historyPreviousButton.setEnabled(!historyPrevious.isEmpty());
            historyPreviousButton.setAlpha(historyPrevious.isEmpty()?.45f:1f);
            historyNextButton.setEnabled(next!=null);
            historyNextButton.setAlpha(next==null?.45f:1f);
            historyPreviousButton.setOnClickListener(v->{historyCursor=historyPrevious.remove(historyPrevious.size()-1);renderHistoryItems();});
            historyNextButton.setOnClickListener(v->{historyPrevious.add(historyCursor);historyCursor=next;renderHistoryItems();});
            historyMessage.setText(lang.t("No orders found","لا توجد طلبات"));
            int visible=retainRows?historyList.getFirstVisiblePosition():0;
            View first=retainRows?historyList.getChildAt(0):null;
            int top=first==null?0:first.getTop();
            historyAdapter.setRows(rows);
            if(retainRows&&!rows.isEmpty())historyList.setSelectionFromTop(Math.min(visible,rows.size()-1),top);
            else historyList.setSelection(0);
        });
    }

    private final class HistoryAdapter extends BaseAdapter {
        private List<OrderModel> rows=Collections.emptyList();

        void setRows(List<OrderModel> next){rows=next;notifyDataSetChanged();}
        @Override public int getCount(){return rows.size();}
        @Override public OrderModel getItem(int position){return rows.get(position);}
        @Override public long getItemId(int position){return position;}
        @Override public View getView(int position,View recycled,ViewGroup parent){
            HistoryCard card=recycled==null?new HistoryCard():(HistoryCard)recycled;
            card.bind(getItem(position));
            return card;
        }
    }

    private final class HistoryCard extends FrameLayout {
        private final TextView number, status, name, meta, operations, total;
        private OrderModel order;

        HistoryCard(){
            super(MainActivity.this);
            Context c=getContext();
            LinearLayout panel=new LinearLayout(c);
            panel.setOrientation(LinearLayout.VERTICAL);
            panel.setPadding(Ui.dp(c,Ui.HISTORY_CARD_PAD_H_DP),Ui.dp(c,Ui.HISTORY_CARD_PAD_TOP_DP),
                Ui.dp(c,Ui.HISTORY_CARD_PAD_H_DP),Ui.dp(c,Ui.HISTORY_CARD_PAD_BOTTOM_DP));
            panel.setLayoutDirection(lang.direction());
            panel.setBackground(Ui.stroked(Ui.colorPath("components.history.cardBg",Ui.SURFACE),Ui.LINE,Ui.CARD_RADIUS,1,c));
            FrameLayout.LayoutParams params=new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);
            params.setMargins(Ui.dp(c,2),Ui.dp(c,4),Ui.dp(c,2),Ui.dp(c,5));
            addView(panel,params);

            LinearLayout top=new LinearLayout(c);
            top.setGravity(Gravity.CENTER_VERTICAL);
            panel.addView(top);
            number=Ui.text(c,"",Ui.HISTORY_ORDER_NO_SP,Ui.TEXT,true);
            number.setTextDirection(View.TEXT_DIRECTION_LTR);
            top.addView(number,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));
            status=Ui.text(c,"",Ui.HISTORY_STATUS_TEXT_SIZE_SP,Ui.TEXT,true);
            status.setGravity(Gravity.CENTER);
            status.setMinWidth(Ui.dp(c,Ui.HISTORY_STATUS_MIN_WIDTH_DP));
            status.setMinHeight(Ui.dp(c,Ui.HISTORY_STATUS_MIN_HEIGHT_DP));
            status.setPadding(Ui.dp(c,Ui.HISTORY_STATUS_PAD_H_DP),Ui.dp(c,Ui.HISTORY_STATUS_PAD_V_DP),
                Ui.dp(c,Ui.HISTORY_STATUS_PAD_H_DP),Ui.dp(c,Ui.HISTORY_STATUS_PAD_V_DP));
            if(Ui.bool("visibility.historyStatusBadge",true))top.addView(status);
            name=addHistoryText(panel,Ui.HISTORY_CUSTOMER_SP,Ui.TEXT,true,7);
            meta=addHistoryText(panel,Ui.HISTORY_META_SP,Ui.MUTED,false,5);
            meta.setTextDirection(lang.isArabic()?View.TEXT_DIRECTION_RTL:View.TEXT_DIRECTION_LTR);
            operations=addHistoryText(panel,12,Ui.MUTED,true,5);
            total=addHistoryText(panel,Ui.HISTORY_TOTAL_SP,Ui.TEXT,true,7);
            TextView details=addHistoryText(panel,11,Ui.MUTED,true,5);
            details.setText(lang.t("Tap for details  ›","اضغط لعرض التفاصيل  ‹"));
            details.setGravity(Gravity.END);
        }

        private TextView addHistoryText(LinearLayout parent,float size,int color,boolean bold,int margin){
            TextView text=Ui.text(getContext(),"",size,color,bold);
            LinearLayout.LayoutParams row=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);
            row.topMargin=Ui.dp(getContext(),margin);
            parent.addView(text,row);
            return text;
        }

        void bind(OrderModel value){
            if(order==value)return;
            order=value;
            boolean delivered=order.isDelivered(), cancelled=order.isCancelled();
            number.setText(orderNoLabel(order));
            status.setText((delivered?"✓ ":cancelled?"✕ ":"")+lang.status(order.status));
            status.setTextColor(delivered?Ui.HISTORY_STATUS_DELIVERED_TEXT:cancelled?Ui.HISTORY_STATUS_CANCELLED_TEXT:statusColor(order.status));
            int color=delivered?Ui.HISTORY_STATUS_DELIVERED_BG:cancelled?Ui.HISTORY_STATUS_CANCELLED_BG:statusBg(order.status);
            int border=delivered?Ui.HISTORY_STATUS_DELIVERED_BORDER:cancelled?Ui.HISTORY_STATUS_CANCELLED_BORDER:Ui.LINE_STRONG;
            status.setBackground(Ui.stroked(color,border,999,Ui.HISTORY_STATUS_BORDER_WIDTH,getContext()));
            String customer=order.customerName();
            name.setText(customer.isEmpty()?ct("common.customer","Customer","الزبون"):customer);
            meta.setText(DisplayFormat.orderMeta(order.phone,order.createdMs(),lang.isArabic()));
            operations.setText(DisplayFormat.englishDigits(deliveryTypeLabel(order)+"  •  "+itemCountLabel(order)));
            total.setText(ct("history.totalPrefix","Total: ","الإجمالي: ")+money(order.finalTotal));
        }
    }

    private Runnable showActionWorking(TextView button,String label){
        CharSequence original=button.getText();
        button.setText(label);
        button.setEnabled(false);
        button.setAlpha(.64f);
        button.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        return ()->{button.setText(original);button.setAlpha(1f);button.setEnabled(true);};
    }

    private void primaryOrderAction(OrderModel order,TextView button){
        primaryOrderAction(order,button,null);
    }

    private void primaryOrderAction(OrderModel order,TextView button,Dialog details){
        OrderModel latest=currentOrder(order.id);
        if(latest==null||!latest.status.equals(order.status)||latest.contentVersion!=order.contentVersion){
            feedbackError(lang.t("This order changed. Review its latest state.","تغيّر الطلب. راجع حالته الحالية."));
            refreshOrderAlerts();
            return;
        }
        if(orderActionsInFlight.contains(order.id))return;
        String next="accepted";
        String label=lang.t("Accepting order…","جارٍ قبول الطلب…");
        if("accepted".equals(order.status)){next="dispatched";label=lang.t("Updating delivery…","جارٍ تحديث التوصيل…");}
        else if("dispatched".equals(order.status)){next="delivered";label=lang.t("Confirming delivery…","جارٍ تأكيد التوصيل…");}
        Runnable restore=showActionWorking(button,label);
        performTransition(latest,next,"accepted".equals(next),null,null,null,(ok,error,updated)->{
            restore.run();
            if(details!=null)details.dismiss();
            if(!ok)feedbackError(error);
        });
    }

    private void performTransition(OrderModel order,String next,boolean printAfter,String reasonId,String reason,String details,
        NativeRepository.OrderCallback completion){
        OrderModel latest=currentOrder(order.id);
        if(latest==null||!latest.status.equals(order.status)||latest.contentVersion!=order.contentVersion){
            completion.done(false,lang.t("The order changed. Review its latest state.","تغيّر الطلب. راجع حالته الحالية."),latest);
            refreshOrderAlerts();
            return;
        }
        if(latest.hasPendingBranchEvent()){
            completion.done(false,latest.hasPendingRevision()?lang.t("Approve or reject the pending modification first.","اعتمد التعديل المعلق أو ارفضه أولاً."):
                lang.t("Acknowledge the pending order note first.","أكد الاطلاع على ملاحظة الطلب أولاً."),latest);
            refreshOrderAlerts();
            return;
        }
        if(!orderActionsInFlight.add(latest.id)){
            completion.done(false,lang.t("This order is already updating.","جارٍ تحديث هذا الطلب بالفعل."),latest);
            return;
        }
        repo.transition(latest,next,reasonId,reason,details,(ok,error,updated)->{
            orderActionsInFlight.remove(latest.id);
            completion.done(ok,error,updated);
            if(ok&&printAfter&&updated!=null){
                OrderReceiverService.refreshIfRunning();
                feedbackSuccess(lang.t("Order accepted — receipt queued","تم قبول الطلب — أُضيف الإيصال للطباعة"));
            }
            if(ok&&"delivered".equals(next))feedbackSuccess(lang.t("Order delivered","تم توصيل الطلب"));
            refreshOrderAlerts();
        });
    }

    private void showOrderDetails(OrderModel input){
        OrderModel o=currentOrder(input.id);if(o==null)o=input;
        final OrderModel order=o;
        Dialog d=new Dialog(this);d.requestWindowFeature(Window.FEATURE_NO_TITLE);FrameLayout frame=new FrameLayout(this);frame.setBackgroundColor(Ui.SURFACE);LinearLayout body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(Ui.dp(this,Ui.DIALOG_PAD_H_DP),Ui.dp(this,Ui.DIALOG_PAD_TOP_DP),Ui.dp(this,Ui.DIALOG_PAD_H_DP),Ui.dp(this,Ui.DIALOG_PAD_BOTTOM_DP));body.setLayoutDirection(lang.direction());ScrollView scroll=new ScrollView(this);scroll.addView(body,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));frame.addView(scroll,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));d.setContentView(frame);Window w=d.getWindow();if(w!=null){w.setBackgroundDrawableResource(android.R.color.transparent);w.setLayout(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT);w.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);}
        LinearLayout head=new LinearLayout(this);head.setGravity(Gravity.CENTER_VERTICAL);head.setLayoutDirection(lang.direction());body.addView(head,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));TextView no=Ui.text(this,orderNoLabel(order),Ui.DIALOG_ORDER_NO_SP,Ui.TEXT,true);no.setTextDirection(View.TEXT_DIRECTION_LTR);head.addView(no,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));TextView close=Ui.secondaryButton(this,"×");close.setContentDescription(lang.t("Close","إغلاق"));close.setBackground(Ui.roundRect(Ui.SECONDARY,999,this));close.setTextSize(Ui.numf("components.orderDialog.closeTextSizeSp",22f,14f,32f)*Ui.TEXT_SCALE);head.addView(close,new LinearLayout.LayoutParams(Ui.dp(this,Ui.DIALOG_CLOSE_SIZE_DP),Ui.dp(this,Ui.DIALOG_CLOSE_SIZE_DP)));close.setOnClickListener(v->d.dismiss());
        TextView status=Ui.text(this,lang.status(order.status),Ui.numf("components.orderDialog.statusSizeSp",13f,9f,22f),statusColor(order.status),true);status.setGravity(Gravity.CENTER);status.setPadding(Ui.dp(this,Ui.numi("components.orderDialog.statusPaddingHorizontalDp",10,3,24)),Ui.dp(this,Ui.numi("components.orderDialog.statusPaddingVerticalDp",6,2,16)),Ui.dp(this,Ui.numi("components.orderDialog.statusPaddingHorizontalDp",10,3,24)),Ui.dp(this,Ui.numi("components.orderDialog.statusPaddingVerticalDp",6,2,16)));status.setBackground(Ui.roundRect(statusBg(order.status),999,this));LinearLayout.LayoutParams st=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,ViewGroup.LayoutParams.WRAP_CONTENT);st.topMargin=Ui.dp(this,8);if(Ui.bool("visibility.orderDialogStatusBadge",true))body.addView(status,st);
        TextView name=Ui.text(this,order.customerName(),Ui.DIALOG_CUSTOMER_SP,Ui.TEXT,true);LinearLayout.LayoutParams np=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);np.topMargin=Ui.dp(this,14);body.addView(name,np);TextView meta=Ui.text(this,DisplayFormat.orderMeta(order.phone,order.createdMs(),lang.isArabic()),Ui.DIALOG_META_SP,Ui.MUTED,false);meta.setTextDirection(lang.isArabic()?View.TEXT_DIRECTION_RTL:View.TEXT_DIRECTION_LTR);LinearLayout.LayoutParams mp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);mp.topMargin=Ui.dp(this,6);body.addView(meta,mp);
        if(order.hasPendingRevision()){TextView r=Ui.text(this,lang.t("REVISION REQUIRES ACK: ","تعديل يحتاج تأكيد: ")+order.revisionText(),14,Ui.WARNING_TEXT,true);r.setPadding(Ui.dp(this,12),Ui.dp(this,10),Ui.dp(this,12),Ui.dp(this,10));r.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE_LIGHT,11,this));LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rp.topMargin=Ui.dp(this,10);body.addView(r,rp);}
        if(order.hasPendingNoteNotice()){TextView r=Ui.text(this,lang.t("ORDER NOTE REQUIRES ACKNOWLEDGEMENT: ","ملاحظة الطلب تحتاج تأكيد الاطلاع: ")+order.branchNoteText(lang.isArabic()),14,Ui.WARNING_TEXT,true);r.setPadding(Ui.dp(this,12),Ui.dp(this,10),Ui.dp(this,12),Ui.dp(this,10));r.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE_LIGHT,11,this));LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rp.topMargin=Ui.dp(this,10);body.addView(r,rp);}
        sectionTitle(body,lang.t("Delivery","التوصيل"));detailPair(body,lang.t("Delivery type","نوع الطلب"),deliveryTypeLabel(order));detailPair(body,lang.t("Address","العنوان"),order.addressText(lang));detailPair(body,lang.t("Expected arrival","الوقت المتوقع"),DisplayFormat.baghdadTime(order.expectedDeliveryMs(System.currentTimeMillis())));if("later".equalsIgnoreCase(order.deliveryWhen))detailPair(body,lang.t("Scheduled","مجدول"),DisplayFormat.baghdadDateTime(order.scheduledAt,lang.isArabic()));
        sectionTitle(body,lang.t("Items","المواد"));for(OrderModel.OrderItem i:order.items){LinearLayout itemBox=new LinearLayout(this);itemBox.setOrientation(LinearLayout.VERTICAL);itemBox.setPadding(Ui.dp(this,12),Ui.dp(this,10),Ui.dp(this,12),Ui.dp(this,10));itemBox.setBackground(Ui.roundRect(Ui.SURFACE_ALT,10,this));TextView it=Ui.text(this,i.qty+" × "+lang.display(i.name),16,Ui.TEXT,true);itemBox.addView(it);for(OrderModel.Modifier m:i.modifiers){String modifierName=m.quantityLabel(lang.display(m.name));TextView mod=Ui.text(this,"• "+modifierName,13,Ui.MUTED,false);LinearLayout.LayoutParams md=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);md.topMargin=Ui.dp(this,4);itemBox.addView(mod,md);}if(!i.note.isEmpty()){TextView note=Ui.text(this,lang.t("Note: ","ملاحظة: ")+i.note,13,Ui.WARNING_TEXT,true);LinearLayout.LayoutParams nd=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);nd.topMargin=Ui.dp(this,5);itemBox.addView(note,nd);}LinearLayout.LayoutParams ib=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ib.topMargin=Ui.dp(this,7);body.addView(itemBox,ib);}
        if(!order.generalNotes.isEmpty()){sectionTitle(body,lang.t("Order Notes","ملاحظات الطلب"));TextView n=Ui.text(this,order.generalNotes,14,Ui.TEXT,false);body.addView(n);}
        sectionTitle(body,lang.t("Total","الإجمالي"));detailPair(body,lang.t("Subtotal","المجموع الفرعي"),money(order.subtotal));detailPair(body,lang.t("Delivery","التوصيل"),money(order.deliveryFee));TextView total=Ui.text(this,lang.t("TOTAL  ","الإجمالي  ")+money(order.finalTotal),Ui.DIALOG_TOTAL_SP,Ui.TEXT,true);LinearLayout.LayoutParams tot=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);tot.topMargin=Ui.dp(this,8);body.addView(total,tot);
        sectionTitle(body,lang.t("Timeline","سجل الحالة"));if(order.statusHistory.length()==0){body.addView(Ui.text(this,lang.t("No status history.","لا يوجد سجل حالة."),13,Ui.MUTED,false));}else for(int i=0;i<order.statusHistory.length();i++){JSONObject h=order.statusHistory.optJSONObject(i);if(h!=null)addTimelineRow(body,h);}
        LinearLayout actions=new LinearLayout(this);actions.setGravity(Gravity.CENTER_VERTICAL);actions.setPadding(0,Ui.dp(this,16),0,Ui.dp(this,8));body.addView(actions,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        if(order.hasPendingRevision()){TextView ack=Ui.warningButton(this,lang.t("REVIEW CHANGES","مراجعة التغييرات"));actions.addView(ack,new LinearLayout.LayoutParams(0,Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP),1));ack.setOnClickListener(v->{OrderModel latest=currentOrder(order.id);d.dismiss();if(latest!=null&&latest.hasPendingRevision())showActionAlert(latest,"revision");else feedbackError(lang.t("This revision is no longer pending.","لم يعد هذا التعديل معلقاً."));});}
        else if(order.hasPendingNoteNotice()){TextView ack=Ui.warningButton(this,lang.t("READ AND ACKNOWLEDGE NOTE","قراءة الملاحظة وتأكيدها"));actions.addView(ack,new LinearLayout.LayoutParams(0,Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP),1));ack.setOnClickListener(v->{OrderModel latest=currentOrder(order.id);d.dismiss();if(latest!=null&&latest.hasPendingNoteNotice())showActionAlert(latest,"note");else feedbackError(lang.t("This note is no longer pending.","لم تعد هذه الملاحظة معلقة."));});}
        else if(order.isActive()&&Ui.bool("visibility.orderPrimaryAction",true)){String label="waiting".equals(order.status)?lang.t("Accept & Print","قبول وطباعة"):"accepted".equals(order.status)?lang.t("Mark Dispatched","خرج للتوصيل"):lang.t("Mark Delivered","تم التوصيل");int actionBg="waiting".equals(order.status)?Ui.GREEN:"accepted".equals(order.status)?Ui.colorPath("components.orderActions.dispatchBg",Ui.DARK):Ui.colorPath("components.orderActions.deliverBg",Ui.GREEN);TextView action=Ui.button(this,label,actionBg,Ui.colorPath("components.orderActions.text",Ui.ON_STRONG),Ui.BUTTON_RADIUS);actions.addView(action,new LinearLayout.LayoutParams(0,Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP),1));action.setOnClickListener(v->primaryOrderAction(order,action,d));}
        if(!order.hasPendingBranchEvent()&&"dispatched".equals(order.status)){TextView failed=Ui.dangerButton(this,lang.t("FAILED DELIVERY","تعذر التوصيل"));LinearLayout.LayoutParams fp=new LinearLayout.LayoutParams(Ui.dp(this,138),Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP));fp.setMarginStart(Ui.dp(this,8));actions.addView(failed,fp);failed.setOnClickListener(v->{d.dismiss();showFailedDeliveryDialog(order);});}
        if(!order.hasPendingBranchEvent()&&!"waiting".equals(order.status)&&Ui.bool("visibility.orderPrintAction",true)){TextView print=Ui.secondaryButton(this,lang.t("Print","طباعة"));LinearLayout.LayoutParams pr=new LinearLayout.LayoutParams(Ui.dp(this,Ui.DIALOG_PRINT_WIDTH_DP),Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP));pr.leftMargin=Ui.dp(this,8);actions.addView(print,pr);print.setOnClickListener(v->printOrder(order,print));}
        if(!order.hasPendingBranchEvent()&&"waiting".equals(order.status)&&Ui.bool("visibility.orderRejectAction",true)){TextView reject=Ui.dangerButton(this,lang.t("Reject","رفض"));LinearLayout.LayoutParams rr=new LinearLayout.LayoutParams(Ui.dp(this,Ui.DIALOG_REJECT_WIDTH_DP),Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP));rr.leftMargin=Ui.dp(this,8);actions.addView(reject,rr);reject.setOnClickListener(v->{d.dismiss();showRejectDialog(order);});}
        showOperatorDialog(d,null);if(w!=null)w.setLayout(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT);
    }

    private void sectionTitle(LinearLayout body,String title){TextView t=Ui.text(this,title,Ui.DIALOG_SECTION_SP,Ui.MUTED,true);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);p.topMargin=Ui.dp(this,20);p.bottomMargin=Ui.dp(this,7);body.addView(t,p);}
    private void detailPair(LinearLayout body,String label,String value){LinearLayout row=new LinearLayout(this);row.setGravity(Gravity.TOP);row.setLayoutDirection(lang.direction());TextView l=Ui.text(this,label,13,Ui.MUTED,true);l.setGravity(lang.isArabic()?Gravity.RIGHT:Gravity.LEFT);TextView v=Ui.text(this,DisplayFormat.englishDigits(value==null||value.isEmpty()?"—":value),14,Ui.TEXT,false);v.setGravity(lang.isArabic()?Gravity.RIGHT|Gravity.TOP:Gravity.LEFT|Gravity.TOP);v.setTextDirection(lang.isArabic()?View.TEXT_DIRECTION_RTL:View.TEXT_DIRECTION_LTR);row.addView(l,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,.34f));LinearLayout.LayoutParams vp=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,.66f);vp.setMarginStart(Ui.dp(this,8));row.addView(v,vp);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);p.topMargin=Ui.dp(this,7);body.addView(row,p);}

    private void addTimelineRow(LinearLayout body,JSONObject h){LinearLayout row=new LinearLayout(this);row.setGravity(Gravity.CENTER_VERTICAL);row.setLayoutDirection(lang.direction());row.setPadding(Ui.dp(this,10),Ui.dp(this,8),Ui.dp(this,10),Ui.dp(this,8));row.setBackground(Ui.roundRect(Ui.SURFACE_ALT,9,this));TextView state=Ui.text(this,timelineStatus(h.optString("status","")),13,Ui.TEXT,true);row.addView(state,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,.42f));TextView at=Ui.text(this,DisplayFormat.baghdadDateTime(h.optString("at",""),lang.isArabic()),12,Ui.MUTED,false);at.setTextDirection(lang.isArabic()?View.TEXT_DIRECTION_RTL:View.TEXT_DIRECTION_LTR);at.setGravity(lang.isArabic()?Gravity.LEFT:Gravity.RIGHT);row.addView(at,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,.58f));LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);p.topMargin=Ui.dp(this,6);body.addView(row,p);}

    private static final class OutcomeReason { final String id,label; OutcomeReason(String id,String label){this.id=id;this.label=label;} }
    private List<OutcomeReason> configuredOutcomeReasons(String key,String[][] defaults){
        List<OutcomeReason> out=new ArrayList<>();JSONObject layout=repo.state().object("cc6_layout");JSONArray configured=layout.optJSONArray(key);
        if(configured!=null){for(int i=0;i<configured.length();i++){JSONObject x=configured.optJSONObject(i);if(x==null||!x.optBoolean("active",true))continue;String id=x.optString("id","").trim(),en=x.optString("name","").trim(),ar=x.optString("nameAr","").trim(),label=lang.isArabic()?(ar.isEmpty()?en:ar):(en.isEmpty()?ar:en);if(!id.isEmpty()&&!label.isEmpty())out.add(new OutcomeReason(id,label));}return out;}
        for(String[] x:defaults){String label=lang.isArabic()?x[2]:x[1];out.add(new OutcomeReason(x[0],label));}return out;
    }
    private interface ReasonAction {
        void run(BranchDialog dialog, TextView button, OutcomeReason reason);
    }

    private void showReasonDialog(String title,String instruction,String submitLabel,String backLabel,List<OutcomeReason> reasons,ReasonAction submit){
        BranchDialog dialog=new BranchDialog(this,lang,title,Ui.RED_DARK);
        dialog.addMessage(instruction);

        List<String> labels=new ArrayList<>();
        labels.add(lang.t("Select a reason","اختر السبب"));
        for(OutcomeReason reason:reasons)labels.add(reason.label);
        android.widget.Spinner spinner=new android.widget.Spinner(this,android.widget.Spinner.MODE_DROPDOWN);
        spinner.setLayoutDirection(lang.direction());
        spinner.setContentDescription(instruction);
        spinner.setBackground(Ui.stroked(Ui.SURFACE_ALT,Ui.LINE_STRONG,10,1,this));
        spinner.setAdapter(new android.widget.ArrayAdapter<String>(this,android.R.layout.simple_spinner_item,labels){
            @Override public View getView(int position,View recycled,ViewGroup parent){
                TextView text=recycled instanceof TextView?(TextView)recycled:Ui.text(MainActivity.this,"",16,Ui.TEXT,true);
                text.setText(labels.get(position)+"  ▾");
                text.setTextColor(position==0?Ui.MUTED:Ui.TEXT);
                text.setGravity(Gravity.START|Gravity.CENTER_VERTICAL);
                text.setPadding(Ui.dp(MainActivity.this,12),Ui.dp(MainActivity.this,10),Ui.dp(MainActivity.this,12),Ui.dp(MainActivity.this,10));
                return text;
            }

            @Override public View getDropDownView(int position,View recycled,ViewGroup parent){
                TextView text=recycled instanceof TextView?(TextView)recycled:Ui.text(MainActivity.this,"",16,Ui.TEXT,false);
                text.setText(labels.get(position));
                text.setTextColor(position==0?Ui.MUTED:Ui.TEXT);
                text.setLayoutDirection(lang.direction());
                text.setGravity(Gravity.START|Gravity.CENTER_VERTICAL);
                text.setMinHeight(Ui.dp(MainActivity.this,52));
                text.setPadding(Ui.dp(MainActivity.this,14),Ui.dp(MainActivity.this,10),Ui.dp(MainActivity.this,14),Ui.dp(MainActivity.this,10));
                return text;
            }
        });
        spinner.setMinimumHeight(Ui.dp(this,54));
        LinearLayout.LayoutParams field=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);
        field.topMargin=Ui.dp(this,11);
        dialog.body().addView(spinner,field);
        TextView apply=dialog.addAction(submitLabel,Ui.RED_DARK,Color.WHITE);
        apply.setEnabled(false);
        apply.setAlpha(.45f);
        spinner.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener(){
            @Override public void onItemSelected(android.widget.AdapterView<?> parent,View view,int position,long id){
                apply.setEnabled(position>0);
                apply.setAlpha(position>0?1f:.45f);
            }
            @Override public void onNothingSelected(android.widget.AdapterView<?> parent){
                apply.setEnabled(false);
                apply.setAlpha(.45f);
            }
        });
        apply.setOnClickListener(v->{
            int index=spinner.getSelectedItemPosition()-1;
            if(index>=0&&index<reasons.size())submit.run(dialog,apply,reasons.get(index));
        });
        dialog.addAction(backLabel,Ui.SURFACE_ALT,Ui.TEXT).setOnClickListener(v->dialog.dismiss());
        showOperatorDialog(dialog,null);
    }

    private void showRejectDialog(OrderModel order){
        String[][] defaults={{"branch-unavailable","Branch unavailable","الفرع غير متاح"},{"item-unavailable","Item unavailable","المادة غير متوفرة"},{"wrong-address","Wrong address","العنوان غير صحيح"},{"duplicate-order","Duplicate order","طلب مكرر"}};List<OutcomeReason> reasons=configuredOutcomeReasons("orderRejectionReasons",defaults);if(reasons.isEmpty()){feedbackError(lang.t("No active order rejection reason is configured. Ask an administrator.","لا يوجد سبب رفض نشط. اطلب من مسؤول النظام إضافة سبب."));return;}
        showReasonDialog(lang.t("Reject order ","رفض الطلب ")+orderNoLabel(order),lang.t("Choose one rejection reason","اختر سبب الرفض"),
            lang.t("Reject order","رفض الطلب"),lang.t("Cancel","إلغاء"),reasons,(dialog,button,reason)->{
                confirmOutcome(dialog,button,order,"cancelled",reason,lang.t("Rejecting order…","جارٍ رفض الطلب…"));
            });
    }

    private void showFailedDeliveryDialog(OrderModel order){
        String[][] defaults={{"customer-unreachable","Customer unreachable","تعذر الوصول إلى الزبون"},{"wrong-address","Wrong or incomplete address","العنوان غير صحيح أو غير مكتمل"},{"customer-refused","Customer refused delivery","رفض الزبون استلام الطلب"},{"driver-issue","Driver could not complete delivery","تعذر على السائق إكمال التوصيل"},{"unsafe-location","Unsafe delivery location","موقع التوصيل غير آمن"}};List<OutcomeReason> reasons=configuredOutcomeReasons("failedDeliveryReasons",defaults);if(reasons.isEmpty()){feedbackError(lang.t("No active failed-delivery reason is configured. Ask an administrator.","لا يوجد سبب نشط لتعذر التوصيل. اطلب من مسؤول النظام إضافة سبب."));return;}
        showReasonDialog(lang.t("Mark failed delivery","تسجيل تعذر التوصيل"),lang.t("Choose one failed-delivery reason","اختر سبب تعذر التوصيل"),
            lang.t("Confirm","تأكيد"),lang.t("Cancel","إلغاء"),reasons,(dialog,button,reason)->{
                confirmOutcome(dialog,button,order,"failed",reason,lang.t("Updating delivery…","جارٍ تحديث التوصيل…"));
            });
    }

    private void confirmOutcome(BranchDialog dialog,TextView button,OrderModel order,String status,OutcomeReason reason,String pending){
        CharSequence label=button.getText();
        dialog.setWorking(button,pending);
        performTransition(order,status,false,reason.id,reason.label,"",(ok,error,updated)->{
            dialog.finishWorking(button,label);
            if(!ok){dialog.showError(uiMessage(error));return;}
            dialog.dismiss();
            if(incomingOrderId.equals(order.id))closeIncomingAlert();
            feedbackSuccess("cancelled".equals(status)?lang.t("Order rejected","تم رفض الطلب"):
                lang.t("Failed delivery recorded","تم تسجيل تعذر التوصيل"));
        });
    }

    private void printOrder(OrderModel input,TextView button){
        if(input==null)return;
        if(!printJobsInFlight.add(input.id)){feedback(lang.t("Print request is already sending","طلب الطباعة قيد الإرسال"));return;}
        Runnable restore=showActionWorking(button,lang.t("Requesting print…","جارٍ طلب الطباعة…"));
        repo.requestManualPrint(input.id,(ok,error)->{
            printJobsInFlight.remove(input.id);
            restore.run();
            if(!ok)feedbackError(uiMessage(error));else feedbackSuccess(lang.t("Receipt queued; completion will be recorded by the printer","تمت إضافة الإيصال للطباعة؛ سيتم تسجيل النتيجة بعد اكتمال الطباعة"));
        });
    }

    private TextView settingsActionButton(String configPath,String label){
        String style=Ui.str(configPath,"primary").trim().toLowerCase(java.util.Locale.ROOT);
        switch(style){
            case "secondary": return Ui.secondaryButton(this,label);
            case "outline": return Ui.outlineButton(this,label);
            case "danger": return Ui.dangerButton(this,label);
            case "warning": return Ui.warningButton(this,label);
            case "success": return Ui.successButton(this,label);
            default: return Ui.primaryButton(this,label);
        }
    }

    private void showSettingsPage(){
        toolbarTitle.setText(ct("nav.settings","Settings","الإعدادات"));
        ScrollView sc=new ScrollView(this);sc.setFillViewport(true);sc.setBackgroundColor(Ui.screenBg("settings"));content.addView(sc,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setPadding(Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP),Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_BOTTOM_DP));page.setLayoutDirection(lang.direction());sc.addView(page,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        final int cardPad=Ui.numi("components.settings.cardPaddingDp",18,8,32);
        final int gap=Ui.numi("components.settings.sectionGapDp",12,6,28);
        final float sectionTitleSp=Ui.numf("components.settings.sectionTitleSizeSp",17f,12f,26f);
        final float helpSp=Ui.numf("components.settings.helpSizeSp",13f,10f,20f);
        final int cardBg=Ui.colorPath("components.settings.cardBg",Ui.SURFACE);
        final int cardElevation=Ui.numi("components.settings.cardElevationDp",1,0,16);

        if(Ui.bool("visibility.settingsLanguage",true)){
            LinearLayout languageCard=new LinearLayout(this);languageCard.setOrientation(LinearLayout.VERTICAL);languageCard.setPadding(Ui.dp(this,cardPad),Ui.dp(this,cardPad),Ui.dp(this,cardPad),Ui.dp(this,cardPad));languageCard.setBackground(Ui.roundRect(cardBg,Ui.CARD_RADIUS,this));languageCard.setElevation(Ui.dp(this,cardElevation));page.addView(languageCard,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
            TextView title=Ui.text(this,ct("settings.languageTitle","Language","اللغة"),sectionTitleSp,Ui.TEXT,true);languageCard.addView(title);
            TextView help=Ui.text(this,ct("settings.languageHelp","Choose the language used by this device.","اختر لغة واجهة هذا الجهاز."),helpSp,Ui.MUTED,false);LinearLayout.LayoutParams hp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);hp.topMargin=Ui.dp(this,5);languageCard.addView(help,hp);
            LinearLayout langs=managementTabs();LinearLayout.LayoutParams lgp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.numi("components.settings.languageButtonHeightDp",48,40,72)));lgp.topMargin=Ui.dp(this,12);languageCard.addView(langs,lgp);
            TextView en=tab("English",!lang.isArabic());TextView ar=tab("العربية",lang.isArabic());en.setOnClickListener(v->changeSettingsLanguage("en"));ar.setOnClickListener(v->changeSettingsLanguage("ar"));langs.addView(en,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1));LinearLayout.LayoutParams arp=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);arp.setMarginStart(Ui.dp(this,Ui.TAB_GAP_DP));langs.addView(ar,arp);
        }

        if(Ui.bool("visibility.settingsPrinter",true)){
            LinearLayout printerCard=new LinearLayout(this);printerCard.setOrientation(LinearLayout.VERTICAL);printerCard.setPadding(Ui.dp(this,cardPad),Ui.dp(this,cardPad),Ui.dp(this,cardPad),Ui.dp(this,cardPad));printerCard.setBackground(Ui.roundRect(cardBg,Ui.CARD_RADIUS,this));printerCard.setElevation(Ui.dp(this,cardElevation));LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);cp.topMargin=Ui.dp(this,gap);page.addView(printerCard,cp);
            TextView title=Ui.text(this,ct("settings.printerTitle","Printer","الطابعة"),sectionTitleSp,Ui.TEXT,true);printerCard.addView(title);
            printerStatusText=Ui.text(this,printerStatusLabel(),Ui.PRINTER_STATUS_SP,printerStatusColor(),true);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);sp.topMargin=Ui.dp(this,8);printerCard.addView(printerStatusText,sp);
            TextView help=Ui.text(this,lang.t("This app uses the device's built-in SUNMI printer only.","يستخدم التطبيق الطابعة المدمجة في جهاز SUNMI فقط."),Ui.PRINTER_HELP_SP,Ui.MUTED,false);LinearLayout.LayoutParams php=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);php.topMargin=Ui.dp(this,8);printerCard.addView(help,php);
            TextView test=settingsActionButton("components.settings.printerTestButtonStyle",ct("settings.testPrinter","TEST PRINTER","اختبار الطابعة"));LinearLayout.LayoutParams tp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.PRINTER_TEST_BUTTON_HEIGHT_DP));tp.topMargin=Ui.dp(this,14);printerCard.addView(test,tp);
            printerTestResult=Ui.text(this,lastPrinterTestMessage,14,lastPrinterTestMessage.isEmpty()?Ui.MUTED:lastPrinterTestOk?Ui.GREEN:Ui.RED_DARK,true);printerTestResult.setGravity(Gravity.CENTER);LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rp.topMargin=Ui.dp(this,lastPrinterTestMessage.isEmpty()?2:8);printerCard.addView(printerTestResult,rp);
            test.setOnClickListener(v->runPrinterTest());
            addPrintReviewButton(printerCard);
        }else{
            addPrintReviewButton(page);
        }

        if(Ui.bool("visibility.settingsSound",true)){
            LinearLayout soundCard=new LinearLayout(this);soundCard.setOrientation(LinearLayout.VERTICAL);soundCard.setPadding(Ui.dp(this,cardPad),Ui.dp(this,cardPad),Ui.dp(this,cardPad),Ui.dp(this,cardPad));soundCard.setBackground(Ui.roundRect(cardBg,Ui.CARD_RADIUS,this));soundCard.setElevation(Ui.dp(this,cardElevation));LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);cp.topMargin=Ui.dp(this,gap);page.addView(soundCard,cp);
            TextView title=Ui.text(this,ct("settings.soundTitle","Device sound","صوت الجهاز"),sectionTitleSp,Ui.TEXT,true);soundCard.addView(title);
            TextView soundStatus=Ui.text(this,soundStatusLabel(),14,alarm!=null&&alarm.isAlarmAudible()?Ui.GREEN_DARK:Ui.RED_DARK,true);LinearLayout.LayoutParams ssp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ssp.topMargin=Ui.dp(this,7);soundCard.addView(soundStatus,ssp);
            TextView help=Ui.text(this,lang.t("The test repeats exactly like a new order. Stop it after confirming the volume.","يتكرر الاختبار مثل الطلب الجديد تماماً. أوقفه بعد التأكد من مستوى الصوت."),helpSp,Ui.MUTED,false);LinearLayout.LayoutParams hp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);hp.topMargin=Ui.dp(this,5);soundCard.addView(help,hp);
            soundTestButton=settingsActionButton("components.settings.soundTestButtonStyle",lang.t("START CONTINUOUS TEST","بدء اختبار مستمر"));LinearLayout.LayoutParams tp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.numi("components.settings.soundTestButtonHeightDp",50,40,72)));tp.topMargin=Ui.dp(this,12);soundCard.addView(soundTestButton,tp);
            soundTestResult=Ui.text(this,lastSoundTestMessage,14,lastSoundTestMessage.isEmpty()?Ui.MUTED:lastSoundTestOk?Ui.GREEN:Ui.RED_DARK,true);soundTestResult.setGravity(Gravity.CENTER);LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rp.topMargin=Ui.dp(this,lastSoundTestMessage.isEmpty()?2:8);soundCard.addView(soundTestResult,rp);
            soundTestButton.setOnClickListener(v->toggleSoundTest());
        }

        LinearLayout diagnosticsCard=new LinearLayout(this);diagnosticsCard.setOrientation(LinearLayout.VERTICAL);diagnosticsCard.setPadding(Ui.dp(this,cardPad),Ui.dp(this,cardPad),Ui.dp(this,cardPad),Ui.dp(this,cardPad));diagnosticsCard.setBackground(Ui.roundRect(cardBg,Ui.CARD_RADIUS,this));diagnosticsCard.setElevation(Ui.dp(this,cardElevation));LinearLayout.LayoutParams dcp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);dcp.topMargin=Ui.dp(this,gap);page.addView(diagnosticsCard,dcp);
        TextView diagnosticsTitle=Ui.text(this,lang.t("Device health","حالة الجهاز"),sectionTitleSp,Ui.TEXT,true);diagnosticsCard.addView(diagnosticsTitle);
        diagnosticsText=Ui.text(this,"",13,Ui.MUTED,false);diagnosticsText.setLineSpacing(0f,1.18f);LinearLayout.LayoutParams dtp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);dtp.topMargin=Ui.dp(this,8);diagnosticsCard.addView(diagnosticsText,dtp);
        refreshPrinterStatus();
        TextView batteryButton=settingsActionButton("components.settings.batteryButtonStyle",lang.t("OPEN BATTERY SETTINGS","فتح إعدادات البطارية"));LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.numi("components.settings.batteryButtonHeightDp",48,40,72)));bp.topMargin=Ui.dp(this,12);diagnosticsCard.addView(batteryButton,bp);batteryButton.setOnClickListener(v->openBatterySettings());
    }

    private void updateDiagnosticsText(){
        if(diagnosticsText==null)return;
        String connection=repo.syncConnected()?lang.t("Live","مباشر"):lang.t("Retrying automatically","إعادة المحاولة تلقائياً");
        String lastSync=ageLabel(repo.lastSuccessfulSyncMs());
        String heartbeat=ageLabel(repo.lastHeartbeatSuccessMs());
        String error=repo.lastSyncError();
        StringBuilder text=new StringBuilder();
        text.append(lang.t("Order connection: ","اتصال الطلبات: ")).append(connection).append('\n');
        text.append(lang.t("Last successful sync: ","آخر مزامنة ناجحة: ")).append(lastSync).append('\n');
        text.append(lang.t("Device heartbeat: ","اتصال الجهاز: ")).append(heartbeat).append('\n');
        text.append(lang.t("Printer: ","الطابعة: ")).append(printerStatusLabel()).append('\n');
        text.append(lang.t("Order alarm: ","صوت تنبيه الطلبات: ")).append(soundStatusLabel()).append('\n');
        text.append(lang.t("Battery optimization: ","تحسين البطارية: ")).append(batteryOptimizationLabel()).append('\n');
        text.append(lang.t("SUNMI Auto-start: Allow City Center in the device startup manager","التشغيل التلقائي في SUNMI: اسمح لتطبيق City Center في مدير بدء التشغيل")).append('\n');
        text.append(lang.t("App version: ","إصدار التطبيق: ")).append(BuildConfig.VERSION_NAME);
        if(!repo.syncConnected()&&error!=null&&!error.trim().isEmpty())text.append('\n').append(lang.t("Last issue: ","آخر مشكلة: ")).append(uiMessage(error));
        diagnosticsText.setText(text.toString());
        diagnosticsText.setTextColor(repo.syncConnected()?Ui.GREEN_DARK:Ui.WARNING_TEXT);
    }

    private String batteryOptimizationLabel(){if(Build.VERSION.SDK_INT<23)return lang.t("Not required","غير مطلوب");PowerManager pm=(PowerManager)getSystemService(POWER_SERVICE);boolean exempt=pm!=null&&pm.isIgnoringBatteryOptimizations(getPackageName());return exempt?lang.t("Unrestricted","غير مقيّد"):lang.t("Check that City Center is unrestricted","تأكد من ضبط City Center على غير مقيّد");}
    private void openBatterySettings(){try{Intent appSettings=new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName()));startActivity(appSettings);}catch(Exception e){try{startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));}catch(Exception ignored){feedbackError(lang.t("Battery settings are unavailable on this device.","إعدادات البطارية غير متاحة على هذا الجهاز."));}}}

    private String ageLabel(long timestamp){
        if(timestamp<=0L)return lang.t("Not confirmed yet","لم يتم التأكيد بعد");
        long seconds=Math.max(0L,(System.currentTimeMillis()-timestamp)/1000L);
        if(seconds<10L)return lang.t("Just now","الآن");
        if(seconds<60L)return lang.t(seconds+" seconds ago","منذ "+seconds+" ثانية");
        long minutes=seconds/60L;
        if(minutes<60L)return lang.t(minutes+" min ago","منذ "+minutes+" دقيقة");
        long hours=minutes/60L;return lang.t(hours+" hr ago","منذ "+hours+" ساعة");
    }

    private void changeSettingsLanguage(String code){
        if(code.equals(lang.code()))return;
        lang.set(code);
        buildShell();screen=Screen.SETTINGS;renderScreen();
        animateScreenEntry();
    }

    private void runPrinterTest(){
        if(printerStatusText!=null)printerStatusText.setText(lang.t("Printing test…","جارٍ طباعة الاختبار…"));
        printerWorker.execute(()->{
            boolean success=false;
            try(ReceiptRenderer.ReceiptDocument document=receiptRenderer.renderTestDocument(branch())){
                printer.printDocument(document);
                success=true;
            }catch(Exception e){Log.w("CityCenterNative","Printer test failed",e);}
            boolean printed=success;
            main.post(()->{
                lastPrinterTestOk=printed;
                lastPrinterTestMessage=printed?lang.t("Test printed successfully","تمت طباعة الاختبار بنجاح"):lang.t("Printer test failed","فشل اختبار الطابعة");
                if(printerTestResult!=null){
                    printerTestResult.setText(lastPrinterTestMessage);
                    printerTestResult.setTextColor(printed?Ui.GREEN:Ui.RED_DARK);
                }
                if(printerStatusText!=null||diagnosticsText!=null)refreshPrinterStatus();
            });
        });
    }

    private int printerStatusColor(){
        return printerStatus.isEmpty()?Ui.MUTED:"Ready".equals(printerStatus)?Ui.GREEN_DARK:Ui.RED_DARK;
    }

    private void refreshPrinterStatus(){
        if(printerStatusLoading)return;
        printerStatusLoading=true;
        lastPrinterStatusCheckMs=android.os.SystemClock.elapsedRealtime();
        printerWorker.execute(()->{
            String raw;
            try{raw=printer.statusMessage();}
            catch(RuntimeException e){raw="Printer service error";Log.w("CityCenterNative","Printer status failed",e);}
            String status=raw;
            main.post(()->{
                printerStatusLoading=false;
                printerStatus=status;
                if(printerStatusText!=null){
                    printerStatusText.setText(printerStatusLabel());
                    printerStatusText.setTextColor(printerStatusColor());
                }
                if(diagnosticsText!=null)updateDiagnosticsText();
            });
        });
    }

    private String soundStatusLabel(){if(alarm==null)return lang.t("Unavailable","غير متوفر");int current=alarm.alarmVolume(),max=alarm.maxAlarmVolume();if(current<0||max<=0)return lang.t("Volume status unavailable","تعذر قراءة مستوى الصوت");if(current==0)return lang.t("MUTED — raise alarm volume","مكتوم — ارفع مستوى صوت التنبيه");int percent=Math.round(current*100f/max);if(percent<35)return lang.isArabic()?"منخفض: "+percent+"% — ارفع الصوت":"Low: "+percent+"% — raise volume";return lang.isArabic()?"جاهز — مستوى الصوت "+percent+"%":"Ready — volume "+percent+"%";}

    private void toggleSoundTest(){if(alarm==null)return;boolean requested=!alarm.isTestActive();boolean ok=alarm.setTestActive(requested);boolean playing=ok&&requested;lastSoundTestOk=ok&&(!requested||alarm.isAlarmAudible());lastSoundTestMessage=!ok?lang.t("Sound is unavailable on this device","الصوت غير متوفر على هذا الجهاز"):playing?(lastSoundTestOk?lang.t("Continuous alarm is playing","يعمل تنبيه الطلب المستمر"):soundStatusLabel()):lang.t("Sound test stopped","تم إيقاف اختبار الصوت");if(soundTestButton!=null){soundTestButton.setText(playing?lang.t("STOP SOUND TEST","إيقاف اختبار الصوت"):lang.t("START CONTINUOUS TEST","بدء اختبار مستمر"));soundTestButton.setBackground(playing?Ui.roundRect(Ui.RED_DARK,Ui.BUTTON_RADIUS,this):Ui.roundRect(Ui.DARK,Ui.BUTTON_RADIUS,this));}if(soundTestResult!=null){soundTestResult.setText(lastSoundTestMessage);soundTestResult.setTextColor(lastSoundTestOk?Ui.GREEN:playing?Ui.RED_DARK:Ui.MUTED);}}

    private void showPrinterSettingsPage(){
        toolbarTitle.setText(ct("nav.printer","Printer Settings","إعدادات الطابعة"));
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setPadding(Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP),Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_BOTTOM_DP));page.setLayoutDirection(lang.direction());page.setBackgroundColor(Ui.screenBg("printer"));content.addView(page,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(Ui.dp(this,18),Ui.dp(this,18),Ui.dp(this,18),Ui.dp(this,18));card.setBackground(Ui.roundRect(Ui.colorPath("components.printer.cardBg",Ui.SURFACE),Ui.CARD_RADIUS,this));card.setElevation(Ui.dp(this,Ui.numi("components.printer.cardElevationDp",1,0,16)));page.addView(card,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        TextView title=Ui.text(this,ct("printer.title","Built-in printer","الطابعة المدمجة"),Ui.PRINTER_TITLE_SP,Ui.TEXT,true);card.addView(title);
        printerStatusText=Ui.text(this,printerStatusLabel(),Ui.PRINTER_STATUS_SP,printerStatusColor(),true);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);sp.topMargin=Ui.dp(this,10);card.addView(printerStatusText,sp);
        TextView help=Ui.text(this,ct("printer.help","This app uses the device's built-in Sunmi printer only.","يستخدم التطبيق الطابعة المدمجة في جهاز Sunmi فقط."),Ui.PRINTER_HELP_SP,Ui.MUTED,false);LinearLayout.LayoutParams hp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);hp.topMargin=Ui.dp(this,10);card.addView(help,hp);
        TextView test=Ui.primaryButton(this,lang.t("TEST PRINTER","اختبار الطابعة"));LinearLayout.LayoutParams tp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.PRINTER_TEST_BUTTON_HEIGHT_DP));tp.topMargin=Ui.dp(this,18);page.addView(test,tp);
        printerTestResult=Ui.text(this,"",14,Ui.MUTED,true);printerTestResult.setGravity(Gravity.CENTER);LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rp.topMargin=Ui.dp(this,12);page.addView(printerTestResult,rp);
        test.setOnClickListener(v->runPrinterTest());
        addPrintReviewButton(page);
        refreshPrinterStatus();
    }

    private String printerStatusLabel(){String s=printerStatus;if(s.isEmpty())return lang.t("Checking printer…","جارٍ فحص الطابعة…");if(!lang.isArabic())return s;if("Ready".equals(s))return "جاهزة";if(s.contains("initializing"))return "جارٍ تهيئة الطابعة";if(s.contains("out of paper"))return "نفد ورق الطابعة";if(s.contains("overheating"))return "حرارة الطابعة مرتفعة";if(s.contains("cover is open"))return "غطاء الطابعة مفتوح";if(s.contains("not available")||s.contains("does not exist"))return "الطابعة المدمجة غير متوفرة";if(s.contains("hardware"))return "خلل في الطابعة";if(s.contains("service error"))return "خطأ في خدمة الطابعة";return "حالة الطابعة غير معروفة";}

    private boolean activityStarted, printReviewLoading, printReviewDeferred;
    private BranchDialog printReviewDialog;

    private void addPrintReviewButton(LinearLayout parent){
        TextView review=Ui.secondaryButton(this,lang.t("Review unconfirmed receipts","مراجعة الإيصالات غير المؤكدة"));
        LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,56));
        params.topMargin=Ui.dp(this,8);
        parent.addView(review,params);
        review.setOnClickListener(v->showPrintReview(true));
    }

    private void dismissPrintReview(){
        printReviewLoading=false;
        printReviewDeferred=false;
        if(printReviewDialog!=null)printReviewDialog.dismiss();
        printReviewDialog=null;
    }

    private boolean canShowPrintReview(){
        return activityStarted&&!isFinishing()&&!isDestroyed()&&repo.hasSession();
    }

    private void showPrintReview(boolean showEmptyResult){
        if(!canShowPrintReview()||printReviewLoading||printReviewDialog!=null||incomingAlert!=null||operatorBusy())return;
        if(showEmptyResult)printReviewDeferred=false;
        printReviewLoading=true;
        repo.reviewPrintJobs("",0,"",(ok,error,jobs)->{
            printReviewLoading=false;
            if(!canShowPrintReview())return;
            if(!ok){feedbackError(uiMessage(error));return;}
            JSONObject job=jobs.optJSONObject(0);
            if(job==null){
                if(showEmptyResult)feedbackSuccess(lang.t("No receipts need review","لا توجد إيصالات تحتاج مراجعة"));
                return;
            }
            showPrintReviewPrompt(job);
        });
    }

    private void showPrintReviewPrompt(JSONObject job){
        BranchDialog dialog=new BranchDialog(this,lang,lang.t("Check receipt ","تحقق من إيصال ")+"\u2066#"+job.optString("orderId")+"\u2069",Ui.ORANGE_DARK);
        dialog.addMessage(lang.t("Check the paper for a complete receipt. If you print another copy, you might get a duplicate.",
            "افحص الورق وتأكد من وجود الإيصال كاملاً. قد يؤدي طلب نسخة أخرى إلى طباعة إيصال مكرر."));
        TextView printed=dialog.addAction(lang.t("Complete receipt is present","الإيصال الكامل موجود"),Ui.GREEN_DARK,Color.WHITE);
        printed.setOnClickListener(v->resolvePrintReview(dialog,printed,job,"printed"));
        TextView retry=dialog.addAction(lang.t("Print another copy","طباعة نسخة أخرى"),Ui.ORANGE_SOFT,Ui.WARNING_TEXT);
        retry.setOnClickListener(v->resolvePrintReview(dialog,retry,job,"retry"));
        dialog.addAction(lang.t("Later","لاحقاً"),Ui.SURFACE_ALT,Ui.TEXT).setOnClickListener(v->{printReviewDeferred=true;dialog.dismiss();});
        dialog.setOnCancelListener(d->printReviewDeferred=true);
        printReviewDialog=dialog;
        showOperatorDialog(dialog,()->{if(printReviewDialog==dialog)printReviewDialog=null;});
    }

    private void resolvePrintReview(BranchDialog dialog,TextView button,JSONObject job,String decision){
        CharSequence label=button.getText();
        dialog.setWorking(button,lang.t("Saving review…","جارٍ حفظ المراجعة…"));
        repo.reviewPrintJobs(job.optString("jobId"),job.optInt("attempts"),decision,(ok,error,ignored)->{
            dialog.finishWorking(button,label);
            if(!ok){if(dialog.isShowing())dialog.showError(uiMessage(error));return;}
            dialog.dismiss();
            OrderReceiverService.refreshIfRunning();
            if(canShowPrintReview())feedbackSuccess(lang.t("Review recorded","تم حفظ المراجعة"));
        });
    }
    private BranchDialog confirmation(String title,String message,String accept,String cancel,int accent,int buttonColor,Runnable action){
        BranchDialog dialog=new BranchDialog(this,lang,title,accent);
        dialog.addMessage(message);
        dialog.addAction(accept,buttonColor,Color.WHITE).setOnClickListener(v->{dialog.dismiss();action.run();});
        dialog.addAction(cancel,Ui.SURFACE_ALT,Ui.TEXT).setOnClickListener(v->dialog.dismiss());
        return dialog;
    }

    private void confirmLogout(){
        showOperatorDialog(confirmation(lang.t("Sign out?","تسجيل الخروج؟"),
            lang.t("Order receiving stops on this device until someone signs in again.","سيتوقف استقبال الطلبات على هذا الجهاز حتى تسجيل الدخول مرة أخرى."),
            lang.t("Sign out","خروج"),lang.t("Keep receiving","استمرار الاستقبال"),Ui.RED_DARK,Ui.RED_DARK,()->{
                alarm.setActive(false);
                alarm.setAttentionActive(false);
                if(orderNoticeDialog!=null){orderNoticeDialog.setOnDismissListener(null);orderNoticeDialog.dismiss();orderNoticeDialog=null;}
                app.stopOrderReceiver();
                repo.logout((ok,error)->showLogin(null));
            }),null);
    }

    @Override public void onBackPressed(){
        if(orderNoticeDialog!=null&&orderNoticeDialog.isShowing()){feedback(lang.t("Review the urgent order notice first.","راجع إشعار الطلب العاجل أولاً."));return;}
        if(drawerOpen){closeDrawer();return;}
        if(repo.hasSession()&&screen!=Screen.HOME){showScreen(Screen.HOME);return;}
        if(terminalExitDialog!=null&&terminalExitDialog.isShowing())return;
        String message=repo.hasSession()?lang.t("This is the branch order-receiving screen. You can minimize it, and receiving will continue in the background.","هذه شاشة استقبال طلبات الفرع. يمكنك تصغيرها وسيستمر الاستقبال في الخلفية."):lang.t("Keep the branch app available for the next sign-in.","أبقِ تطبيق الفرع متاحاً لتسجيل الدخول التالي.");
        BranchDialog dialog=new BranchDialog(this,lang,lang.t("Keep order receiving open","إبقاء استقبال الطلبات مفتوحاً"),Ui.GREEN_DARK);
        dialog.addMessage(message);
        dialog.addAction(lang.t("Keep open","إبقاء مفتوحاً"),Ui.DARK,Color.WHITE).setOnClickListener(v->dialog.dismiss());
        dialog.addAction(lang.t("Minimize","تصغير"),Ui.SURFACE_ALT,Ui.TEXT).setOnClickListener(v->{dialog.dismiss();moveTaskToBack(true);});
        terminalExitDialog=dialog;
        showOperatorDialog(dialog,()->{if(terminalExitDialog==dialog)terminalExitDialog=null;});
    }

    private OrderModel currentOrder(String id){for(OrderModel o:repo.state().ordersForBranch(branch()))if(o.id.equals(id))return o;return null;}
    private void renderRelevant(Set<String> keys){
        if(content==null)return;
        boolean all=keys==null||keys.isEmpty();
        boolean orders=all||keys.contains("cc6_orders");
        boolean branchLoad=all||keys.contains("cc6_branch_load");
        boolean availability=all||keys.contains("cc6_avail")||keys.contains("cc74_menu")||keys.contains("cc76_categories");
        boolean modifiers=all||keys.contains("cc6_modifier_avail")||keys.contains("cc74_item_mods");
        boolean areas=all||branchLoad||keys.contains("cc6_area_routes")||keys.contains("cc6_area_overrides");
        if(screen!=Screen.HOME&&(orders||branchLoad||availability||areas))homeDirty=true;
        try{
            if(screen==Screen.HOME){
                if(orders)renderHomeOrders();
                if(orders||branchLoad||availability||areas)renderHomeBranchStatus();
            }else if(screen==Screen.BRANCH_STATUS){
                if(orders||branchLoad)renderBranchStatusPage();
            }else if(screen==Screen.AVAILABILITY){
                if(availability)renderAvailabilityItems();
            }else if(screen==Screen.MODIFIER_AVAILABILITY){
                if(modifiers)renderModifierAvailability();
            }else if(screen==Screen.AREAS){
                if(areas)renderAreaItems();
            }else if(screen==Screen.HISTORY){
                if(orders){
                    historyRefreshAfterAlert=true;
                    main.removeCallbacks(liveHistoryRefreshRunnable);
                    main.postDelayed(liveHistoryRefreshRunnable,180L);
                }
            }
        }catch(Throwable e){Log.e("CityCenterNative","Live render failed on "+screen,e);}
    }

    private final Runnable managementSearchRunnable=()->{
        if(screen==Screen.AVAILABILITY)renderAvailabilityItems();
        else if(screen==Screen.MODIFIER_AVAILABILITY)renderModifierAvailability();
        else if(screen==Screen.AREAS)renderAreaItems();
    };

    private final Runnable historyRefreshRunnable=()->{if(screen==Screen.HISTORY)renderHistoryItems();};
    private final Runnable liveHistoryRefreshRunnable=()->{
        if(screen==Screen.HISTORY&&historyRefreshAfterAlert&&incomingAlert==null&&!operatorBusy()){
            historyRefreshAfterAlert=false;
            renderHistoryItems(true);
        }
    };

    private void scheduleAlarmAfterVisibleFrame(){if(alarm!=null){alarm.setActive(false);alarm.setAttentionActive(false);}OrderReceiverService.refreshIfRunning();}

    private void showOperatorDialog(Dialog dialog,Runnable dismissed){
        operatorDialogs.add(dialog);
        dialog.setOnDismissListener(d->{
            operatorDialogs.remove(dialog);
            if(dismissed!=null)dismissed.run();
            main.post(this::refreshOrderAlerts);
        });
        dialog.show();
        updateIncomingAlerts();
    }

    private boolean operatorBusy(){
        if(!operatorDialogs.isEmpty()||orderNoticeDialog!=null||printReviewLoading||
            drawerOpen)return true;
        android.view.WindowInsets insets=root==null?null:root.getRootWindowInsets();
        return getCurrentFocus() instanceof EditText&&insets!=null&&insets.getSystemWindowInsetBottom()>Ui.dp(this,100);
    }

    private void refreshOrderAlerts(){
        if(!activityStarted||!repo.hasSession())return;
        checkActionAlerts();
        if(incomingAlert==null&&!operatorBusy()&&repo.needsPrintReview()&&!printReviewDeferred)showPrintReview(false);
        updateIncomingAlerts();
        if(incomingAlert==null&&!operatorBusy()&&historyRefreshAfterAlert){
            main.removeCallbacks(liveHistoryRefreshRunnable);
            main.postDelayed(liveHistoryRefreshRunnable,180L);
        }
    }

    private void closeIncomingAlert(){
        IncomingOrderAlert old=incomingAlert;
        incomingAlert=null;
        incomingDisplayedOrder=null;
        incomingOrderId="";
        if(old!=null){
            old.setOnDismissListener(null);
            old.dismiss();
        }
    }

    private void updateIncomingAlerts(){
        if(!activityStarted||!serverSyncConfirmed||!repo.hasSession()||root==null||incomingBanner==null)return;
        boolean outsideHome=screen!=Screen.HOME;
        Map<String,OrderModel> waiting=new java.util.LinkedHashMap<>();
        long now=System.currentTimeMillis();
        for(OrderModel order:repo.state().activeOrders(branch(),false,now)){
            if("waiting".equals(order.status)&&order.dueNow(now)||
                outsideHome&&order.id.equals(incomingOrderId)&&orderActionsInFlight.contains(order.id))waiting.put(order.id,order);
        }
        incomingOrders.update(new ArrayList<>(waiting.keySet()),outsideHome);
        List<String> pending=incomingOrders.pending();
        OrderModel displayed=waiting.get(incomingOrderId);
        boolean actionPending=orderActionsInFlight.contains(incomingOrderId);
        if(incomingAlert!=null&&(!outsideHome||!actionPending&&(displayed==null||displayed.hasPendingBranchEvent()))){
            closeIncomingAlert();
            main.post(this::refreshOrderAlerts);
            return;
        }
        int count=pending.size();
        boolean busy=operatorBusy();
        for(Dialog dialog:operatorDialogs)if(dialog instanceof BranchDialog)((BranchDialog)dialog).setIncomingWaiting(count>0);
        if(orderNoticeDialog!=null)orderNoticeDialog.setIncomingWaiting(count>0);
        boolean showBanner=outsideHome&&count>0&&(busy||incomingOrders.deferred())&&incomingAlert==null;
        if(showBanner){
            String label=lang.t(count==1?"New order waiting":count+" new orders waiting","طلبات جديدة بانتظار القبول: "+count);
            if(!label.contentEquals(incomingBanner.getText()))incomingBanner.setText(label);
        }
        incomingBanner.setVisibility(showBanner?View.VISIBLE:View.GONE);
        if(incomingAlert!=null){
            if(displayed!=null&&!actionPending)bindIncomingAlert(displayed,Math.max(0,count-1));
            else if(actionPending)incomingAlert.setAdditional(Math.max(0,count-1));
            return;
        }
        if(!outsideHome||busy||incomingOrders.deferred()||count==0)return;
        for(String id:pending){
            OrderModel order=waiting.get(id);
            if(order!=null&&!order.hasPendingBranchEvent()){
                showIncomingOrder(order,count-1);
                break;
            }
        }
    }

    private void bindIncomingAlert(OrderModel order,int others){
        incomingDisplayedOrder=order;
        incomingAlert.bind(order,others,DisplayFormat.baghdadTime(order.expectedDeliveryMs(System.currentTimeMillis())),money(order.finalTotal));
    }

    private void showIncomingOrder(OrderModel order,int others){
        if(!Ui.bool("visibility.orderPrimaryAction",true)&&!Ui.bool("visibility.orderRejectAction",true))return;
        IncomingOrderAlert dialog=new IncomingOrderAlert(this,lang,()->{
            dialogAcceptIncoming(order.id);
        },()->{
            OrderModel reviewed=reviewedIncomingOrder(order.id);
            if(reviewed!=null)showRejectDialog(reviewed);
        });
        incomingAlert=dialog;
        incomingOrderId=order.id;
        dialog.configureActions(Ui.bool("visibility.orderPrimaryAction",true),Ui.bool("visibility.orderRejectAction",true));
        bindIncomingAlert(order,others);
        dialog.setOnCancelListener(d->incomingOrders.setDeferred(true));
        dialog.setOnDismissListener(d->{
            if(incomingAlert==dialog){incomingAlert=null;incomingDisplayedOrder=null;incomingOrderId="";}
            main.post(this::refreshOrderAlerts);
        });
        dialog.show();
    }

    private void dialogAcceptIncoming(String id){
        IncomingOrderAlert dialog=incomingAlert;
        if(dialog==null||!incomingOrderId.equals(id)||orderActionsInFlight.contains(id))return;
        OrderModel latest=reviewedIncomingOrder(id);
        if(latest==null)return;
        dialog.setWorking(true,lang.t("Accepting order…","جارٍ قبول الطلب…"));
        performTransition(latest,"accepted",true,null,null,null,(ok,error,updated)->{
            if(incomingAlert!=dialog)return;
            if(ok)closeIncomingAlert();
            else dialog.setWorking(false,uiMessage(error));
        });
    }

    private OrderModel reviewedIncomingOrder(String id){
        OrderModel latest=currentOrder(id),reviewed=incomingDisplayedOrder;
        if(latest!=null&&reviewed!=null&&id.equals(reviewed.id)&&"waiting".equals(latest.status)&&
            !latest.hasPendingBranchEvent()&&latest.contentVersion==reviewed.contentVersion)return latest;
        refreshOrderAlerts();
        if(incomingAlert!=null&&id.equals(incomingOrderId)){
            incomingAlert.setWorking(false,lang.t("The order changed. Review the updated details.","تغيّر الطلب. راجع التفاصيل المحدّثة."));
        }
        return null;
    }

    private void checkActionAlerts(){
        if(!activityStarted||!serverSyncConfirmed||!repo.hasSession()||branch().isEmpty()||incomingAlert!=null||operatorBusy())return;
        OrderModel target=null;String type="";
        List<OrderModel> rows=repo.state().ordersForBranch(branch());
        for(OrderModel o:rows)if(o.needsCancellationAck()){target=o;type="cancel";break;}
        if(target==null)for(OrderModel o:rows)if(o.hasPendingRevision()){target=o;type="revision";break;}
        if(target==null)for(OrderModel o:rows)if(o.hasPendingNoteNotice()){target=o;type="note";break;}
        if(target==null){orderNoticeKey="";orderNoticeType="";orderNoticeOrderId="";if(alarm!=null)alarm.setAttentionActive(false);return;}
        showActionAlert(target,type);
    }

    private void showActionAlert(OrderModel order,String type){
        if(orderNoticeDialog!=null&&orderNoticeDialog.isShowing())return;
        final String key=actionNoticeKey(order,type);orderNoticeKey=key;orderNoticeType=type;orderNoticeOrderId=order.id;
        if("revision".equals(type)){showRevisionActionAlert(order,key);return;}
        boolean cancelled="cancel".equals(type);
        String title=(cancelled?lang.t("Order cancelled ","تم إلغاء الطلب "):lang.t("New order note ","ملاحظة جديدة للطلب "))+orderNoLabel(order);
        int accent=cancelled?Ui.RED_DARK:Ui.GREEN_DARK;
        BranchDialog d=new BranchDialog(this,lang,title,accent);
        d.addMessage(cancelled?lang.t("The branch must acknowledge this cancellation.","يجب على الفرع تأكيد الاطلاع على هذا الإلغاء.")
            :lang.t("Read the updated note before acknowledging.","اقرأ الملاحظة المحدّثة قبل تأكيد الاطلاع."));
        String detailText="cancel".equals(type)?(order.cancelReason+(order.cancelDetails.isEmpty()?"":"\n"+order.cancelDetails)).trim():order.branchNoteText(lang.isArabic());TextView detail=Ui.text(this,detailText.isEmpty()?lang.t("No additional details","لا توجد تفاصيل إضافية"):lang.display(detailText),16,Ui.TEXT,true);detail.setTextDirection(View.TEXT_DIRECTION_FIRST_STRONG);detail.setPadding(Ui.dp(this,14),Ui.dp(this,14),Ui.dp(this,14),Ui.dp(this,14));detail.setBackground(Ui.stroked("cancel".equals(type)?Ui.RED_SOFT:Ui.ORANGE_SOFT,"cancel".equals(type)?Ui.RED_LIGHT:Ui.ORANGE_LIGHT,Ui.CARD_RADIUS,1,this));LinearLayout.LayoutParams dp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);dp.topMargin=Ui.dp(this,12);d.body().addView(detail,dp);
        d.setCancelable(false);orderNoticeDialog=d;
        bindOrderNoticeDismiss(d);
        TextView button=d.addAction(lang.t("Acknowledge","تم الاطلاع"),accent,Color.WHITE);
        button.setOnClickListener(v->{
                OrderModel latest=currentOrder(order.id);
                if(latest==null||!noticeStillPending(latest,type)||!key.equals(actionNoticeKey(latest,type))){feedbackError(lang.t("This notice changed. Showing the latest version.","تم تحديث هذا الإشعار. سيتم عرض النسخة الأحدث."));d.dismiss();return;}
                CharSequence label=button.getText();
                d.setWorking(button,lang.t("Acknowledging…","جارٍ تأكيد الاطلاع…"));
                NativeRepository.OrderCallback cb=(ok,error,updated)->{
                    d.finishWorking(button,label);
                    if(!ok){d.showError(uiMessage(error));return;}
                    if(alarm!=null)alarm.setAttentionActive(false);
                    d.dismiss();
                    if("note".equals(type)&&updated!=null&& !"waiting".equals(updated.status)){OrderReceiverService.refreshIfRunning();feedback(lang.t("Note acknowledged — updated receipt queued","تم تأكيد الملاحظة — أُضيف الإيصال المحدث للطباعة"));}
                    else if("note".equals(type))feedbackSuccess(lang.t("Note acknowledged. It will print when the order is accepted.","تم تأكيد الاطلاع. ستُطبع الملاحظة عند قبول الطلب."));
                    else feedbackSuccess(lang.t("Cancellation acknowledged","تم تأكيد الاطلاع على الإلغاء"));
                };
                if("cancel".equals(type))repo.acknowledgeCancellation(latest,cb);else repo.acknowledgeNote(latest,cb);
        });
        d.show();
    }

    private void showRevisionActionAlert(OrderModel order,String key){
        BranchDialog d=new BranchDialog(this,lang,lang.t("Order modification ","تعديل على الطلب ")+orderNoLabel(order),Ui.ORANGE_DARK);
        LinearLayout body=d.body();
        TextView intro=Ui.text(this,lang.t("Review exactly what changed before approving.","راجع التغييرات بالتفصيل قبل اعتماد التعديل."),13,Ui.WARNING_TEXT,true);intro.setPadding(Ui.dp(this,11),Ui.dp(this,9),Ui.dp(this,11),Ui.dp(this,9));intro.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE_LIGHT,10,1,this));LinearLayout.LayoutParams ip=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ip.topMargin=Ui.dp(this,10);body.addView(intro,ip);
        String by=order.revision==null?"":order.revision.optString("by","").trim(),at=order.revision==null?"":order.revision.optString("at","").trim();String meta=(by.isEmpty()?"":by)+(by.isEmpty()||at.isEmpty()?"":" · ")+(at.isEmpty()?"":at);
        if(!meta.isEmpty()){TextView m=Ui.text(this,lang.display(meta),11,Ui.MUTED,false);LinearLayout.LayoutParams mp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);mp.topMargin=Ui.dp(this,7);body.addView(m,mp);}

        List<RevisionDiff.Change> changes=RevisionDiff.between(order);String section="";
        for(RevisionDiff.Change change:changes){
            if(!section.equals(change.section)){section=change.section;TextView heading=Ui.text(this,"items".equals(section)?lang.t("ITEM CHANGES","تغييرات المواد"):lang.t("ORDER CHANGES","تغييرات الطلب"),12,Ui.MUTED,true);LinearLayout.LayoutParams hp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);hp.topMargin=Ui.dp(this,16);hp.bottomMargin=Ui.dp(this,6);body.addView(heading,hp);}
            addRevisionChangeRow(body,change);
        }

        d.setCancelable(false);orderNoticeDialog=d;bindOrderNoticeDismiss(d);
        TextView approve=d.addAction(lang.t("Approve changes","اعتماد التعديل"),Ui.DARK,Color.WHITE);
        approve.setOnClickListener(v->{
                OrderModel latest=currentOrder(order.id);String latestKey=latest==null?"":actionNoticeKey(latest,"revision");
                if(latest==null||!latest.hasPendingRevision()||!key.equals(latestKey)){feedbackError(lang.t("This revision changed. Review the latest changes before approving.","تم تحديث التعديل. راجع التغييرات الجديدة قبل الاعتماد."));d.dismiss();return;}
                CharSequence label=approve.getText();
                d.setWorking(approve,lang.t("Approving changes…","جارٍ اعتماد التعديل…"));
                repo.acknowledgeRevision(latest,(ok,error,updated)->{
                    d.finishWorking(approve,label);
                    if(!ok){d.showError(uiMessage(error));reconcileOpenOrderNotice();return;}
                    if(alarm!=null)alarm.setAttentionActive(false);d.dismiss();
                    if(updated!=null&&!"waiting".equals(updated.status)){OrderReceiverService.refreshIfRunning();feedback(lang.t("Modification approved — updated receipt queued","تم اعتماد التعديل — أُضيف الإيصال المحدث للطباعة"));}
                    else feedbackSuccess(lang.t("Changes approved. The order will print when accepted.","تم اعتماد التعديل. ستتم الطباعة عند قبول الطلب."));
                });
        });
        d.addAction(lang.t("Reject modification","رفض التعديل"),Ui.RED_SOFT,Ui.RED_DARK).setOnClickListener(v->{
            OrderModel latest=currentOrder(order.id);
            if(latest==null||!latest.hasPendingRevision()||!key.equals(actionNoticeKey(latest,"revision"))){
                feedbackError(lang.t("This modification changed. Review the latest version.","تم تحديث التعديل. راجع النسخة الأحدث."));
                d.dismiss();
                return;
            }
            showModificationRejectionDialog(latest,key,d);
        });
        d.show();
    }

    private void showModificationRejectionDialog(OrderModel order,String key,BranchDialog revisionDialog){
        String[][] defaults={{"item-unavailable","Requested item is unavailable","المادة المطلوبة غير متوفرة"},{"modifier-unavailable","Requested modifier is unavailable","الإضافة المطلوبة غير متوفرة"},{"preparation-started","Preparation already started","بدأ تحضير الطلب بالفعل"},{"branch-cannot-apply","Branch cannot apply this change","لا يستطيع الفرع تنفيذ هذا التعديل"}};
        List<OutcomeReason> reasons=configuredOutcomeReasons("modificationRejectionReasons",defaults);if(reasons.isEmpty()){feedbackError(lang.t("No active modification rejection reason is configured. Ask an administrator.","لا يوجد سبب نشط لرفض التعديل. اطلب من مسؤول النظام إضافة سبب."));return;}
        showReasonDialog(lang.t("Reject modification ","رفض تعديل الطلب ")+orderNoLabel(order),
            lang.t("Choose one modification rejection reason","اختر سبب رفض التعديل"),lang.t("Reject modification","رفض التعديل"),
            lang.t("Back","رجوع"),reasons,(dialog,button,reason)->{
                OrderModel latest=currentOrder(order.id);
                if(latest==null||!latest.hasPendingRevision()||!key.equals(actionNoticeKey(latest,"revision"))){
                    feedbackError(lang.t("This modification changed. Review the latest version.","تم تحديث التعديل. راجع النسخة الأحدث."));
                    dialog.dismiss();
                    revisionDialog.dismiss();
                    return;
                }
                CharSequence label=button.getText();
                dialog.setWorking(button,lang.t("Rejecting changes…","جارٍ رفض التعديل…"));
                repo.rejectRevision(latest,reason.id,reason.label,(ok,error,updated)->{
                    dialog.finishWorking(button,label);
                    if(!ok){dialog.showError(uiMessage(error));reconcileOpenOrderNotice();return;}
                    if(alarm!=null)alarm.setAttentionActive(false);
                    dialog.dismiss();
                    revisionDialog.dismiss();
                    feedbackSuccess(lang.t("Modification rejected. The accepted order was not changed.","تم رفض التعديل ولم يتغير الطلب المقبول."));
                });
            });
    }

    private void addRevisionChangeRow(LinearLayout body,RevisionDiff.Change change){
        int bg=change.kind==RevisionDiff.Kind.ADDED?Ui.GREEN_SOFT:change.kind==RevisionDiff.Kind.REMOVED?Ui.RED_SOFT:Ui.ORANGE_SOFT;
        int border=change.kind==RevisionDiff.Kind.ADDED?Ui.GREEN_LIGHT:change.kind==RevisionDiff.Kind.REMOVED?Ui.RED_LIGHT:Ui.ORANGE_LIGHT;
        int accent=change.kind==RevisionDiff.Kind.ADDED?Ui.GREEN_DARK:change.kind==RevisionDiff.Kind.REMOVED?Ui.RED_DARK:Ui.WARNING_TEXT;
        LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setLayoutDirection(lang.direction());card.setPadding(Ui.dp(this,12),Ui.dp(this,10),Ui.dp(this,12),Ui.dp(this,10));card.setBackground(Ui.stroked(bg,border,10,1,this));LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);cp.bottomMargin=Ui.dp(this,7);body.addView(card,cp);
        String kind=change.kind==RevisionDiff.Kind.ADDED?lang.t("ADDED","مضاف"):change.kind==RevisionDiff.Kind.REMOVED?lang.t("REMOVED","محذوف"):change.kind==RevisionDiff.Kind.INFO?lang.t("INFO","معلومة"):lang.t("CHANGED","تغيير");
        String label=lang.isArabic()?change.labelAr:change.labelEn;TextView heading=Ui.text(this,kind+"  ·  "+lang.display(label),13,accent,true);card.addView(heading);
        if(!change.before.isEmpty()){TextView before=Ui.text(this,lang.t("Before: ","قبل: ")+lang.display(change.before),12,Ui.MUTED,false);LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);bp.topMargin=Ui.dp(this,6);card.addView(before,bp);}
        if(!change.after.isEmpty()){TextView after=Ui.text(this,lang.t("After: ","بعد: ")+lang.display(change.after),13,Ui.TEXT,true);LinearLayout.LayoutParams ap=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ap.topMargin=Ui.dp(this,4);card.addView(after,ap);}
    }

    private String actionNoticeKey(OrderModel order,String type){
        if(order==null)return "";if("revision".equals(type))return type+":"+order.id+":"+AppState.revisionIdentity(order.raw);
        if("note".equals(type))return type+":"+order.id+":"+order.noteNoticeId()+":"+ReceiptText.normalizeNote(order.noteNoticeText());
        return type+":"+order.id+":"+order.cancelNoticeAt+":"+ReceiptText.normalizeNote(order.cancelReason+" "+order.cancelDetails);
    }

    private boolean noticeStillPending(OrderModel order,String type){return order!=null&&("revision".equals(type)?order.hasPendingRevision():"note".equals(type)?order.hasPendingNoteNotice():order.needsCancellationAck());}

    private void bindOrderNoticeDismiss(BranchDialog dialog){
        dialog.setOnDismissListener(x->{if(orderNoticeDialog==dialog){orderNoticeDialog=null;orderNoticeKey="";orderNoticeType="";orderNoticeOrderId="";}main.post(this::refreshOrderAlerts);});
    }

    private void reconcileOpenOrderNotice(){
        BranchDialog dialog=orderNoticeDialog;if(dialog==null||!dialog.isShowing()||orderNoticeOrderId.isEmpty()||orderNoticeType.isEmpty())return;
        OrderModel latest=currentOrder(orderNoticeOrderId);String latestKey=latest==null?"":actionNoticeKey(latest,orderNoticeType);
        if(latest==null||!noticeStillPending(latest,orderNoticeType)||!orderNoticeKey.equals(latestKey)){if(alarm!=null)alarm.setAttentionActive(false);dialog.dismiss();}
    }

    @Override public void onStateChanged(Set<String> keys){
        if(keys!=null&&keys.contains("print_review")&&!repo.needsPrintReview())printReviewDeferred=false;
        renderRelevant(keys);
        if(keys==null||keys.contains("cc6_orders"))reconcileOpenOrderNotice();
        if(keys==null||keys.contains("cc6_orders")||keys.contains("print_review"))refreshOrderAlerts();
    }
    @Override public void onConnectionChanged(boolean online,String message){
        if(online)serverSyncConfirmed=true;
        boolean changed=!hasConnectionState||lastConnectionOnline!=online;
        hasConnectionState=true;lastConnectionOnline=online;
        if(connectionChip!=null){String label=online?lang.t("STAGING","تجريبي"):lang.t("OFFLINE","غير متصل")+" · "+DisplayFormat.lastSync(repo.lastSuccessfulSyncMs(),lang.isArabic());connectionChip.setText(DisplayFormat.englishDigits(label));connectionChip.setTextColor(online?Ui.GREEN:Ui.RED_DARK);connectionChip.setBackground(Ui.roundRect(online?Ui.GREEN_SOFT:Ui.RED_SOFT,999,this));}
        if(changed){if(screen==Screen.HOME)renderHomeBranchStatus();else homeDirty=true;if(screen==Screen.BRANCH_STATUS)renderBranchStatusPage();}
        if(online)refreshOrderAlerts();
    }
    @Override public void onBranchDeviceHealthChanged(boolean online){
        if(screen==Screen.HOME)renderHomeBranchStatus();else homeDirty=true;
        if(screen==Screen.BRANCH_STATUS)renderBranchStatusPage();
    }
    @Override public void onUiConfigChanged(JSONObject config,long version){
        if(!Ui.applyConfig(config))return;
        try{
            if(!repo.hasSession()){showLogin(null);return;}
            Screen keep=screen;if(keep==Screen.PRINTER&&!Ui.SHOW_PRINTER_PAGE)keep=Screen.HOME;
            buildShell();screen=keep;renderScreen();
        }catch(Throwable e){Log.e("CityCenterNative","Cloud UI refresh failed for config v"+version,e);}
    }
    @Override public void onSessionExpired(){showLogin(lang.t("Session expired. Sign in again.","انتهت الجلسة. سجل الدخول مرة أخرى."));}

    private final Runnable tickRunnable=new Runnable(){@Override public void run(){try{if(activityStarted&&screen==Screen.HOME)updateHomeTimers();else if(activityStarted&&(screen==Screen.SETTINGS||screen==Screen.PRINTER)&&android.os.SystemClock.elapsedRealtime()-lastPrinterStatusCheckMs>=5_000L)refreshPrinterStatus();if(activityStarted&&screen!=Screen.HOME)refreshOrderAlerts();}catch(Throwable e){Log.e("CityCenterNative","UI tick failed",e);}main.postDelayed(this,1000L);}};

    private String timelineStatus(String raw){String s=raw==null?"":raw.trim().toLowerCase(Locale.US);if(s.startsWith("waiting"))return lang.t("Waiting","بانتظار القبول");if(s.startsWith("accepted"))return lang.t("Accepted","تم القبول");if(s.startsWith("dispatched"))return lang.t("Dispatched","خرج للتوصيل");if(s.startsWith("delivered"))return lang.t("Delivered","تم التوصيل");if(s.startsWith("cancel"))return lang.t("Cancelled","ملغى");if(s.startsWith("failed"))return lang.t("Failed delivery","تعذر التوصيل");if(s.contains("revision approved")||s.contains("approved revision"))return lang.t("Revision approved","تم اعتماد التعديل");if(s.contains("revision")&&s.contains("pending"))return lang.t("Revision pending","تعديل بانتظار الاعتماد");if(s.contains("note acknowledged"))return lang.t("Note acknowledged","تم تأكيد الملاحظة");if(s.contains("cancellation notification acknowledged"))return lang.t("Cancellation acknowledged","تم تأكيد الإلغاء");return lang.isArabic()?"تحديث الطلب":raw;}
    private int statusColor(String s){if("waiting".equals(s))return Ui.colorPath("components.orderStatus.waitingText",Ui.RED_DARK);if("accepted".equals(s))return Ui.colorPath("components.orderStatus.acceptedText",Ui.BLUE);if("dispatched".equals(s))return Ui.colorPath("components.orderStatus.dispatchedText",Ui.GREEN);if("delivered".equals(s))return Ui.colorPath("components.orderStatus.deliveredText",Ui.GREEN);if("failed".equals(s)||"cancelled".equals(s))return Ui.colorPath("components.orderStatus.cancelledText",Ui.RED_DARK);return Ui.MUTED;}
    private int statusBg(String s){if("waiting".equals(s))return Ui.colorPath("components.orderStatus.waitingBg",Ui.RED_SOFT);if("accepted".equals(s))return Ui.colorPath("components.orderStatus.acceptedBg",Ui.BLUE_SOFT);if("dispatched".equals(s))return Ui.colorPath("components.orderStatus.dispatchedBg",Ui.GREEN_SOFT);if("delivered".equals(s))return Ui.colorPath("components.orderStatus.deliveredBg",Ui.GREEN_SOFT);if("failed".equals(s)||"cancelled".equals(s))return Ui.colorPath("components.orderStatus.cancelledBg",Ui.RED_SOFT);return Ui.SECONDARY;}
    private String uiMessage(String raw){return lang.systemMessage(raw);}
    private String money(long n){return String.format(Locale.US,"%,d %s",n,lang.isArabic()?"د.ع":"IQD");}
    private void feedback(String x){showFeedback(x,Ui.DARK,1900L);}
    private void feedbackSuccess(String x){showFeedback(x,Ui.GREEN,1650L);}
    private void feedbackError(String x){showFeedback(uiMessage(x),Ui.RED_DARK,3000L);}
    private void showFeedback(String x,int bg,long durationMs){
        if(x==null||x.trim().isEmpty())return;
        if(Looper.myLooper()!=Looper.getMainLooper()){main.post(()->showFeedback(x,bg,durationMs));return;}
        if(feedbackBanner==null||feedbackBanner.getParent()==null)return;
        if(feedbackHideRunnable!=null)main.removeCallbacks(feedbackHideRunnable);
        feedbackBanner.animate().cancel();
        feedbackBanner.setText(x.trim());
        feedbackBanner.setTextColor(Color.WHITE);
        feedbackBanner.setBackground(Ui.roundRect(bg,12,this));
        feedbackBanner.setAlpha(1f);
        feedbackBanner.setTranslationY(0f);
        feedbackBanner.setVisibility(View.VISIBLE);
        feedbackBanner.bringToFront();
        feedbackHideRunnable=()->{
            if(feedbackBanner==null)return;
            feedbackBanner.animate().cancel();
            feedbackBanner.setVisibility(View.GONE);feedbackBanner.setAlpha(1f);feedbackBanner.setTranslationY(0f);
        };
        main.postDelayed(feedbackHideRunnable,Math.max(900L,durationMs));
    }
    private void hideKeyboard(){try{View f=getCurrentFocus();if(f!=null)((InputMethodManager)getSystemService(Context.INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(f.getWindowToken(),0);}catch(Exception ignored){}}
}
