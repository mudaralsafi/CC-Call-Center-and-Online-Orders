package com.citycentercallcenter;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.DatePickerDialog;
import android.app.Dialog;
import android.app.ProgressDialog;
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
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
import android.view.Window;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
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
import java.util.EnumSet;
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
    private final Set<String> printJobsInFlight=Collections.newSetFromMap(new ConcurrentHashMap<String,Boolean>());
    private final Map<Screen,View> screenViews=new java.util.EnumMap<>(Screen.class);
    private final Map<Screen,TextView> drawerPageViews=new java.util.EnumMap<>(Screen.class);
    private final Set<Screen> dirtyScreens=EnumSet.noneOf(Screen.class);

    private FrameLayout root;
    private LinearLayout shell;
    private FrameLayout content;
    private TextView toolbarTitle;
    private TextView connectionChip,toolbarHome;
    private FrameLayout drawerLayer;
    private LinearLayout drawerPanel;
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
    private LinearLayout areaList;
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
    private LinearLayout historyList;
    private String historyKind="delivered";
    private String historyQuery="";
    private TextView historyDelivered,historyCancelled,historyFailed,historyDateButton,historyDateClear;
    private String historyDateKey="";
    private TextView printerStatusText,printerTestResult,diagnosticsText,soundTestButton,soundTestResult;
    private String lastPrinterTestMessage="",lastSoundTestMessage="";
    private boolean lastPrinterTestOk,lastSoundTestOk;
    private AlertDialog orderNoticeDialog;
    private String orderNoticeKey="";
    private String orderNoticeType="";
    private String orderNoticeOrderId="";
    private AlertDialog terminalExitDialog;

    private boolean serverSyncConfirmed;
    private boolean hasConnectionState;
    private boolean lastConnectionOnline;
    private long lastUiConfigKickMs;
    private long alarmRenderGeneration;
    private long historyRenderGeneration;
    private JSONObject historyCursor;
    private final ArrayList<JSONObject> historyPrevious=new ArrayList<>();
    private String historyFilterKey="";
    private boolean historyLoading;
    private long lastDiagnosticsRenderMs;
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
        if(orderNoticeDialog!=null){orderNoticeDialog.setOnDismissListener(null);orderNoticeDialog.dismiss();orderNoticeDialog=null;}
        if(terminalExitDialog!=null){terminalExitDialog.dismiss();terminalExitDialog=null;}
        dismissPrintReview();
        main.removeCallbacksAndMessages(null);repo.removeListener(this);alarm.release();printer.unbind(this);printerWorker.shutdownNow();super.onDestroy();
    }

    @Override protected void onStart(){super.onStart();activityStarted=true;if(repo!=null&&repo.hasSession())main.post(()->{scheduleAlarmAfterVisibleFrame();checkActionAlerts();if(repo.needsPrintReview())showPrintReview(false);});}
    @Override protected void onStop(){activityStarted=false;if(alarm!=null){alarm.setActive(false);alarm.setAttentionActive(false);}super.onStop();}

    private void requestNotificationPermissionIfNeeded(){
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFICATION_PERMISSION_REQUEST);
        }
    }

    private String branch(){SecureStore.Session s=repo.session();return s==null?"":s.branch();}
    private String userName(){SecureStore.Session s=repo.session();return s==null?"":s.name();}
    private String ct(String key,String en,String ar){return Ui.label(key,lang.isArabic(),lang.t(en,ar));}

    private void showLogin(String message){
        dismissPrintReview();
        if(feedbackHideRunnable!=null){main.removeCallbacks(feedbackHideRunnable);feedbackHideRunnable=null;}feedbackBanner=null;
        optimisticManualBusy=null;optimisticBranchDelay=null;areaBusy.clear();optimisticAreaOverrides.clear();
        serverSyncConfirmed=false;hasConnectionState=false;alarm.setActive(false);alarm.setAttentionActive(false);
        if(orderNoticeDialog!=null){orderNoticeDialog.setOnDismissListener(null);orderNoticeDialog.dismiss();orderNoticeDialog=null;}orderNoticeKey="";orderNoticeType="";orderNoticeOrderId="";
        if(!repo.hasSession())app.stopOrderReceiver();
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setGravity(Gravity.CENTER_HORIZONTAL);page.setPadding(Ui.dp(this,Ui.SCREEN_PAD_H_DP*2),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP*2),Ui.dp(this,Ui.SCREEN_PAD_H_DP*2),Ui.dp(this,Ui.SCREEN_PAD_BOTTOM_DP));page.setBackgroundColor(Ui.screenBg("login"));page.setLayoutDirection(lang.direction());
        ScrollView sc=new ScrollView(this);sc.setFillViewport(true);sc.addView(page,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));setContentView(sc);
        ImageView logo=new ImageView(this);logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);try(InputStream in=getAssets().open("city_center_logo_color.png")){logo.setImageBitmap(BitmapFactory.decodeStream(in));}catch(Exception ignored){}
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
        screenViews.clear();
        drawerPageViews.clear();
        dirtyScreens.clear();
        clearTransientScreenRefs();
        root=new FrameLayout(this);root.setBackgroundColor(Ui.BG);root.setLayoutDirection(lang.direction());setContentView(root);
        shell=new LinearLayout(this);shell.setOrientation(LinearLayout.VERTICAL);root.addView(shell,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        shell.addView(buildToolbar(),new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.TOOLBAR_HEIGHT_DP)));
        content=new FrameLayout(this);content.setBackgroundColor(Ui.BG);shell.addView(content,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1));
        buildDrawer();
        buildFeedbackOverlay();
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

    private View buildToolbar(){
        LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);bar.setPadding(Ui.dp(this,Ui.TOOLBAR_PAD_H_DP),0,Ui.dp(this,Ui.TOOLBAR_PAD_H_DP),0);bar.setBackgroundColor(Ui.colorPath("components.toolbar.bg",Ui.SURFACE));bar.setElevation(Ui.dp(this,Ui.TOOLBAR_ELEVATION_DP));
        TextView menu=Ui.text(this,"☰",Ui.numf("components.toolbar.menuTextSizeSp",28f,18f,38f),Ui.colorPath("components.toolbar.menuText",Ui.TEXT),false);menu.setGravity(Gravity.CENTER);menu.setMinWidth(Ui.dp(this,Ui.TOOLBAR_MENU_SIZE_DP));menu.setMinHeight(Ui.dp(this,Ui.TOOLBAR_MENU_SIZE_DP));menu.setBackground(Ui.ripple(this,Ui.colorPath("components.toolbar.menuBg",Ui.SURFACE),Ui.BUTTON_RADIUS));menu.setClickable(true);menu.setFocusable(true);Ui.attachPressScale(menu);bar.addView(menu,new LinearLayout.LayoutParams(Ui.dp(this,Ui.TOOLBAR_MENU_SIZE_DP),Ui.dp(this,Ui.TOOLBAR_MENU_SIZE_DP)));menu.setOnClickListener(v->openDrawer());
        toolbarTitle=Ui.text(this,ct("toolbar.title","City Center","سيتي سنتر"),Ui.TOOLBAR_TITLE_SIZE_SP,Ui.colorPath("components.toolbar.titleText",Ui.TEXT),true);toolbarTitle.setSingleLine(true);toolbarTitle.setGravity(lang.isArabic()?Gravity.RIGHT|Gravity.CENTER_VERTICAL:Gravity.LEFT|Gravity.CENTER_VERTICAL);LinearLayout.LayoutParams tlp=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);tlp.leftMargin=Ui.dp(this,8);tlp.rightMargin=Ui.dp(this,8);bar.addView(toolbarTitle,tlp);
        connectionChip=Ui.text(this,ct("toolbar.connecting","CONNECTING","جاري الاتصال"),Ui.CONNECTION_TEXT_SIZE_SP,Ui.GREEN,true);connectionChip.setGravity(Gravity.CENTER);connectionChip.setPadding(Ui.dp(this,9),Ui.dp(this,5),Ui.dp(this,9),Ui.dp(this,5));connectionChip.setBackground(Ui.roundRect(Ui.GREEN_SOFT,999,this));bar.addView(connectionChip);
        toolbarHome=Ui.text(this,"⌂",26,Ui.TEXT,true);toolbarHome.setContentDescription(lang.t("Home","الرئيسية"));toolbarHome.setGravity(Gravity.CENTER);toolbarHome.setMinWidth(Ui.dp(this,48));toolbarHome.setMinHeight(Ui.dp(this,48));toolbarHome.setBackground(Ui.ripple(this,Ui.SURFACE,999));toolbarHome.setOnClickListener(v->showScreen(Screen.HOME));LinearLayout.LayoutParams hp=new LinearLayout.LayoutParams(Ui.dp(this,48),Ui.dp(this,48));hp.setMarginStart(Ui.dp(this,6));bar.addView(toolbarHome,hp);
        return bar;
    }

    private void buildDrawer(){
        drawerLayer=new FrameLayout(this);drawerLayer.setVisibility(View.GONE);root.addView(drawerLayer,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        View scrim=new View(this);scrim.setBackgroundColor(Ui.colorPath("components.drawer.scrim",0x77000000));drawerLayer.addView(scrim,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));scrim.setOnClickListener(v->closeDrawer());
        drawerPanel=new LinearLayout(this);drawerPanel.setOrientation(LinearLayout.VERTICAL);drawerPanel.setPadding(Ui.dp(this,Ui.DRAWER_PAD_H_DP),Ui.dp(this,Ui.DRAWER_PAD_TOP_DP),Ui.dp(this,Ui.DRAWER_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_BOTTOM_DP));drawerPanel.setBackgroundColor(Ui.colorPath("components.drawer.bg",Ui.SURFACE));drawerPanel.setLayoutDirection(lang.direction());
        ScrollView drawerScroll=new ScrollView(this);drawerScroll.setFillViewport(false);drawerScroll.setBackgroundColor(Ui.colorPath("components.drawer.bg",Ui.SURFACE));drawerScroll.addView(drawerPanel,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        int width=Math.min(Ui.dp(this,Ui.DRAWER_WIDTH_DP),(int)(getResources().getDisplayMetrics().widthPixels*.86));FrameLayout.LayoutParams dp=new FrameLayout.LayoutParams(width,ViewGroup.LayoutParams.MATCH_PARENT,lang.isArabic()?Gravity.RIGHT:Gravity.LEFT);drawerLayer.addView(drawerScroll,dp);renderDrawer();
    }

    private void renderDrawer(){
        if(drawerPanel==null)return;
        drawerPanel.removeAllViews();
        drawerPageViews.clear();
        TextView close=Ui.text(this,"×",28,Ui.TEXT,true);close.setGravity(Gravity.CENTER);close.setContentDescription(lang.t("Close menu","إغلاق القائمة"));close.setBackground(Ui.ripple(this,Ui.SURFACE_ALT,999));close.setOnClickListener(v->closeDrawer());LinearLayout.LayoutParams closeP=new LinearLayout.LayoutParams(Ui.dp(this,44),Ui.dp(this,44));closeP.gravity=lang.isArabic()?Gravity.LEFT:Gravity.RIGHT;drawerPanel.addView(close,closeP);
        ImageView logo=new ImageView(this);logo.setScaleType(ImageView.ScaleType.CENTER_INSIDE);try(InputStream in=getAssets().open("city_center_logo_color.png")){logo.setImageBitmap(BitmapFactory.decodeStream(in));}catch(Exception ignored){}
        LinearLayout.LayoutParams logoP=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.DRAWER_LOGO_HEIGHT_DP));logoP.bottomMargin=Ui.dp(this,4);if(Ui.SHOW_DRAWER_LOGO)drawerPanel.addView(logo,logoP);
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
        x.setOnClickListener(v->{closeDrawer();main.post(()->showScreen(target));});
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
            TextView x=e.getValue();if(x==null)continue;boolean selected=e.getKey()==screen;
            x.setTextColor(selected?Ui.colorPath("components.drawer.selectedText",Ui.ON_STRONG):Ui.colorPath("components.drawer.itemText",Ui.TEXT));
            x.setTypeface(Typeface.create(selected?"sans-serif-medium":"sans-serif",Typeface.NORMAL));
            x.setBackground(Ui.roundRect(selected?Ui.colorPath("components.drawer.selectedBg",Ui.DARK):Ui.colorPath("components.drawer.bg",Ui.SURFACE),Ui.BUTTON_RADIUS,this));
        }
    }
    private void openDrawer(){
        if(drawerLayer==null||drawerPanel==null)return;drawerLayer.animate().cancel();drawerPanel.animate().cancel();
        drawerLayer.setAlpha(1f);drawerPanel.setTranslationX(0f);drawerLayer.setVisibility(View.VISIBLE);
    }
    private void closeDrawer(){
        if(drawerLayer==null||drawerLayer.getVisibility()!=View.VISIBLE)return;drawerLayer.animate().cancel();if(drawerPanel!=null)drawerPanel.animate().cancel();
        drawerLayer.setVisibility(View.GONE);drawerLayer.setAlpha(1f);if(drawerPanel!=null)drawerPanel.setTranslationX(0f);
    }

    private void showScreen(Screen next){
        if(content==null)return;
        closeDrawer();
        try{
            screen=next;
            renderScreen();
        }catch(Throwable e){
            Log.e("CityCenterNative","Screen navigation failed: "+next,e);
            screen=Screen.HOME;
            try{
                content.removeAllViews();screenViews.clear();dirtyScreens.clear();clearTransientScreenRefs();
                renderScreen();
            }catch(Throwable ignored){}
            feedbackError(lang.t("Could not open that screen. Please try again.","تعذر فتح هذه الصفحة. حاول مرة أخرى."));
        }
    }
    private void renderScreen(){
        if(content==null)return;
        View target=screenViews.get(screen);
        boolean created=false;
        if(target==null){
            // This terminal has limited RAM. Keep only the visible page attached; retaining every
            // previously visited page caused hundreds of hidden views and long UI/GC pauses.
            content.removeAllViews();
            screenViews.clear();
            clearTransientScreenRefs();
            int before=content.getChildCount();
            if(screen==Screen.HOME)showHome();else if(screen==Screen.BRANCH_STATUS)showBranchStatus();else if(screen==Screen.AVAILABILITY)showAvailability();else if(screen==Screen.MODIFIER_AVAILABILITY)showModifierAvailability();else if(screen==Screen.AREAS)showAreas();else if(screen==Screen.HISTORY)showHistory();else if(screen==Screen.SETTINGS)showSettingsPage();else showPrinterSettingsPage();
            if(content.getChildCount()>before){target=content.getChildAt(content.getChildCount()-1);screenViews.put(screen,target);created=true;}
        }
        setToolbarTitleForScreen();
        if(toolbarHome!=null)toolbarHome.setVisibility(screen==Screen.HOME?View.GONE:View.VISIBLE);
        updateDrawerSelection();
        // showX() already performs its initial render. Cached pages only refresh when a relevant state key made them dirty.
        if(created)dirtyScreens.remove(screen);
        else if(dirtyScreens.remove(screen))renderRelevant(null);
        if(target!=null){target.animate().cancel();target.setAlpha(1f);target.setTranslationX(0f);}
        scheduleAlarmAfterVisibleFrame();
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

    private void clearTransientScreenRefs(){
        homeScroll=null; homeList=null; homeTimerViews.clear(); homeRenderedOrders.clear(); homeCardViews.clear(); homeEmpty=null; homeEmptyTitle=null; homeEmptySubtitle=null; tabActive=null; tabUpcoming=null;
        branchStatusPanel=null; branchStatusValue=null; branchActiveValue=null; branchDelayValue=null; branchStatusIndicator=null; branchUnavailableAlert=null; branchUnavailableAlertText=null; branchUnavailableAlertCount=null; branchAreaAlertRow=null; branchClosedAreasAlert=null; branchExtraAreasAlert=null;
        branchPageStatusValue=null; branchPageDelayValue=null; busyButton=null; resetDelayButton=null; branchDelay15Button=null; branchDelay30Button=null;
        availabilitySearch=null; categoryRow=null; availabilityList=null; areaList=null; modifierSearch=null; modifierList=null; areaSearch=null; filterAll=null; filterAvailable=null; filterUnavailable=null; availabilityResetButton=null;modifierResetButton=null;areaResetButton=null;availabilityRowViews.clear(); availabilityToggleViews.clear();
        historySearch=null; historyList=null; historyDelivered=null; historyCancelled=null; historyFailed=null; historyDateButton=null; historyDateClear=null; printerStatusText=null; printerTestResult=null; diagnosticsText=null;soundTestButton=null;soundTestResult=null;
        if(alarm!=null&&alarm.isTestActive())alarm.setTestActive(false);
        try{hideKeyboard();}catch(Exception ignored){}
    }

    private void showHome(){
        toolbarTitle.setText(lang.display(branch()));
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setLayoutDirection(lang.direction());page.setBackgroundColor(Ui.screenBg("home"));content.addView(page,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));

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
    private void selectTab(LinearLayout tabs,TextView selected){
        if(tabs==null)return;
        for(int i=0;i<tabs.getChildCount();i++){
            View child=tabs.getChildAt(i);
            if(child instanceof TextView)styleTab((TextView)child,child==selected);
        }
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
        if(o.hasPendingNoteNotice()){TextView note=Ui.text(this,lang.t("NOTE REQUIRES ACKNOWLEDGEMENT: ","ملاحظة تحتاج تأكيد الاطلاع: ")+o.noteNoticeText(),13,Ui.WARNING_TEXT,true);note.setPadding(Ui.dp(this,10),Ui.dp(this,8),Ui.dp(this,10),Ui.dp(this,8));note.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE_LIGHT,10,this));LinearLayout.LayoutParams np2=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);np2.topMargin=Ui.dp(this,9);root.addView(note,np2);}
        if(!o.isDelivered()&&!o.isCancelled()&&!o.hasPendingBranchEvent()){
            LinearLayout actions=new LinearLayout(this);actions.setGravity(Gravity.CENTER_VERTICAL);LinearLayout.LayoutParams ax=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ax.topMargin=Ui.dp(this,12);root.addView(actions,ax);
            String label="";if("waiting".equals(o.status))label=lang.t("Accept & Print","قبول وطباعة");else if("accepted".equals(o.status))label=lang.t("Mark Dispatched","خرج للتوصيل");else if("dispatched".equals(o.status))label=lang.t("Mark Delivered","تم التوصيل");
            if(!label.isEmpty()&&Ui.bool("visibility.orderPrimaryAction",true)){boolean working=actionWorking;if(working)label=lang.t("Updating…","جارٍ التحديث…");int bg="waiting".equals(o.status)?Ui.GREEN:("dispatched".equals(o.status)?Ui.colorPath("components.orderActions.deliverBg",Ui.GREEN):Ui.colorPath("components.orderActions.dispatchBg",Ui.DARK));TextView primary=Ui.button(this,label,bg,Ui.colorPath("components.orderActions.text",Ui.ON_STRONG),Ui.BUTTON_RADIUS);primary.setEnabled(!working);primary.setAlpha(working ? .72f : 1f);primary.setOnClickListener(v->{if(working)return;v.setEnabled(false);primaryOrderAction(o);});actions.addView(primary,new LinearLayout.LayoutParams(0,Ui.dp(this,Ui.ORDER_ACTION_HEIGHT_DP),1));}
            if("waiting".equals(o.status)&&Ui.bool("visibility.orderRejectAction",true)){TextView reject=Ui.dangerButton(this,lang.t("Reject","رفض"));reject.setOnClickListener(v->showRejectDialog(o));LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(Ui.dp(this,92),Ui.dp(this,Ui.ORDER_ACTION_HEIGHT_DP));rp.setMarginStart(Ui.dp(this,8));actions.addView(reject,rp);}
            if(("accepted".equals(o.status)||"dispatched".equals(o.status))&&Ui.bool("visibility.orderPrintAction",true)){TextView print=Ui.secondaryButton(this,lang.t("Print","طباعة"));print.setOnClickListener(v->printOrder(o,ReceiptRenderer.PrintContext.MANUAL));LinearLayout.LayoutParams pp=new LinearLayout.LayoutParams(Ui.dp(this,Ui.ORDER_PRINT_WIDTH_DP),Ui.dp(this,Ui.ORDER_ACTION_HEIGHT_DP));pp.setMarginStart(Ui.dp(this,8));actions.addView(print,pp);}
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

        int closedAreas=0,extraAreas=0;HashSet<String> countedAreaKeys=new HashSet<>();JSONArray assignedAreas=areaAssignmentsForBranch();
        for(int i=0;i<assignedAreas.length();i++){
            JSONObject route=assignedAreas.optJSONObject(i);if(route==null)continue;String key=route.optString("key",route.optString("id",areaKey(route)));if(key.isEmpty()||!countedAreaKeys.add(key))continue;JSONObject override=areaOverride(key);if(override.optBoolean("closed",false))closedAreas++;if(Math.max(0,override.optInt("extraMinutes",0))>0)extraAreas++;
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

        availabilitySearch=input(lang.t("Search items","ابحث عن مادة"),false);availabilitySearch.setText(availabilityQuery);page.addView(availabilitySearch,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,52)));availabilitySearch.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int st,int c,int a){}public void onTextChanged(CharSequence s,int st,int b,int c){availabilityQuery=s.toString();renderAvailabilityItems();}public void afterTextChanged(Editable e){}});
        LinearLayout filters=managementTabs();
        String[] fk={"all","available","unavailable"};
        String[] fl=lang.isArabic()?new String[]{"الكل","المتوفر","غير المتوفر"}:new String[]{"All","Available","Unavailable"};
        for(int i=0;i<fk.length;i++){
            final String key=fk[i];TextView b=tab(fl[i],key.equals(availabilityFilter));
            b.setOnClickListener(v->{availabilityFilter=key;selectTab(filters,b);renderAvailabilityItems();});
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
        modifierSearch=input(lang.t("Search modifiers","ابحث عن إضافة"),false);modifierSearch.setText(modifierQuery);page.addView(modifierSearch,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,52)));modifierSearch.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int st,int c,int a){}public void onTextChanged(CharSequence s,int st,int b,int c){modifierQuery=s.toString();renderModifierAvailability();}public void afterTextChanged(Editable e){}});
        LinearLayout filters=managementTabs();
        String[] keys={"all","available","unavailable"};
        String[] labels=lang.isArabic()?new String[]{"الكل","المتوفر","غير المتوفر"}:new String[]{"All","Available","Unavailable"};
        for(int i=0;i<keys.length;i++){
            final String key=keys[i];TextView b=tab(labels[i],key.equals(modifierFilter));
            b.setOnClickListener(v->{modifierFilter=key;selectTab(filters,b);renderModifierAvailability();});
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
        new AlertDialog.Builder(this).setTitle(lang.t("Confirm bulk action","تأكيد الإجراء الشامل")).setMessage(message).setNegativeButton(lang.t("Cancel","إلغاء"),null).setPositiveButton(lang.t("Confirm","تأكيد"),(d,w)->repo.resetBranchOperations(branch(),target,(ok,error)->{if(!ok)feedbackError(error);else feedbackSuccess(success);})).show();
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

    private JSONObject areaOverride(String areaKey){
        JSONObject optimistic=optimisticAreaOverrides.get(areaKey);if(optimistic!=null)return OrderModel.deepCopy(optimistic);
        JSONObject settings=repo.state().branchSettings(branch());JSONObject nested=settings.optJSONObject("areaOverrides");JSONObject selected=nested==null?null:nested.optJSONObject(areaKey);
        // Accept the legacy/top-level state shape as a read fallback while branch_load remains
        // the write authority. This keeps Home and Area Management consistent during migration.
        JSONObject top=repo.state().areaOverrides();JSONObject byBranch=top.optJSONObject(branch());JSONObject candidate=byBranch==null?null:byBranch.optJSONObject(areaKey);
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
        scroll.addView(page,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));content.addView(scroll,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        areaSearch=input(lang.t("Search areas","ابحث عن منطقة"),false);areaSearch.setText(areaQuery);page.addView(areaSearch,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,52)));areaSearch.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int st,int c,int a){}public void onTextChanged(CharSequence s,int st,int b,int c){areaQuery=s.toString();renderAreaItems();}public void afterTextChanged(Editable e){}});
        LinearLayout filters=managementTabs();
        String[] keys={"all","open","closed","extra"};
        String[] labels=lang.isArabic()?new String[]{"الكل","المفتوحة","المغلقة","وقت إضافي"}:new String[]{"All","Open","Closed","Extra time"};
        for(int i=0;i<keys.length;i++){
            final String key=keys[i];TextView b=tab(labels[i],key.equals(areaFilter));b.setTextSize(12);b.setOnClickListener(v->{areaFilter=key;selectTab(filters,b);renderAreaItems();});
            LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);if(i>0)p.setMarginStart(Ui.dp(this,Ui.TAB_GAP_DP));filters.addView(b,p);
        }
        LinearLayout.LayoutParams fp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.TAB_HEIGHT_DP));fp.topMargin=Ui.dp(this,7);page.addView(filters,fp);
        areaResetButton=Ui.successButton(this,lang.t("OPEN ALL AREAS & CLEAR EXTRA TIME","فتح جميع المناطق وإلغاء الوقت الإضافي"));areaResetButton.setOnClickListener(v->confirmBulkReset("areas",lang.t("Open every area and remove all extra time for this branch?","فتح جميع المناطق وإلغاء الوقت الإضافي لهذا الفرع؟"),lang.t("All areas are open with no extra time","جميع المناطق مفتوحة بدون وقت إضافي")));LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,52));bp.topMargin=Ui.dp(this,7);page.addView(areaResetButton,bp);
        areaList=new LinearLayout(this);areaList.setOrientation(LinearLayout.VERTICAL);LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);lp.topMargin=Ui.dp(this,12);page.addView(areaList,lp);
        renderAreaItems();
    }

    private JSONArray areaAssignmentsForBranch(){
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
        JSONObject settings=repo.state().branchSettings(target);JSONArray cached=settings.optJSONArray("areaAssignments");
        return cached==null?new JSONArray():cached;
    }

    private void renderAreaItems(){
        if(areaList==null)return;areaList.removeAllViews();
        JSONArray routes=areaAssignmentsForBranch();int shown=0,closedCount=0,extraCount=0;ArrayList<JSONObject> visible=new ArrayList<>();String q=areaQuery.trim().toLowerCase(Locale.US);
        for(int i=0;i<routes.length();i++){JSONObject route=routes.optJSONObject(i);if(route==null)continue;String key=route.optString("key",route.optString("id","area")),name=route.optString("area","");JSONObject ov=areaOverride(key);boolean closed=ov.optBoolean("closed",false);int extra=Math.max(0,ov.optInt("extraMinutes",0));if(closed)closedCount++;if(extra>0)extraCount++;if(!q.isEmpty()&&!name.toLowerCase(Locale.US).contains(q))continue;if("open".equals(areaFilter)&&closed)continue;if("closed".equals(areaFilter)&&!closed)continue;if("extra".equals(areaFilter)&&extra<=0)continue;visible.add(route);}Collections.sort(visible,(a,b)->{JSONObject ao=areaOverride(a.optString("key",a.optString("id",""))),bo=areaOverride(b.optString("key",b.optString("id","")));int ax=ao.optBoolean("closed",false)?0:ao.optInt("extraMinutes",0)>0?1:2,bx=bo.optBoolean("closed",false)?0:bo.optInt("extraMinutes",0)>0?1:2;if(ax!=bx)return Integer.compare(ax,bx);return a.optString("area","").compareToIgnoreCase(b.optString("area",""));});
        if(areaResetButton!=null){boolean needed=closedCount>0||extraCount>0;areaResetButton.setEnabled(needed);areaResetButton.setAlpha(needed?1f:.5f);areaResetButton.setText(needed?lang.t("OPEN ALL AREAS & CLEAR EXTRA TIME","فتح جميع المناطق وإلغاء الوقت الإضافي"):lang.t("ALL AREAS OPEN — NO EXTRA TIME","جميع المناطق مفتوحة بدون وقت إضافي"));}
        TextView summary=Ui.text(this,(lang.isArabic()?"مغلقة: ":"Closed: ")+closedCount+"  •  "+(lang.isArabic()?"وقت إضافي: ":"Extra time: ")+extraCount,15,(closedCount>0||extraCount>0)?Ui.WARNING_TEXT:Ui.GREEN_DARK,true);summary.setGravity(Gravity.CENTER);summary.setPadding(Ui.dp(this,10),Ui.dp(this,10),Ui.dp(this,10),Ui.dp(this,10));summary.setBackground(Ui.stroked((closedCount>0||extraCount>0)?Ui.ORANGE_SOFT:Ui.GREEN_SOFT,(closedCount>0||extraCount>0)?Ui.ORANGE_LIGHT:Ui.GREEN_LIGHT,Ui.CARD_RADIUS,1,this));LinearLayout.LayoutParams smp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);smp.bottomMargin=Ui.dp(this,9);areaList.addView(summary,smp);
        for(JSONObject route:visible){shown++;
            final String key=route.optString("key",route.optString("id","area")),area=route.optString("area","—");
            JSONObject ov=areaOverride(key);final boolean closed=ov.optBoolean("closed",false);final int extra=Math.max(0,Math.min(180,ov.optInt("extraMinutes",0)));final boolean pending=areaBusy.contains(key);
            String roleText="primary".equalsIgnoreCase(route.optString("role",""))?lang.t("Primary","رئيسي"):lang.t("Backup #","احتياط #")+Math.max(1,route.optInt("backupRank",1));
            LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(Ui.dp(this,16),Ui.dp(this,14),Ui.dp(this,16),Ui.dp(this,14));card.setBackground(Ui.stroked(closed?Ui.RED_SOFT:extra>0?Ui.ORANGE_SOFT:Ui.SURFACE,closed?Ui.RED_LIGHT:extra>0?Ui.ORANGE_LIGHT:Ui.LINE,Ui.CARD_RADIUS,closed||extra>0?2:1,this));card.setElevation(Ui.dp(this,Ui.CARD_ELEVATION_DP));
            LinearLayout head=new LinearLayout(this);head.setGravity(Gravity.CENTER_VERTICAL);head.setLayoutDirection(lang.direction());card.addView(head,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
            LinearLayout texts=new LinearLayout(this);texts.setOrientation(LinearLayout.VERTICAL);head.addView(texts,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));
            TextView name=Ui.text(this,lang.display(area),17,Ui.TEXT,true);texts.addView(name);
            TextView role=Ui.text(this,roleText+" · "+(closed?lang.t("CLOSED","مغلقة"):lang.t("OPEN","مفتوحة"))+(extra>0?" · "+lang.t("Extra time +","وقت إضافي +")+extra+" "+lang.t("min","دقيقة"):""),13,closed?Ui.RED_DARK:extra>0?Ui.WARNING_TEXT:Ui.GREEN,true);LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rp.topMargin=Ui.dp(this,4);texts.addView(role,rp);
            TextView status=pending?Ui.secondaryButton(this,lang.t("UPDATING…","جارٍ التحديث…")):closed?Ui.primaryButton(this,lang.t("OPEN AREA","فتح المنطقة")):Ui.warningButton(this,lang.t("CLOSE AREA","إغلاق المنطقة"));LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(Ui.dp(this,132),Ui.dp(this,44));sp.setMarginStart(Ui.dp(this,10));head.addView(status,sp);status.setEnabled(!pending);status.setAlpha(pending?.72f:1f);
            status.setOnClickListener(v->submitAreaOverride(key,!closed,extra));
            TextView etaLabel=Ui.text(this,lang.t("Extra ETA","وقت إضافي"),12,Ui.MUTED,true);LinearLayout.LayoutParams elp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);elp.topMargin=Ui.dp(this,10);card.addView(etaLabel,elp);
            LinearLayout etaRow=new LinearLayout(this);etaRow.setGravity(Gravity.CENTER_VERTICAL);etaRow.setLayoutDirection(lang.direction());LinearLayout.LayoutParams ep=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,44));ep.topMargin=Ui.dp(this,5);card.addView(etaRow,ep);
            TextView plus15=Ui.secondaryButton(this,"+15");plus15.setTextDirection(View.TEXT_DIRECTION_LTR);TextView plus30=Ui.secondaryButton(this,"+30");plus30.setTextDirection(View.TEXT_DIRECTION_LTR);TextView reset=Ui.secondaryButton(this,lang.t("Clear Extra Time","إلغاء الوقت الإضافي"));
            LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);etaRow.addView(plus15,bp);
            LinearLayout.LayoutParams bp2=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);bp2.setMarginStart(Ui.dp(this,6));etaRow.addView(plus30,bp2);
            LinearLayout.LayoutParams bp3=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1.7f);bp3.setMarginStart(Ui.dp(this,6));if(extra>0)etaRow.addView(reset,bp3);plus15.setEnabled(!pending);plus30.setEnabled(!pending);reset.setEnabled(extra>0&&!pending);etaRow.setAlpha(pending?.72f:1f);
            plus15.setOnClickListener(v->changeAreaExtra(key,closed,Math.min(180,extra+15),plus15));
            plus30.setOnClickListener(v->changeAreaExtra(key,closed,Math.min(180,extra+30),plus30));
            reset.setOnClickListener(v->changeAreaExtra(key,closed,0,reset));
            LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);cp.bottomMargin=Ui.dp(this,10);areaList.addView(card,cp);
        }
        if(shown==0){
            boolean hasAssignments=routes.length()>0;
            boolean assignmentSnapshotAvailable=repo.state().areaRoutes().length()>0||repo.state().branchSettings(branch()).has("areaAssignments");
            String message=hasAssignments
                ?lang.t("No areas match this filter.","لا توجد مناطق مطابقة لهذا الفلتر.")
                :assignmentSnapshotAvailable
                    ?lang.t("No delivery areas are assigned to this branch as primary or backup.","لا توجد مناطق توصيل مرتبطة بهذا الفرع كرئيسي أو احتياط.")
                    :lang.t("Area assignments are temporarily unavailable. Refresh after an Admin signs in to the Live desktop.","تعيينات المناطق غير متوفرة مؤقتاً. حدّث بعد تسجيل دخول المسؤول إلى نظام لايف.");
            TextView empty=Ui.text(this,message,14,assignmentSnapshotAvailable?Ui.MUTED:Ui.RED_DARK,false);empty.setGravity(Gravity.CENTER);empty.setPadding(Ui.dp(this,20),Ui.dp(this,24),Ui.dp(this,20),Ui.dp(this,18));areaList.addView(empty);
            if(!assignmentSnapshotAvailable){TextView retry=Ui.secondaryButton(this,lang.t("REFRESH AREAS","تحديث المناطق"));retry.setOnClickListener(v->{repo.bootstrap();feedbackSuccess(lang.t("Refreshing areas…","جارٍ تحديث المناطق…"));});LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,46));rp.topMargin=Ui.dp(this,8);areaList.addView(retry,rp);}
        }
    }

    private void changeAreaExtra(String key,boolean closed,int next,TextView button){
        submitAreaOverride(key,closed,next);
    }

    private void submitAreaOverride(String key,boolean closed,int extraMinutes){
        if(areaBusy.contains(key))return;
        JSONObject optimistic=new JSONObject();try{optimistic.put("closed",closed);optimistic.put("extraMinutes",Math.max(0,Math.min(180,extraMinutes)));}catch(Exception ignored){}
        areaBusy.add(key);optimisticAreaOverrides.put(key,optimistic);renderAreaItems();
        repo.updateAreaOverride(branch(),key,closed,extraMinutes,(ok,error)->{
            areaBusy.remove(key);optimisticAreaOverrides.remove(key);
            if(!ok){feedbackError(error);if(screen==Screen.AREAS)renderAreaItems();}
            else feedbackSuccess(extraMinutes>0?lang.t("Area updated","تم تحديث المنطقة والوقت"):lang.t("Area updated","تم تحديث المنطقة"));
        });
    }

    private void showHistory(){
        historyLoading=false;historyCursor=null;historyPrevious.clear();historyFilterKey="";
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
        historyDelivered.setOnClickListener(v->{historyKind="delivered";renderHistoryTabs();renderHistoryItems();});historyCancelled.setOnClickListener(v->{historyKind="cancelled";renderHistoryTabs();renderHistoryItems();});historyFailed.setOnClickListener(v->{historyKind="failed";renderHistoryTabs();renderHistoryItems();});
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(false);scroll.setClipToPadding(false);historyList=new LinearLayout(this);historyList.setOrientation(LinearLayout.VERTICAL);historyList.setLayoutDirection(lang.direction());historyList.setPadding(0,0,0,Ui.dp(this,18));scroll.addView(historyList,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));page.addView(scroll,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1));
        renderHistoryItems();
    }

    private String historyDateLabel(){return historyDateKey.isEmpty()?lang.t("Choose date","اختر التاريخ"):historyDateKey.substring(8,10)+"-"+historyDateKey.substring(5,7)+"-"+historyDateKey.substring(0,4);}
    private void updateHistoryDateControls(){if(historyDateButton!=null)historyDateButton.setText(historyDateLabel());if(historyDateClear!=null)historyDateClear.setVisibility(historyDateKey.isEmpty()?View.GONE:View.VISIBLE);}
    private void pickHistoryDate(){Calendar c=Calendar.getInstance();if(!historyDateKey.isEmpty()){try{Date d=new SimpleDateFormat("yyyy-MM-dd",Locale.US).parse(historyDateKey);if(d!=null)c.setTime(d);}catch(Exception ignored){}}new DatePickerDialog(this,(view,year,month,day)->{historyDateKey=String.format(Locale.US,"%04d-%02d-%02d",year,month+1,day);updateHistoryDateControls();renderHistoryItems();},c.get(Calendar.YEAR),c.get(Calendar.MONTH),c.get(Calendar.DAY_OF_MONTH)).show();}
    private boolean matchesHistoryDate(OrderModel o){if(historyDateKey.isEmpty())return true;long ms=o.createdMs();if(ms<=0)return false;return historyDateKey.equals(new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date(ms)));}
    private void renderHistoryTabs(){if(historyDelivered==null)return;boolean d="delivered".equals(historyKind),c="cancelled".equals(historyKind),f="failed".equals(historyKind);historyDelivered.setTextColor(d?Ui.TAB_ACTIVE_TEXT:Ui.TAB_INACTIVE_TEXT);historyDelivered.setBackground(Ui.roundRect(d?Ui.TAB_ACTIVE_BG:Color.TRANSPARENT,Ui.BUTTON_RADIUS,this));historyCancelled.setTextColor(c?Ui.TAB_ACTIVE_TEXT:Ui.TAB_INACTIVE_TEXT);historyCancelled.setBackground(Ui.roundRect(c?Ui.TAB_ACTIVE_BG:Color.TRANSPARENT,Ui.BUTTON_RADIUS,this));historyFailed.setTextColor(f?Ui.TAB_ACTIVE_TEXT:Ui.TAB_INACTIVE_TEXT);historyFailed.setBackground(Ui.roundRect(f?Ui.TAB_ACTIVE_BG:Color.TRANSPARENT,Ui.BUTTON_RADIUS,this));}
    private void renderHistoryItems(){
        if(screen!=Screen.HISTORY||historyList==null)return;
        String filter=branch()+"|"+historyKind+"|"+historyQuery+"|"+historyDateKey;
        if(!filter.equals(historyFilterKey)){historyFilterKey=filter;historyCursor=null;historyPrevious.clear();historyLoading=false;}
        if(historyLoading)return;
        final long generation=++historyRenderGeneration;
        historyLoading=true;historyList.removeAllViews();historyList.addView(Ui.text(this,lang.t("Loading history…","جارٍ تحميل السجل…"),14,Ui.MUTED,true));
        repo.loadHistory(historyKind,historyQuery.trim(),historyDateKey,historyCursor,(ok,data,next)->{
            if(generation!=historyRenderGeneration)return;historyLoading=false;
            if(screen!=Screen.HISTORY||historyList==null)return;
            historyList.removeAllViews();
            if(!ok){historyList.addView(Ui.text(this,lang.t("Could not load history. Your active orders are unaffected.","تعذر تحميل السجل. الطلبات النشطة لم تتأثر."),14,Ui.MUTED,true));
                TextView retry=Ui.outlineButton(this,lang.t("Retry","إعادة المحاولة"));historyList.addView(retry);retry.setOnClickListener(v->renderHistoryItems());return;}
            LinearLayout navigation=new LinearLayout(this);navigation.setOrientation(LinearLayout.HORIZONTAL);
            TextView previous=Ui.outlineButton(this,lang.t("Previous","السابق")),more=Ui.outlineButton(this,lang.t("Next","التالي")),refresh=Ui.outlineButton(this,lang.t("Refresh","تحديث"));
            navigation.addView(previous,new LinearLayout.LayoutParams(0,Ui.dp(this,48),1));navigation.addView(refresh,new LinearLayout.LayoutParams(0,Ui.dp(this,48),1));navigation.addView(more,new LinearLayout.LayoutParams(0,Ui.dp(this,48),1));historyList.addView(navigation);
            previous.setEnabled(!historyPrevious.isEmpty());more.setEnabled(next!=null);
            previous.setOnClickListener(v->{historyCursor=historyPrevious.remove(historyPrevious.size()-1);renderHistoryItems();});
            more.setOnClickListener(v->{historyPrevious.add(historyCursor);historyCursor=next;renderHistoryItems();});
            refresh.setOnClickListener(v->{historyCursor=null;historyPrevious.clear();renderHistoryItems();});
            if(data.length()==0)historyList.addView(Ui.text(this,lang.t("No orders found","لا توجد طلبات"),14,Ui.MUTED,true));
            ArrayList<OrderModel> rows=new ArrayList<>();for(int i=0;i<data.length();i++){JSONObject row=data.optJSONObject(i);if(row!=null)rows.add(new OrderModel(row));}
            int first=Math.min(18,rows.size());for(int i=0;i<first;i++)addHistoryCard(rows.get(i));
            if(first<rows.size())main.post(()->appendHistoryBatch(rows,first,rows.size(),generation));
        });
    }
    private void appendHistoryBatch(List<OrderModel> rows,int start,int limit,long generation){
        if(screen!=Screen.HISTORY||historyList==null||generation!=historyRenderGeneration)return;
        int end=Math.min(limit,start+14);for(int i=start;i<end;i++)addHistoryCard(rows.get(i));
        if(end<limit)main.postDelayed(()->appendHistoryBatch(rows,end,limit,generation),16L);
    }
    private void addHistoryCard(OrderModel o){
        LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(Ui.dp(this,Ui.HISTORY_CARD_PAD_H_DP),Ui.dp(this,Ui.HISTORY_CARD_PAD_TOP_DP),Ui.dp(this,Ui.HISTORY_CARD_PAD_H_DP),Ui.dp(this,Ui.HISTORY_CARD_PAD_BOTTOM_DP));card.setBackground(Ui.roundRect(Ui.colorPath("components.history.cardBg",Ui.SURFACE),Ui.CARD_RADIUS,this));card.setElevation(Ui.dp(this,Ui.HISTORY_CARD_ELEVATION_DP));card.setLayoutDirection(lang.direction());card.setClickable(true);card.setFocusable(true);
        LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);cp.setMargins(Ui.dp(this,2),Ui.dp(this,4),Ui.dp(this,2),Ui.dp(this,5));historyList.addView(card,cp);
        LinearLayout top=new LinearLayout(this);top.setGravity(Gravity.CENTER_VERTICAL);top.setLayoutDirection(lang.direction());card.addView(top,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        TextView no=Ui.text(this,orderNoLabel(o),Ui.HISTORY_ORDER_NO_SP,Ui.TEXT,true);no.setTextDirection(View.TEXT_DIRECTION_LTR);
        top.addView(no,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));
        boolean historyDelivered=o.isDelivered();
        boolean historyCancelled=o.isCancelled();
        String statusLabel=(historyDelivered?"✓ ":historyCancelled?"✕ ":"")+lang.status(o.status);
        int historyStatusText=historyDelivered?Ui.HISTORY_STATUS_DELIVERED_TEXT:historyCancelled?Ui.HISTORY_STATUS_CANCELLED_TEXT:statusColor(o.status);
        int historyStatusBg=historyDelivered?Ui.HISTORY_STATUS_DELIVERED_BG:historyCancelled?Ui.HISTORY_STATUS_CANCELLED_BG:statusBg(o.status);
        int historyStatusBorder=historyDelivered?Ui.HISTORY_STATUS_DELIVERED_BORDER:historyCancelled?Ui.HISTORY_STATUS_CANCELLED_BORDER:Ui.LINE_STRONG;
        TextView st=Ui.text(this,statusLabel,Ui.HISTORY_STATUS_TEXT_SIZE_SP,historyStatusText,true);
        st.setGravity(Gravity.CENTER);
        st.setMinWidth(Ui.dp(this,Ui.HISTORY_STATUS_MIN_WIDTH_DP));
        st.setMinHeight(Ui.dp(this,Ui.HISTORY_STATUS_MIN_HEIGHT_DP));
        st.setPadding(Ui.dp(this,Ui.HISTORY_STATUS_PAD_H_DP),Ui.dp(this,Ui.HISTORY_STATUS_PAD_V_DP),Ui.dp(this,Ui.HISTORY_STATUS_PAD_H_DP),Ui.dp(this,Ui.HISTORY_STATUS_PAD_V_DP));
        st.setBackground(Ui.stroked(historyStatusBg,historyStatusBorder,999,Ui.HISTORY_STATUS_BORDER_WIDTH,this));
        st.setElevation(Ui.dp(this,Ui.HISTORY_STATUS_ELEVATION_DP));
        if(Ui.bool("visibility.historyStatusBadge",true))top.addView(st);
        TextView name=Ui.text(this,o.customerName().isEmpty()?ct("common.customer","Customer","الزبون"):o.customerName(),Ui.HISTORY_CUSTOMER_SP,Ui.TEXT,true);LinearLayout.LayoutParams np=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);np.topMargin=Ui.dp(this,7);card.addView(name,np);
        TextView meta=Ui.text(this,DisplayFormat.orderMeta(o.phone,o.createdMs(),lang.isArabic()),Ui.HISTORY_META_SP,Ui.MUTED,false);meta.setTextDirection(lang.isArabic()?View.TEXT_DIRECTION_RTL:View.TEXT_DIRECTION_LTR);LinearLayout.LayoutParams mp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);mp.topMargin=Ui.dp(this,5);card.addView(meta,mp);String operational=deliveryTypeLabel(o)+"  •  "+itemCountLabel(o);TextView ops=Ui.text(this,DisplayFormat.englishDigits(operational),12,Ui.MUTED,true);LinearLayout.LayoutParams op=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);op.topMargin=Ui.dp(this,5);card.addView(ops,op);TextView total=Ui.text(this,ct("history.totalPrefix","Total: ","الإجمالي: ")+money(o.finalTotal),Ui.HISTORY_TOTAL_SP,Ui.TEXT,true);LinearLayout.LayoutParams tp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);tp.topMargin=Ui.dp(this,7);card.addView(total,tp);TextView affordance=Ui.text(this,lang.t("Tap for details  ›","اضغط لعرض التفاصيل  ‹"),11,Ui.MUTED,true);affordance.setGravity(lang.isArabic()?Gravity.LEFT:Gravity.RIGHT);LinearLayout.LayoutParams afp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);afp.topMargin=Ui.dp(this,5);card.addView(affordance,afp);card.setOnClickListener(v->showOrderDetails(o));
    }

    private void primaryOrderAction(OrderModel o){OrderModel latest=currentOrder(o.id);if(latest!=null)o=latest;if(o.hasPendingBranchEvent()){feedbackError(o.hasPendingRevision()?lang.t("Approve or reject the pending modification first.","اعتمد التعديل المعلق أو ارفضه أولاً."):lang.t("Acknowledge the pending order note first.","أكد الاطلاع على ملاحظة الطلب أولاً."));checkActionAlerts();return;}if("waiting".equals(o.status))performTransition(o,"accepted",true,null,null,null);else if("accepted".equals(o.status))performTransition(o,"dispatched",false,null,null,null);else if("dispatched".equals(o.status))performTransition(o,"delivered",false,null,null,null);}
    private void performTransition(OrderModel o,String next,boolean printAfter,String reasonId,String cancelReason,String cancelDetails){
        if(o==null)return;OrderModel current=currentOrder(o.id);final OrderModel target=current==null?o:current;
        // Revalidate at the final mutation boundary. This also protects a reject
        // dialog that was opened just before a revision arrived.
        if(target.hasPendingBranchEvent()){feedbackError(target.hasPendingRevision()?lang.t("Approve or reject the pending modification first.","اعتمد التعديل المعلق أو ارفضه أولاً."):lang.t("Acknowledge the pending order note first.","أكد الاطلاع على ملاحظة الطلب أولاً."));checkActionAlerts();return;}
        if(orderActionsInFlight.contains(target.id))return;orderActionsInFlight.add(target.id);
        repo.transition(target,next,reasonId,cancelReason,cancelDetails,(ok,error,updated)->{orderActionsInFlight.remove(target.id);if(!ok){feedbackError(error);return;}if(printAfter&&updated!=null){OrderReceiverService.refreshIfRunning();feedback(lang.t("Order accepted — receipt queued","تم قبول الطلب — أُضيف الإيصال للطباعة"));}if("delivered".equals(next))feedbackSuccess(lang.t("Order delivered","تم توصيل الطلب"));});
    }

    private void showOrderDetails(OrderModel input){
        OrderModel o=currentOrder(input.id);if(o==null)o=input;
        final OrderModel order=o;
        Dialog d=new Dialog(this);d.requestWindowFeature(Window.FEATURE_NO_TITLE);FrameLayout frame=new FrameLayout(this);frame.setBackgroundColor(Ui.SURFACE);LinearLayout body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(Ui.dp(this,Ui.DIALOG_PAD_H_DP),Ui.dp(this,Ui.DIALOG_PAD_TOP_DP),Ui.dp(this,Ui.DIALOG_PAD_H_DP),Ui.dp(this,Ui.DIALOG_PAD_BOTTOM_DP));body.setLayoutDirection(lang.direction());ScrollView scroll=new ScrollView(this);scroll.addView(body,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));frame.addView(scroll,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));d.setContentView(frame);Window w=d.getWindow();if(w!=null){w.setBackgroundDrawableResource(android.R.color.transparent);w.setLayout(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT);w.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);}
        LinearLayout head=new LinearLayout(this);head.setGravity(Gravity.CENTER_VERTICAL);head.setLayoutDirection(lang.direction());body.addView(head,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));TextView no=Ui.text(this,orderNoLabel(order),Ui.DIALOG_ORDER_NO_SP,Ui.TEXT,true);no.setTextDirection(View.TEXT_DIRECTION_LTR);head.addView(no,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.WRAP_CONTENT,1));TextView close=Ui.secondaryButton(this,"×");close.setContentDescription(lang.t("Close","إغلاق"));close.setBackground(Ui.roundRect(Ui.SECONDARY,999,this));close.setTextSize(Ui.numf("components.orderDialog.closeTextSizeSp",22f,14f,32f)*Ui.TEXT_SCALE);head.addView(close,new LinearLayout.LayoutParams(Ui.dp(this,Ui.DIALOG_CLOSE_SIZE_DP),Ui.dp(this,Ui.DIALOG_CLOSE_SIZE_DP)));close.setOnClickListener(v->d.dismiss());
        TextView status=Ui.text(this,lang.status(order.status),Ui.numf("components.orderDialog.statusSizeSp",13f,9f,22f),statusColor(order.status),true);status.setGravity(Gravity.CENTER);status.setPadding(Ui.dp(this,Ui.numi("components.orderDialog.statusPaddingHorizontalDp",10,3,24)),Ui.dp(this,Ui.numi("components.orderDialog.statusPaddingVerticalDp",6,2,16)),Ui.dp(this,Ui.numi("components.orderDialog.statusPaddingHorizontalDp",10,3,24)),Ui.dp(this,Ui.numi("components.orderDialog.statusPaddingVerticalDp",6,2,16)));status.setBackground(Ui.roundRect(statusBg(order.status),999,this));LinearLayout.LayoutParams st=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,ViewGroup.LayoutParams.WRAP_CONTENT);st.topMargin=Ui.dp(this,8);if(Ui.bool("visibility.orderDialogStatusBadge",true))body.addView(status,st);
        TextView name=Ui.text(this,order.customerName(),Ui.DIALOG_CUSTOMER_SP,Ui.TEXT,true);LinearLayout.LayoutParams np=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);np.topMargin=Ui.dp(this,14);body.addView(name,np);TextView meta=Ui.text(this,DisplayFormat.orderMeta(order.phone,order.createdMs(),lang.isArabic()),Ui.DIALOG_META_SP,Ui.MUTED,false);meta.setTextDirection(lang.isArabic()?View.TEXT_DIRECTION_RTL:View.TEXT_DIRECTION_LTR);LinearLayout.LayoutParams mp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);mp.topMargin=Ui.dp(this,6);body.addView(meta,mp);
        if(order.hasPendingRevision()){TextView r=Ui.text(this,lang.t("REVISION REQUIRES ACK: ","تعديل يحتاج تأكيد: ")+order.revisionText(),14,Ui.WARNING_TEXT,true);r.setPadding(Ui.dp(this,12),Ui.dp(this,10),Ui.dp(this,12),Ui.dp(this,10));r.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE_LIGHT,11,this));LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rp.topMargin=Ui.dp(this,10);body.addView(r,rp);}
        if(order.hasPendingNoteNotice()){TextView r=Ui.text(this,lang.t("ORDER NOTE REQUIRES ACKNOWLEDGEMENT: ","ملاحظة الطلب تحتاج تأكيد الاطلاع: ")+order.noteNoticeText(),14,Ui.WARNING_TEXT,true);r.setPadding(Ui.dp(this,12),Ui.dp(this,10),Ui.dp(this,12),Ui.dp(this,10));r.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE_LIGHT,11,this));LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rp.topMargin=Ui.dp(this,10);body.addView(r,rp);}
        sectionTitle(body,lang.t("Delivery","التوصيل"));detailPair(body,lang.t("Delivery type","نوع الطلب"),deliveryTypeLabel(order));detailPair(body,lang.t("Address","العنوان"),order.addressText(lang));detailPair(body,lang.t("Expected arrival","الوقت المتوقع"),DisplayFormat.baghdadTime(order.expectedDeliveryMs(System.currentTimeMillis())));if("later".equalsIgnoreCase(order.deliveryWhen))detailPair(body,lang.t("Scheduled","مجدول"),DisplayFormat.baghdadDateTime(order.scheduledAt,lang.isArabic()));
        sectionTitle(body,lang.t("Items","المواد"));for(OrderModel.OrderItem i:order.items){LinearLayout itemBox=new LinearLayout(this);itemBox.setOrientation(LinearLayout.VERTICAL);itemBox.setPadding(Ui.dp(this,12),Ui.dp(this,10),Ui.dp(this,12),Ui.dp(this,10));itemBox.setBackground(Ui.roundRect(Ui.SURFACE_ALT,10,this));TextView it=Ui.text(this,i.qty+" × "+lang.display(i.name),16,Ui.TEXT,true);itemBox.addView(it);for(OrderModel.Modifier m:i.modifiers){String modifierName=m.quantityLabel(lang.display(m.name));TextView mod=Ui.text(this,"• "+modifierName,13,Ui.MUTED,false);LinearLayout.LayoutParams md=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);md.topMargin=Ui.dp(this,4);itemBox.addView(mod,md);}if(!i.note.isEmpty()){TextView note=Ui.text(this,lang.t("Note: ","ملاحظة: ")+i.note,13,Ui.WARNING_TEXT,true);LinearLayout.LayoutParams nd=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);nd.topMargin=Ui.dp(this,5);itemBox.addView(note,nd);}LinearLayout.LayoutParams ib=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ib.topMargin=Ui.dp(this,7);body.addView(itemBox,ib);}
        if(!order.generalNotes.isEmpty()){sectionTitle(body,lang.t("Order Notes","ملاحظات الطلب"));TextView n=Ui.text(this,order.generalNotes,14,Ui.TEXT,false);body.addView(n);}
        sectionTitle(body,lang.t("Total","الإجمالي"));detailPair(body,lang.t("Subtotal","المجموع الفرعي"),money(order.subtotal));detailPair(body,lang.t("Delivery","التوصيل"),money(order.deliveryFee));TextView total=Ui.text(this,lang.t("TOTAL  ","الإجمالي  ")+money(order.finalTotal),Ui.DIALOG_TOTAL_SP,Ui.TEXT,true);LinearLayout.LayoutParams tot=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);tot.topMargin=Ui.dp(this,8);body.addView(total,tot);
        sectionTitle(body,lang.t("Timeline","سجل الحالة"));if(order.statusHistory.length()==0){body.addView(Ui.text(this,lang.t("No status history.","لا يوجد سجل حالة."),13,Ui.MUTED,false));}else for(int i=0;i<order.statusHistory.length();i++){JSONObject h=order.statusHistory.optJSONObject(i);if(h!=null)addTimelineRow(body,h);}
        LinearLayout actions=new LinearLayout(this);actions.setGravity(Gravity.CENTER_VERTICAL);actions.setPadding(0,Ui.dp(this,16),0,Ui.dp(this,8));body.addView(actions,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        if(order.hasPendingRevision()){TextView ack=Ui.warningButton(this,lang.t("REVIEW CHANGES","مراجعة التغييرات"));actions.addView(ack,new LinearLayout.LayoutParams(0,Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP),1));ack.setOnClickListener(v->{OrderModel latest=currentOrder(order.id);d.dismiss();if(latest!=null&&latest.hasPendingRevision())showActionAlert(latest,"revision");else feedbackError(lang.t("This revision is no longer pending.","لم يعد هذا التعديل معلقاً."));});}
        else if(order.hasPendingNoteNotice()){TextView ack=Ui.warningButton(this,lang.t("READ AND ACKNOWLEDGE NOTE","قراءة الملاحظة وتأكيدها"));actions.addView(ack,new LinearLayout.LayoutParams(0,Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP),1));ack.setOnClickListener(v->{OrderModel latest=currentOrder(order.id);d.dismiss();if(latest!=null&&latest.hasPendingNoteNotice())showActionAlert(latest,"note");else feedbackError(lang.t("This note is no longer pending.","لم تعد هذه الملاحظة معلقة."));});}
        else if(order.isActive()&&Ui.bool("visibility.orderPrimaryAction",true)){String label="waiting".equals(order.status)?lang.t("Accept & Print","قبول وطباعة"):"accepted".equals(order.status)?lang.t("Mark Dispatched","خرج للتوصيل"):lang.t("Mark Delivered","تم التوصيل");int actionBg="waiting".equals(order.status)?Ui.GREEN:"accepted".equals(order.status)?Ui.colorPath("components.orderActions.dispatchBg",Ui.DARK):Ui.colorPath("components.orderActions.deliverBg",Ui.GREEN);TextView action=Ui.button(this,label,actionBg,Ui.colorPath("components.orderActions.text",Ui.ON_STRONG),Ui.BUTTON_RADIUS);actions.addView(action,new LinearLayout.LayoutParams(0,Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP),1));action.setOnClickListener(v->{d.dismiss();primaryOrderAction(order);});}
        if(!order.hasPendingBranchEvent()&&"dispatched".equals(order.status)){TextView failed=Ui.dangerButton(this,lang.t("FAILED DELIVERY","تعذر التوصيل"));LinearLayout.LayoutParams fp=new LinearLayout.LayoutParams(Ui.dp(this,138),Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP));fp.setMarginStart(Ui.dp(this,8));actions.addView(failed,fp);failed.setOnClickListener(v->{d.dismiss();showFailedDeliveryDialog(order);});}
        if(!order.hasPendingBranchEvent()&&!"waiting".equals(order.status)&&Ui.bool("visibility.orderPrintAction",true)){TextView print=Ui.secondaryButton(this,lang.t("Print","طباعة"));LinearLayout.LayoutParams pr=new LinearLayout.LayoutParams(Ui.dp(this,Ui.DIALOG_PRINT_WIDTH_DP),Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP));pr.leftMargin=Ui.dp(this,8);actions.addView(print,pr);print.setOnClickListener(v->printOrder(order,ReceiptRenderer.PrintContext.MANUAL));}
        if(!order.hasPendingBranchEvent()&&"waiting".equals(order.status)&&Ui.bool("visibility.orderRejectAction",true)){TextView reject=Ui.dangerButton(this,lang.t("Reject","رفض"));LinearLayout.LayoutParams rr=new LinearLayout.LayoutParams(Ui.dp(this,Ui.DIALOG_REJECT_WIDTH_DP),Ui.dp(this,Ui.DIALOG_ACTION_HEIGHT_DP));rr.leftMargin=Ui.dp(this,8);actions.addView(reject,rr);reject.setOnClickListener(v->{d.dismiss();showRejectDialog(order);});}
        d.show();if(w!=null)w.setLayout(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT);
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
    private android.widget.Spinner reasonSpinner(List<OutcomeReason> reasons){android.widget.Spinner spinner=new android.widget.Spinner(this,android.widget.Spinner.MODE_DROPDOWN);List<String> labels=new ArrayList<>();for(OutcomeReason reason:reasons)labels.add(reason.label);spinner.setAdapter(new android.widget.ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,labels));spinner.setLayoutDirection(lang.direction());spinner.setBackground(Ui.stroked(Ui.SURFACE,Ui.LINE_STRONG,Ui.BUTTON_RADIUS,1,this));return spinner;}

    private void showRejectDialog(OrderModel order){
        String[][] defaults={{"branch-unavailable","Branch unavailable","الفرع غير متاح"},{"item-unavailable","Item unavailable","المادة غير متوفرة"},{"wrong-address","Wrong address","العنوان غير صحيح"},{"duplicate-order","Duplicate order","طلب مكرر"}};List<OutcomeReason> reasons=configuredOutcomeReasons("orderRejectionReasons",defaults);if(reasons.isEmpty()){feedbackError(lang.t("No active order rejection reason is configured. Ask an administrator.","لا يوجد سبب رفض نشط. اطلب من مسؤول النظام إضافة سبب."));return;}
        LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);box.setLayoutDirection(lang.direction());box.setPadding(Ui.dp(this,18),Ui.dp(this,12),Ui.dp(this,18),Ui.dp(this,8));TextView help=Ui.text(this,lang.t("Choose one rejection reason","اختر سبب الرفض"),14,Ui.MUTED,true);box.addView(help);android.widget.Spinner spinner=reasonSpinner(reasons);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,56));sp.topMargin=Ui.dp(this,8);box.addView(spinner,sp);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle(lang.t("Reject order ","رفض الطلب ")+orderNoLabel(order)).setView(box).setNegativeButton(lang.t("Cancel","إلغاء"),null).setPositiveButton(lang.t("Reject","رفض"),null).create();dialog.setOnShowListener(x->{dialog.getButton(AlertDialog.BUTTON_POSITIVE).setTextColor(Ui.RED_DARK);dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setTextColor(Ui.TEXT);dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{int position=spinner.getSelectedItemPosition();if(position<0||position>=reasons.size())return;OutcomeReason reason=reasons.get(position);dialog.dismiss();performTransition(order,"cancelled",false,reason.id,reason.label,"");});});dialog.show();
    }

    private void showFailedDeliveryDialog(OrderModel order){
        String[][] defaults={{"customer-unreachable","Customer unreachable","تعذر الوصول إلى الزبون"},{"wrong-address","Wrong or incomplete address","العنوان غير صحيح أو غير مكتمل"},{"customer-refused","Customer refused delivery","رفض الزبون استلام الطلب"},{"driver-issue","Driver could not complete delivery","تعذر على السائق إكمال التوصيل"},{"unsafe-location","Unsafe delivery location","موقع التوصيل غير آمن"}};List<OutcomeReason> reasons=configuredOutcomeReasons("failedDeliveryReasons",defaults);if(reasons.isEmpty()){feedbackError(lang.t("No active failed-delivery reason is configured. Ask an administrator.","لا يوجد سبب نشط لتعذر التوصيل. اطلب من مسؤول النظام إضافة سبب."));return;}
        LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);box.setLayoutDirection(lang.direction());box.setPadding(Ui.dp(this,18),Ui.dp(this,8),Ui.dp(this,18),0);TextView help=Ui.text(this,lang.t("Choose one failed-delivery reason","اختر سبب تعذر التوصيل"),14,Ui.MUTED,true);box.addView(help);android.widget.Spinner spinner=reasonSpinner(reasons);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,56));sp.topMargin=Ui.dp(this,8);box.addView(spinner,sp);AlertDialog dialog=new AlertDialog.Builder(this).setTitle(lang.t("Mark failed delivery","تسجيل تعذر التوصيل")).setView(box).setNegativeButton(lang.t("Cancel","إلغاء"),null).setPositiveButton(lang.t("Confirm","تأكيد"),null).create();dialog.setOnShowListener(x->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{int position=spinner.getSelectedItemPosition();if(position<0||position>=reasons.size())return;OutcomeReason reason=reasons.get(position);dialog.dismiss();performTransition(order,"failed",false,reason.id,reason.label,"");}));dialog.show();
    }

    private void printOrder(OrderModel input,ReceiptRenderer.PrintContext context){
        if(input==null)return;
        if(!printJobsInFlight.add(input.id)){feedback(lang.t("Print request is already sending","طلب الطباعة قيد الإرسال"));return;}
        repo.requestManualPrint(input.id,(ok,error)->{
            printJobsInFlight.remove(input.id);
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
            TextView en=tab("English",!lang.isArabic());TextView ar=tab("العربية",lang.isArabic());en.setOnClickListener(v->{selectTab(langs,en);changeSettingsLanguage("en");});ar.setOnClickListener(v->{selectTab(langs,ar);changeSettingsLanguage("ar");});langs.addView(en,new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1));LinearLayout.LayoutParams arp=new LinearLayout.LayoutParams(0,ViewGroup.LayoutParams.MATCH_PARENT,1);arp.setMarginStart(Ui.dp(this,Ui.TAB_GAP_DP));langs.addView(ar,arp);
        }

        if(Ui.bool("visibility.settingsPrinter",true)){
            LinearLayout printerCard=new LinearLayout(this);printerCard.setOrientation(LinearLayout.VERTICAL);printerCard.setPadding(Ui.dp(this,cardPad),Ui.dp(this,cardPad),Ui.dp(this,cardPad),Ui.dp(this,cardPad));printerCard.setBackground(Ui.roundRect(cardBg,Ui.CARD_RADIUS,this));printerCard.setElevation(Ui.dp(this,cardElevation));LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);cp.topMargin=Ui.dp(this,gap);page.addView(printerCard,cp);
            TextView title=Ui.text(this,ct("settings.printerTitle","Printer","الطابعة"),sectionTitleSp,Ui.TEXT,true);printerCard.addView(title);
            printerStatusText=Ui.text(this,printerStatusLabel(),Ui.PRINTER_STATUS_SP,printer.isReady()?Ui.GREEN:Ui.RED_DARK,true);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);sp.topMargin=Ui.dp(this,8);printerCard.addView(printerStatusText,sp);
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
        updateDiagnosticsText();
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
        lastDiagnosticsRenderMs=System.currentTimeMillis();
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
    }

    private void runPrinterTest(){
        if(printerStatusText!=null)printerStatusText.setText(lang.t("Printing test…","جارٍ طباعة الاختبار…"));
        printerWorker.execute(()->{ReceiptRenderer.ReceiptDocument d=null;try{d=receiptRenderer.renderTestDocument(branch());printer.printDocument(d);main.post(()->{lastPrinterTestOk=true;lastPrinterTestMessage=lang.t("Test printed successfully","تمت طباعة الاختبار بنجاح");if((screen==Screen.SETTINGS||screen==Screen.PRINTER)&&printerStatusText!=null){printerStatusText.setText(printerStatusLabel());printerStatusText.setTextColor(Ui.GREEN);}if((screen==Screen.SETTINGS||screen==Screen.PRINTER)&&printerTestResult!=null){printerTestResult.setText(lastPrinterTestMessage);printerTestResult.setTextColor(Ui.GREEN);}});}catch(Exception e){main.post(()->{lastPrinterTestOk=false;lastPrinterTestMessage=lang.t("Printer test failed","فشل اختبار الطابعة");if((screen==Screen.SETTINGS||screen==Screen.PRINTER)&&printerStatusText!=null){printerStatusText.setText(printerStatusLabel());printerStatusText.setTextColor(Ui.RED_DARK);}if((screen==Screen.SETTINGS||screen==Screen.PRINTER)&&printerTestResult!=null){printerTestResult.setText(lastPrinterTestMessage);printerTestResult.setTextColor(Ui.RED_DARK);}});}finally{if(d!=null)d.close();}});
    }

    private String soundStatusLabel(){if(alarm==null)return lang.t("Unavailable","غير متوفر");int current=alarm.alarmVolume(),max=alarm.maxAlarmVolume();if(current<0||max<=0)return lang.t("Volume status unavailable","تعذر قراءة مستوى الصوت");if(current==0)return lang.t("MUTED — raise alarm volume","مكتوم — ارفع مستوى صوت التنبيه");int percent=Math.round(current*100f/max);if(percent<35)return lang.isArabic()?"منخفض: "+percent+"% — ارفع الصوت":"Low: "+percent+"% — raise volume";return lang.isArabic()?"جاهز — مستوى الصوت "+percent+"%":"Ready — volume "+percent+"%";}

    private void toggleSoundTest(){if(alarm==null)return;boolean requested=!alarm.isTestActive();boolean ok=alarm.setTestActive(requested);boolean playing=ok&&requested;lastSoundTestOk=ok&&(!requested||alarm.isAlarmAudible());lastSoundTestMessage=!ok?lang.t("Sound is unavailable on this device","الصوت غير متوفر على هذا الجهاز"):playing?(lastSoundTestOk?lang.t("Continuous alarm is playing","يعمل تنبيه الطلب المستمر"):soundStatusLabel()):lang.t("Sound test stopped","تم إيقاف اختبار الصوت");if(soundTestButton!=null){soundTestButton.setText(playing?lang.t("STOP SOUND TEST","إيقاف اختبار الصوت"):lang.t("START CONTINUOUS TEST","بدء اختبار مستمر"));soundTestButton.setBackground(playing?Ui.roundRect(Ui.RED_DARK,Ui.BUTTON_RADIUS,this):Ui.roundRect(Ui.DARK,Ui.BUTTON_RADIUS,this));}if(soundTestResult!=null){soundTestResult.setText(lastSoundTestMessage);soundTestResult.setTextColor(lastSoundTestOk?Ui.GREEN:playing?Ui.RED_DARK:Ui.MUTED);}}

    private void showPrinterSettingsPage(){
        toolbarTitle.setText(ct("nav.printer","Printer Settings","إعدادات الطابعة"));
        LinearLayout page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setPadding(Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_TOP_DP),Ui.dp(this,Ui.SCREEN_PAD_H_DP),Ui.dp(this,Ui.SCREEN_PAD_BOTTOM_DP));page.setLayoutDirection(lang.direction());page.setBackgroundColor(Ui.screenBg("printer"));content.addView(page,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(Ui.dp(this,18),Ui.dp(this,18),Ui.dp(this,18),Ui.dp(this,18));card.setBackground(Ui.roundRect(Ui.colorPath("components.printer.cardBg",Ui.SURFACE),Ui.CARD_RADIUS,this));card.setElevation(Ui.dp(this,Ui.numi("components.printer.cardElevationDp",1,0,16)));page.addView(card,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        TextView title=Ui.text(this,ct("printer.title","Built-in printer","الطابعة المدمجة"),Ui.PRINTER_TITLE_SP,Ui.TEXT,true);card.addView(title);
        printerStatusText=Ui.text(this,printerStatusLabel(),Ui.PRINTER_STATUS_SP,printer.isReady()?Ui.GREEN:Ui.RED_DARK,true);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);sp.topMargin=Ui.dp(this,10);card.addView(printerStatusText,sp);
        TextView help=Ui.text(this,ct("printer.help","This app uses the device's built-in Sunmi printer only.","يستخدم التطبيق الطابعة المدمجة في جهاز Sunmi فقط."),Ui.PRINTER_HELP_SP,Ui.MUTED,false);LinearLayout.LayoutParams hp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);hp.topMargin=Ui.dp(this,10);card.addView(help,hp);
        TextView test=Ui.primaryButton(this,lang.t("TEST PRINTER","اختبار الطابعة"));LinearLayout.LayoutParams tp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,Ui.PRINTER_TEST_BUTTON_HEIGHT_DP));tp.topMargin=Ui.dp(this,18);page.addView(test,tp);
        printerTestResult=Ui.text(this,"",14,Ui.MUTED,true);printerTestResult.setGravity(Gravity.CENTER);LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);rp.topMargin=Ui.dp(this,12);page.addView(printerTestResult,rp);
        test.setOnClickListener(v->runPrinterTest());
        addPrintReviewButton(page);
    }

    private String printerStatusLabel(){String s=printer.statusMessage();if(!lang.isArabic())return s;if("Ready".equals(s))return "جاهزة";if(s.contains("initializing"))return "جارٍ تهيئة الطابعة";if(s.contains("out of paper"))return "نفد ورق الطابعة";if(s.contains("overheating"))return "حرارة الطابعة مرتفعة";if(s.contains("cover is open"))return "غطاء الطابعة مفتوح";if(s.contains("not available")||s.contains("does not exist"))return "الطابعة المدمجة غير متوفرة";if(s.contains("hardware"))return "خلل في الطابعة";if(s.contains("service error"))return "خطأ في خدمة الطابعة";return "حالة الطابعة غير معروفة";}

    private boolean activityStarted, printReviewLoading;
    private AlertDialog printReviewDialog;

    private void addPrintReviewButton(LinearLayout parent){
        TextView review=Ui.secondaryButton(this,lang.t("Review unconfirmed receipts","مراجعة الإيصالات غير المؤكدة"));
        LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,56));
        params.topMargin=Ui.dp(this,8);
        parent.addView(review,params);
        review.setOnClickListener(v->showPrintReview(true));
    }

    private void dismissPrintReview(){
        printReviewLoading=false;
        if(printReviewDialog!=null)printReviewDialog.dismiss();
        printReviewDialog=null;
    }

    private boolean canShowPrintReview(){
        return activityStarted&&!isFinishing()&&!isDestroyed()&&repo.hasSession();
    }

    private void showPrintReview(boolean showEmptyResult){
        if(!canShowPrintReview()||printReviewLoading||printReviewDialog!=null)return;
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
            AlertDialog dialog=new AlertDialog.Builder(this).setTitle(lang.t("Check receipt #","تحقق من إيصال #")+job.optString("orderId"))
                .setMessage(lang.t("Printing could not be confirmed. Inspect the actual paper. Choose printed only if the COMPLETE receipt is present. Otherwise request one new copy; duplicates are possible.","لم يتم تأكيد الطباعة. افحص الورق فعلياً. اختر تمت الطباعة فقط إذا كان الإيصال كاملاً. وإلا اطلب نسخة جديدة؛ قد توجد نسخة مكررة."))
                .setNegativeButton(lang.t("Later","لاحقاً"),null)
                .setNeutralButton(lang.t("Print another copy","طباعة نسخة أخرى"),(d,w)->resolvePrintReview(job,"retry"))
                .setPositiveButton(lang.t("Complete receipt is present","الإيصال الكامل موجود"),(d,w)->resolvePrintReview(job,"printed")).create();
            printReviewDialog=dialog;
            dialog.setOnDismissListener(d->{if(printReviewDialog==dialog)printReviewDialog=null;});
            dialog.show();
        });
    }

    private void resolvePrintReview(JSONObject job,String decision){
        repo.reviewPrintJobs(job.optString("jobId"),job.optInt("attempts"),decision,(ok,error,ignored)->{
            if(!ok){if(canShowPrintReview())feedbackError(uiMessage(error));return;}
            OrderReceiverService.refreshIfRunning();
            if(canShowPrintReview()){
                feedbackSuccess(lang.t("Review recorded","تم حفظ المراجعة"));
                showPrintReview(false);
            }
        });
    }
    private void confirmLogout(){new AlertDialog.Builder(this).setTitle(lang.t("Sign out?","تسجيل الخروج؟")).setMessage(lang.t("This stops order receiving on this branch terminal until someone signs in again.","سيؤدي ذلك إلى إيقاف استقبال الطلبات على جهاز الفرع حتى يتم تسجيل الدخول مرة أخرى.")).setNegativeButton(lang.t("Keep Receiving","استمرار الاستقبال"),null).setPositiveButton(lang.t("Sign Out","خروج"),(d,w)->{alarm.setActive(false);alarm.setAttentionActive(false);if(orderNoticeDialog!=null){orderNoticeDialog.setOnDismissListener(null);orderNoticeDialog.dismiss();orderNoticeDialog=null;}app.stopOrderReceiver();repo.logout((ok,error)->showLogin(null));}).show();}

    @Override public void onBackPressed(){
        if(orderNoticeDialog!=null&&orderNoticeDialog.isShowing()){feedback(lang.t("Review the urgent order notice first.","راجع إشعار الطلب العاجل أولاً."));return;}
        if(drawerLayer!=null&&drawerLayer.getVisibility()==View.VISIBLE){closeDrawer();return;}
        if(repo.hasSession()&&screen!=Screen.HOME){showScreen(Screen.HOME);return;}
        if(terminalExitDialog!=null&&terminalExitDialog.isShowing())return;
        String message=repo.hasSession()?lang.t("This is the branch order-receiving screen. You can minimize it, and receiving will continue in the background.","هذه شاشة استقبال طلبات الفرع. يمكنك تصغيرها وسيستمر الاستقبال في الخلفية."):lang.t("Keep the branch app available for the next sign-in.","أبقِ تطبيق الفرع متاحاً لتسجيل الدخول التالي.");
        terminalExitDialog=new AlertDialog.Builder(this).setTitle(lang.t("Keep order receiving open","إبقاء استقبال الطلبات مفتوحاً")).setMessage(message).setNegativeButton(lang.t("Minimize","تصغير"),(d,w)->moveTaskToBack(true)).setPositiveButton(lang.t("KEEP OPEN","إبقاء مفتوحاً"),null).create();terminalExitDialog.setOnDismissListener(d->terminalExitDialog=null);terminalExitDialog.show();
    }

    private OrderModel currentOrder(String id){for(OrderModel o:repo.state().ordersForBranch(branch()))if(o.id.equals(id))return o;return null;}
    private void markDirtyScreens(Set<String> keys){
        boolean all=keys==null||keys.isEmpty();
        if(all||keys.contains("cc6_orders")){dirtyScreens.add(Screen.HOME);dirtyScreens.add(Screen.BRANCH_STATUS);dirtyScreens.add(Screen.HISTORY);}
        if(all||keys.contains("cc6_branch_load")){dirtyScreens.add(Screen.HOME);dirtyScreens.add(Screen.BRANCH_STATUS);dirtyScreens.add(Screen.AREAS);}
        if(all||keys.contains("cc6_avail")||keys.contains("cc74_menu")||keys.contains("cc76_categories")){dirtyScreens.add(Screen.HOME);dirtyScreens.add(Screen.AVAILABILITY);}
        if(all||keys.contains("cc6_modifier_avail")||keys.contains("cc74_item_mods")){dirtyScreens.add(Screen.MODIFIER_AVAILABILITY);}
        if(all||keys.contains("cc6_area_routes")||keys.contains("cc6_area_overrides")){dirtyScreens.add(Screen.AREAS);dirtyScreens.add(Screen.HOME);}
    }
    private void renderRelevant(Set<String> keys){
        if(content==null)return;
        boolean all=keys==null||keys.isEmpty();
        boolean orders=all||keys.contains("cc6_orders");
        boolean branchLoad=all||keys.contains("cc6_branch_load");
        boolean availability=all||keys.contains("cc6_avail")||keys.contains("cc74_menu")||keys.contains("cc76_categories");
        boolean modifiers=all||keys.contains("cc6_modifier_avail")||keys.contains("cc74_item_mods");
        boolean areas=all||branchLoad||keys.contains("cc6_area_routes")||keys.contains("cc6_area_overrides");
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
                if(orders)main.removeCallbacks(historyRefreshRunnable);
                if(orders)main.postDelayed(historyRefreshRunnable,180L);
            }else if((screen==Screen.SETTINGS||screen==Screen.PRINTER)&&printerStatusText!=null){
                printerStatusText.setText(printerStatusLabel());printerStatusText.setTextColor(printer.isReady()?Ui.GREEN:Ui.RED_DARK);
            }
            if(orders)scheduleAlarmAfterVisibleFrame();
        }catch(Throwable e){Log.e("CityCenterNative","Live render failed on "+screen,e);}
    }

    private final Runnable historyRefreshRunnable=()->{if(screen==Screen.HISTORY)renderHistoryItems();};

    private void scheduleAlarmAfterVisibleFrame(){if(alarm!=null){alarm.setActive(false);alarm.setAttentionActive(false);}OrderReceiverService.refreshIfRunning();}

    private void checkActionAlerts(){
        if(!serverSyncConfirmed||!repo.hasSession()||branch().isEmpty())return;
        if(orderNoticeDialog!=null&&orderNoticeDialog.isShowing()){OrderReceiverService.refreshIfRunning();return;}
        OrderModel target=null;String type="";
        List<OrderModel> rows=repo.state().ordersForBranch(branch());
        for(OrderModel o:rows)if(o.needsCancellationAck()){target=o;type="cancel";break;}
        if(target==null)for(OrderModel o:rows)if(o.hasPendingRevision()){target=o;type="revision";break;}
        if(target==null)for(OrderModel o:rows)if(o.hasPendingNoteNotice()){target=o;type="note";break;}
        if(target==null){orderNoticeKey="";orderNoticeType="";orderNoticeOrderId="";if(alarm!=null)alarm.setAttentionActive(false);return;}
        OrderReceiverService.refreshIfRunning();
        showActionAlert(target,type);
    }

    private void showActionAlert(OrderModel order,String type){
        if(orderNoticeDialog!=null&&orderNoticeDialog.isShowing())return;
        final String key=actionNoticeKey(order,type);orderNoticeKey=key;orderNoticeType=type;orderNoticeOrderId=order.id;
        if("revision".equals(type)){showRevisionActionAlert(order,key);return;}
        String title,message,button;
        if("cancel".equals(type)){
            title=lang.t("ORDER CANCELLED ","تم إلغاء الطلب ")+orderNoLabel(order);
            String detail=(order.cancelReason+(order.cancelDetails.isEmpty()?"":"\n"+order.cancelDetails)).trim();
            message=lang.t("This cancellation must be acknowledged by the branch.","يجب تأكيد استلام إشعار الإلغاء من الفرع.")+(detail.isEmpty()?"":"\n\n"+lang.display(detail));
            button=lang.t("ACKNOWLEDGE","تم الاطلاع");
        }else{
            title=lang.t("NEW ORDER NOTE ","ملاحظة جديدة للطلب ")+orderNoLabel(order);
            message=lang.t("A new or changed note was added to this order. Please acknowledge that you have read it.","تمت إضافة أو تعديل ملاحظة على هذا الطلب. يرجى تأكيد الاطلاع عليها.")+"\n\n"+lang.display(order.noteNoticeText());
            button=lang.t("ACKNOWLEDGE NOTE","تم الاطلاع");
        }
        LinearLayout noticeBody=new LinearLayout(this);noticeBody.setOrientation(LinearLayout.VERTICAL);noticeBody.setLayoutDirection(lang.direction());noticeBody.setPadding(Ui.dp(this,20),Ui.dp(this,18),Ui.dp(this,20),Ui.dp(this,10));
        TextView noticeTitle=Ui.text(this,title,22,Ui.TEXT,true);noticeTitle.setGravity(lang.isArabic()?Gravity.RIGHT:Gravity.LEFT);noticeTitle.setTextDirection(lang.isArabic()?View.TEXT_DIRECTION_RTL:View.TEXT_DIRECTION_LTR);noticeBody.addView(noticeTitle);
        String explanatory="cancel".equals(type)?lang.t("The branch must acknowledge this cancellation.","يجب على الفرع تأكيد الاطلاع على هذا الإلغاء."):lang.t("A note was added or updated. Read it before acknowledging.","تمت إضافة أو تحديث ملاحظة. اقرأها قبل تأكيد الاطلاع.");TextView intro=Ui.text(this,explanatory,13,Ui.MUTED,true);LinearLayout.LayoutParams ip=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ip.topMargin=Ui.dp(this,9);noticeBody.addView(intro,ip);
        String detailText="cancel".equals(type)?(order.cancelReason+(order.cancelDetails.isEmpty()?"":"\n"+order.cancelDetails)).trim():order.noteNoticeText();TextView detail=Ui.text(this,detailText.isEmpty()?lang.t("No additional details","لا توجد تفاصيل إضافية"):lang.display(detailText),16,Ui.TEXT,true);detail.setTextDirection(View.TEXT_DIRECTION_FIRST_STRONG);detail.setPadding(Ui.dp(this,14),Ui.dp(this,14),Ui.dp(this,14),Ui.dp(this,14));detail.setBackground(Ui.stroked("cancel".equals(type)?Ui.RED_SOFT:Ui.ORANGE_SOFT,"cancel".equals(type)?Ui.RED_LIGHT:Ui.ORANGE_LIGHT,Ui.CARD_RADIUS,1,this));LinearLayout.LayoutParams dp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);dp.topMargin=Ui.dp(this,12);noticeBody.addView(detail,dp);
        AlertDialog d=new AlertDialog.Builder(this).setView(noticeBody).setPositiveButton(button,null).create();
        d.setCancelable(false);d.setCanceledOnTouchOutside(false);orderNoticeDialog=d;
        bindOrderNoticeDismiss(d);
        d.setOnShowListener(x->{
            d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
                OrderModel latest=currentOrder(order.id);
                if(latest==null||!noticeStillPending(latest,type)||!key.equals(actionNoticeKey(latest,type))){feedbackError(lang.t("This notice changed. Showing the latest version.","تم تحديث هذا الإشعار. سيتم عرض النسخة الأحدث."));d.dismiss();return;}
                v.setEnabled(false);
                NativeRepository.OrderCallback cb=(ok,error,updated)->{
                    v.setEnabled(true);
                    if(!ok){feedbackError(error);return;}
                    if(alarm!=null)alarm.setAttentionActive(false);
                    d.dismiss();
                    renderRelevant(java.util.Collections.singleton("cc6_orders"));
                    if("note".equals(type)&&updated!=null&& !"waiting".equals(updated.status)){OrderReceiverService.refreshIfRunning();feedback(lang.t("Note acknowledged — updated receipt queued","تم تأكيد الملاحظة — أُضيف الإيصال المحدث للطباعة"));}
                    else if("note".equals(type))feedbackSuccess(lang.t("Note acknowledged. It will print when the order is accepted.","تم تأكيد الاطلاع. ستُطبع الملاحظة عند قبول الطلب."));
                };
                if("cancel".equals(type))repo.acknowledgeCancellation(latest,cb);else repo.acknowledgeNote(latest,cb);
            });
        });
        d.show();d.getButton(AlertDialog.BUTTON_POSITIVE).setTextColor(Ui.ON_STRONG);d.getButton(AlertDialog.BUTTON_POSITIVE).setBackground(Ui.roundRect("cancel".equals(type)?Ui.RED_DARK:Ui.GREEN,8,this));d.getButton(AlertDialog.BUTTON_POSITIVE).setPadding(Ui.dp(this,18),0,Ui.dp(this,18),0);
    }

    private void showRevisionActionAlert(OrderModel order,String key){
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(false);scroll.setBackgroundColor(Ui.SURFACE);
        LinearLayout body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setLayoutDirection(lang.direction());body.setPadding(Ui.dp(this,18),Ui.dp(this,18),Ui.dp(this,18),Ui.dp(this,8));scroll.addView(body,new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        TextView title=Ui.text(this,lang.t("ORDER MODIFICATION #","تعديل على الطلب #")+safeOrderNo(order),22,Ui.TEXT,true);title.setGravity(lang.isArabic()?Gravity.RIGHT:Gravity.LEFT);body.addView(title);
        TextView intro=Ui.text(this,lang.t("Review exactly what changed before approving.","راجع التغييرات بالتفصيل قبل اعتماد التعديل."),13,Ui.WARNING_TEXT,true);intro.setPadding(Ui.dp(this,11),Ui.dp(this,9),Ui.dp(this,11),Ui.dp(this,9));intro.setBackground(Ui.stroked(Ui.ORANGE_SOFT,Ui.ORANGE_LIGHT,10,1,this));LinearLayout.LayoutParams ip=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);ip.topMargin=Ui.dp(this,10);body.addView(intro,ip);
        String by=order.revision==null?"":order.revision.optString("by","").trim(),at=order.revision==null?"":order.revision.optString("at","").trim();String meta=(by.isEmpty()?"":by)+(by.isEmpty()||at.isEmpty()?"":" · ")+(at.isEmpty()?"":at);
        if(!meta.isEmpty()){TextView m=Ui.text(this,lang.display(meta),11,Ui.MUTED,false);LinearLayout.LayoutParams mp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);mp.topMargin=Ui.dp(this,7);body.addView(m,mp);}

        List<RevisionDiff.Change> changes=RevisionDiff.between(order);String section="";
        for(RevisionDiff.Change change:changes){
            if(!section.equals(change.section)){section=change.section;TextView heading=Ui.text(this,"items".equals(section)?lang.t("ITEM CHANGES","تغييرات المواد"):lang.t("ORDER CHANGES","تغييرات الطلب"),12,Ui.MUTED,true);LinearLayout.LayoutParams hp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT);hp.topMargin=Ui.dp(this,16);hp.bottomMargin=Ui.dp(this,6);body.addView(heading,hp);}
            addRevisionChangeRow(body,change);
        }

        AlertDialog d=new AlertDialog.Builder(this).setView(scroll).setNegativeButton(lang.t("REJECT MODIFICATION","رفض التعديل"),null).setPositiveButton(lang.t("APPROVE CHANGES","اعتماد التعديل"),null).create();
        d.setCancelable(false);d.setCanceledOnTouchOutside(false);orderNoticeDialog=d;bindOrderNoticeDismiss(d);
        d.setOnShowListener(x->{
            TextView approve=d.getButton(AlertDialog.BUTTON_POSITIVE);approve.setTextColor(Ui.ON_STRONG);approve.setBackground(Ui.roundRect(Ui.ORANGE_DARK,8,this));approve.setPadding(Ui.dp(this,18),0,Ui.dp(this,18),0);
            TextView reject=d.getButton(AlertDialog.BUTTON_NEGATIVE);reject.setTextColor(Ui.RED_DARK);reject.setOnClickListener(v->{OrderModel latest=currentOrder(order.id);String latestKey=latest==null?"":actionNoticeKey(latest,"revision");if(latest==null||!latest.hasPendingRevision()||!key.equals(latestKey)){feedbackError(lang.t("This modification changed. Review the latest version.","تم تحديث التعديل. راجع النسخة الأحدث."));d.dismiss();return;}showModificationRejectionDialog(latest,key,d);});
            approve.setOnClickListener(v->{
                OrderModel latest=currentOrder(order.id);String latestKey=latest==null?"":actionNoticeKey(latest,"revision");
                if(latest==null||!latest.hasPendingRevision()||!key.equals(latestKey)){feedbackError(lang.t("This revision changed. Review the latest changes before approving.","تم تحديث التعديل. راجع التغييرات الجديدة قبل الاعتماد."));d.dismiss();return;}
                v.setEnabled(false);repo.acknowledgeRevision(latest,(ok,error,updated)->{
                    v.setEnabled(true);if(!ok){feedbackError(error);reconcileOpenOrderNotice();return;}
                    if(alarm!=null)alarm.setAttentionActive(false);d.dismiss();renderRelevant(java.util.Collections.singleton("cc6_orders"));
                    if(updated!=null&&!"waiting".equals(updated.status)){OrderReceiverService.refreshIfRunning();feedback(lang.t("Modification approved — updated receipt queued","تم اعتماد التعديل — أُضيف الإيصال المحدث للطباعة"));}
                    else feedbackSuccess(lang.t("Changes approved. The order will print when accepted.","تم اعتماد التعديل. ستتم الطباعة عند قبول الطلب."));
                });
            });
        });
        d.show();
    }

    private void showModificationRejectionDialog(OrderModel order,String key,AlertDialog revisionDialog){
        String[][] defaults={{"item-unavailable","Requested item is unavailable","المادة المطلوبة غير متوفرة"},{"modifier-unavailable","Requested modifier is unavailable","الإضافة المطلوبة غير متوفرة"},{"preparation-started","Preparation already started","بدأ تحضير الطلب بالفعل"},{"branch-cannot-apply","Branch cannot apply this change","لا يستطيع الفرع تنفيذ هذا التعديل"}};
        List<OutcomeReason> reasons=configuredOutcomeReasons("modificationRejectionReasons",defaults);if(reasons.isEmpty()){feedbackError(lang.t("No active modification rejection reason is configured. Ask an administrator.","لا يوجد سبب نشط لرفض التعديل. اطلب من مسؤول النظام إضافة سبب."));return;}
        LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);box.setLayoutDirection(lang.direction());box.setPadding(Ui.dp(this,18),Ui.dp(this,12),Ui.dp(this,18),Ui.dp(this,8));TextView help=Ui.text(this,lang.t("Choose one modification rejection reason","اختر سبب رفض التعديل"),14,Ui.MUTED,true);box.addView(help);android.widget.Spinner spinner=reasonSpinner(reasons);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,Ui.dp(this,56));sp.topMargin=Ui.dp(this,8);box.addView(spinner,sp);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle(lang.t("Reject modification ","رفض تعديل الطلب ")+orderNoLabel(order)).setView(box).setNegativeButton(lang.t("Back","رجوع"),null).setPositiveButton(lang.t("Reject Modification","رفض التعديل"),null).create();
        dialog.setOnShowListener(x->{dialog.getButton(AlertDialog.BUTTON_POSITIVE).setTextColor(Ui.RED_DARK);dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{OrderModel latest=currentOrder(order.id);String latestKey=latest==null?"":actionNoticeKey(latest,"revision");if(latest==null||!latest.hasPendingRevision()||!key.equals(latestKey)){feedbackError(lang.t("This modification changed. Review the latest version.","تم تحديث التعديل. راجع النسخة الأحدث."));dialog.dismiss();revisionDialog.dismiss();return;}int position=spinner.getSelectedItemPosition();if(position<0||position>=reasons.size())return;OutcomeReason reason=reasons.get(position);v.setEnabled(false);repo.rejectRevision(latest,reason.id,reason.label,(ok,error,updated)->{v.setEnabled(true);if(!ok){feedbackError(error);reconcileOpenOrderNotice();return;}if(alarm!=null)alarm.setAttentionActive(false);dialog.dismiss();revisionDialog.dismiss();renderRelevant(java.util.Collections.singleton("cc6_orders"));feedbackSuccess(lang.t("Modification rejected. The accepted order was not changed.","تم رفض التعديل ولم يتغير الطلب المقبول."));});});});
        dialog.show();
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

    private void bindOrderNoticeDismiss(AlertDialog dialog){
        dialog.setOnDismissListener(x->{if(orderNoticeDialog==dialog){orderNoticeDialog=null;orderNoticeKey="";orderNoticeType="";orderNoticeOrderId="";}main.postDelayed(this::checkActionAlerts,120L);});
    }

    private void reconcileOpenOrderNotice(){
        AlertDialog dialog=orderNoticeDialog;if(dialog==null||!dialog.isShowing()||orderNoticeOrderId.isEmpty()||orderNoticeType.isEmpty())return;
        OrderModel latest=currentOrder(orderNoticeOrderId);String latestKey=latest==null?"":actionNoticeKey(latest,orderNoticeType);
        if(latest==null||!noticeStillPending(latest,orderNoticeType)||!orderNoticeKey.equals(latestKey)){if(alarm!=null)alarm.setAttentionActive(false);dialog.dismiss();}
    }

    @Override public void onStateChanged(Set<String> keys){if(keys!=null&&keys.contains("print_review")&&repo.needsPrintReview())showPrintReview(false);markDirtyScreens(keys);renderRelevant(keys);dirtyScreens.remove(screen);if(keys==null||keys.contains("cc6_orders")){reconcileOpenOrderNotice();checkActionAlerts();}}
    @Override public void onConnectionChanged(boolean online,String message){
        if(online)serverSyncConfirmed=true;
        boolean changed=!hasConnectionState||lastConnectionOnline!=online;
        hasConnectionState=true;lastConnectionOnline=online;
        if(connectionChip!=null){String label=online?lang.t("STAGING","تجريبي"):lang.t("OFFLINE","غير متصل")+" · "+DisplayFormat.lastSync(repo.lastSuccessfulSyncMs(),lang.isArabic());connectionChip.setText(DisplayFormat.englishDigits(label));connectionChip.setTextColor(online?Ui.GREEN:Ui.RED_DARK);connectionChip.setBackground(Ui.roundRect(online?Ui.GREEN_SOFT:Ui.RED_SOFT,999,this));}
        if(changed){if(screen==Screen.HOME)renderHomeBranchStatus();if(screen==Screen.BRANCH_STATUS)renderBranchStatusPage();}
        if(online)checkActionAlerts();
    }
    @Override public void onBranchDeviceHealthChanged(boolean online){
        if(screen==Screen.HOME)renderHomeBranchStatus();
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

    private final Runnable tickRunnable=new Runnable(){@Override public void run(){try{if(screen==Screen.HOME)updateHomeTimers();else if(screen==Screen.SETTINGS&&diagnosticsText!=null&&System.currentTimeMillis()-lastDiagnosticsRenderMs>=5_000L)updateDiagnosticsText();}catch(Throwable e){Log.e("CityCenterNative","UI tick failed",e);}main.postDelayed(this,1000L);}};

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
