package com.citycentercallcenter;

import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Runtime UI design system.
 *
 * v47 deliberately keeps almost every visual knob in cloud JSON.  The app has safe native defaults,
 * but colors, scales, dimensions, typography, component sizes, visibility and drawer ordering can be
 * changed without shipping another APK.  Hardware integrations and genuinely new app behavior remain native.
 */
final class Ui {
    private static JSONObject CONFIG = new JSONObject();

    // Global palette.
    static int BG, SURFACE, SURFACE_ALT, TEXT, MUTED, LINE, LINE_STRONG, SECONDARY;
    static int RED, RED_DARK, RED_SOFT, RED_LIGHT, GREEN, GREEN_DARK, GREEN_SOFT, GREEN_LIGHT;
    static int ORANGE, ORANGE_DARK, ORANGE_SOFT, ORANGE_LIGHT, WARNING_TEXT, YELLOW, YELLOW_LIGHT;
    static int SLATE, BLUE, BLUE_SOFT, DARK, ON_STRONG;

    // Global scales and shared geometry. These affect the whole app, including hard-coded legacy dp/sp values.
    static float GLOBAL_DP_SCALE, TEXT_SCALE;
    static float CARD_RADIUS, BUTTON_RADIUS;
    static int CARD_ELEVATION_DP, CARD_BORDER_WIDTH;
    static int CARD_BORDER_COLOR;
    static int BUTTON_HEIGHT_DP, COMPACT_BUTTON_HEIGHT_DP, BUTTON_PAD_H_DP, BUTTON_PAD_V_DP, BUTTON_ELEVATION_DP;
    static float BUTTON_TEXT_SIZE_SP;
    static int BUTTON_PRIMARY_BG, BUTTON_PRIMARY_FG, BUTTON_SECONDARY_BG, BUTTON_SECONDARY_FG;
    static int BUTTON_OUTLINE_BG, BUTTON_OUTLINE_FG, BUTTON_OUTLINE_BORDER;
    static int BUTTON_DANGER_BG, BUTTON_DANGER_FG, BUTTON_DANGER_BORDER;
    static int BUTTON_WARNING_BG, BUTTON_WARNING_FG, BUTTON_WARNING_BORDER;
    static int BUTTON_SUCCESS_BG, BUTTON_SUCCESS_FG, BUTTON_SUCCESS_BORDER;
    static int INPUT_HEIGHT_DP, INPUT_PAD_H_DP, INPUT_BORDER_WIDTH;
    static float INPUT_TEXT_SIZE_SP;
    static int TOOLBAR_HEIGHT_DP, TOOLBAR_PAD_H_DP, TOOLBAR_MENU_SIZE_DP, TOOLBAR_ELEVATION_DP;
    static float TOOLBAR_TITLE_SIZE_SP, CONNECTION_TEXT_SIZE_SP;
    static int DRAWER_WIDTH_DP, DRAWER_PAD_H_DP, DRAWER_PAD_TOP_DP, DRAWER_ITEM_HEIGHT_DP, DRAWER_LOGO_HEIGHT_DP;
    static int SCREEN_PAD_H_DP, SCREEN_PAD_TOP_DP, SCREEN_PAD_BOTTOM_DP;
    static int TAB_HEIGHT_DP, TAB_GAP_DP, TAB_INSET_DP;
    static float TAB_TEXT_SIZE_SP;
    static int TAB_CONTAINER_BG, TAB_ACTIVE_BG, TAB_ACTIVE_TEXT, TAB_INACTIVE_TEXT;

    // Visibility / feature presentation toggles.
    static boolean SHOW_HOME_BRANCH_STATUS, SHOW_HOME_SCHEDULED_TAB, SHOW_AVAILABILITY_SUMMARY, SHOW_HOME_AVAIL_ALERT;
    static boolean SHOW_HISTORY_SEARCH, SHOW_HISTORY_DATE_FILTER, SHOW_PRINTER_PAGE, SHOW_DRAWER_LOGO;

    // Home branch-status card.
    static int STATUS_READY_BG, STATUS_READY_BORDER, STATUS_BUSY_BG, STATUS_BUSY_BORDER;
    static int STATUS_OFFLINE_BG, STATUS_OFFLINE_BORDER, STATUS_DELAY_BG, STATUS_DELAY_BORDER, STATUS_BUSY_DELAY_BORDER;
    static int HOME_STATUS_RADIUS_DP, HOME_STATUS_BORDER_WIDTH, HOME_STATUS_ELEVATION_DP;
    static int HOME_STATUS_PAD_H_DP, HOME_STATUS_PAD_V_DP, HOME_STATUS_TOP_HEIGHT_DP, HOME_STATUS_STATS_HEIGHT_DP;
    static int HOME_STATUS_LABEL_HEIGHT_DP, HOME_STATUS_VALUE_HEIGHT_DP, HOME_STATUS_LABEL_VALUE_GAP_DP;
    static float HOME_STATUS_TITLE_SP, HOME_STATUS_INDICATOR_SP, HOME_STATUS_LABEL_SP, HOME_STATUS_VALUE_SP;
    static int HOME_AVAIL_ALERT_BG, HOME_AVAIL_ALERT_BORDER, HOME_AVAIL_ALERT_TEXT, HOME_AVAIL_ALERT_COUNT_BG, HOME_AVAIL_ALERT_COUNT_TEXT;
    static int HOME_AVAIL_ALERT_HEIGHT_DP, HOME_AVAIL_ALERT_MARGIN_TOP_DP, HOME_AVAIL_ALERT_PAD_H_DP, HOME_AVAIL_ALERT_RADIUS_DP, HOME_AVAIL_ALERT_BORDER_WIDTH;
    static int HOME_AVAIL_ALERT_COUNT_WIDTH_DP, HOME_AVAIL_ALERT_COUNT_HEIGHT_DP;
    static float HOME_AVAIL_ALERT_TEXT_SP, HOME_AVAIL_ALERT_COUNT_SP;

    // Shared order-card controls.
    static int ORDER_CARD_PAD_H_DP, ORDER_CARD_PAD_TOP_DP, ORDER_CARD_PAD_BOTTOM_DP, ORDER_CARD_ELEVATION_DP;
    static int ORDER_CARD_MARGIN_H_DP, ORDER_CARD_MARGIN_TOP_DP, ORDER_CARD_MARGIN_BOTTOM_DP;
    static float ORDER_NO_SP, ORDER_CUSTOMER_SP, ORDER_META_SP, ORDER_ITEMS_SP, ORDER_STATUS_SP;
    static int ORDER_STATUS_PAD_H_DP, ORDER_STATUS_PAD_V_DP;
    static int ORDER_ACTION_HEIGHT_DP, ORDER_PRINT_WIDTH_DP;
    static boolean SHOW_ORDER_PREVIEW_ITEMS, SHOW_ORDER_TIMER, SHOW_ORDER_CUSTOMER;

    // Branch page controls.
    static int BRANCH_SUMMARY_BG, BRANCH_SUMMARY_PAD_H_DP, BRANCH_SUMMARY_PAD_V_DP, BRANCH_SUMMARY_ELEVATION_DP;
    static float BRANCH_SUMMARY_STATUS_SP, BRANCH_SUMMARY_META_SP;
    static int BRANCH_BUSY_BUTTON_HEIGHT_DP, BRANCH_DELAY_BUTTON_HEIGHT_DP;

    // Delay cancel.
    static int DELAY_CANCEL_BG, DELAY_CANCEL_BORDER, DELAY_CANCEL_TEXT, DELAY_CANCEL_BORDER_WIDTH;
    static int DELAY_CANCEL_HEIGHT_DP, DELAY_CANCEL_ELEVATION_DP;
    static float DELAY_CANCEL_TEXT_SIZE_SP;

    // Availability page.
    static int AVAIL_SUMMARY_AVAILABLE_BG, AVAIL_SUMMARY_UNAVAILABLE_BG, AVAIL_SUMMARY_HEIGHT_DP;
    static int AVAIL_CATEGORY_HEIGHT_DP, AVAIL_ITEM_HEIGHT_DP, AVAIL_CATEGORY_ELEVATION_DP;
    static float AVAIL_CATEGORY_TEXT_SP, AVAIL_ITEM_TEXT_SP, AVAIL_BADGE_TEXT_SP;
    static int AVAIL_BADGE_BG, AVAIL_BADGE_WIDTH_DP, AVAIL_BADGE_HEIGHT_DP;
    static int AVAIL_SWITCH_WIDTH_DP, AVAIL_SWITCH_HEIGHT_DP, AVAIL_SWITCH_KNOB_DP;
    static int AVAIL_SWITCH_ON_BG, AVAIL_SWITCH_OFF_BG;

    // History page.
    static int HISTORY_SEARCH_HEIGHT_DP, HISTORY_DATE_HEIGHT_DP, HISTORY_DATE_CLEAR_WIDTH_DP, HISTORY_TAB_HEIGHT_DP;
    static int HISTORY_CARD_PAD_H_DP, HISTORY_CARD_PAD_TOP_DP, HISTORY_CARD_PAD_BOTTOM_DP, HISTORY_CARD_ELEVATION_DP;
    static float HISTORY_ORDER_NO_SP, HISTORY_CUSTOMER_SP, HISTORY_META_SP, HISTORY_TOTAL_SP;
    static int HISTORY_STATUS_DELIVERED_BG, HISTORY_STATUS_DELIVERED_TEXT, HISTORY_STATUS_DELIVERED_BORDER;
    static int HISTORY_STATUS_CANCELLED_BG, HISTORY_STATUS_CANCELLED_TEXT, HISTORY_STATUS_CANCELLED_BORDER;
    static int HISTORY_STATUS_BORDER_WIDTH, HISTORY_STATUS_MIN_WIDTH_DP, HISTORY_STATUS_MIN_HEIGHT_DP;
    static int HISTORY_STATUS_PAD_H_DP, HISTORY_STATUS_PAD_V_DP, HISTORY_STATUS_ELEVATION_DP;
    static float HISTORY_STATUS_TEXT_SIZE_SP;

    // Printer page.
    static float PRINTER_TITLE_SP, PRINTER_STATUS_SP, PRINTER_HELP_SP;
    static int PRINTER_TEST_BUTTON_HEIGHT_DP;

    // Full-screen order details dialog.
    static int DIALOG_PAD_H_DP, DIALOG_PAD_TOP_DP, DIALOG_PAD_BOTTOM_DP, DIALOG_CLOSE_SIZE_DP;
    static float DIALOG_ORDER_NO_SP, DIALOG_CUSTOMER_SP, DIALOG_META_SP, DIALOG_TOTAL_SP, DIALOG_SECTION_SP;
    static int DIALOG_ACTION_HEIGHT_DP, DIALOG_PRINT_WIDTH_DP, DIALOG_REJECT_WIDTH_DP;

    static { resetDefaults(); }
    private Ui() {}

    static synchronized void resetDefaults() {
        CONFIG = new JSONObject();
        BG = Color.rgb(245,246,248); SURFACE=Color.WHITE; SURFACE_ALT=Color.rgb(249,250,251);
        TEXT=Color.rgb(17,24,39); MUTED=Color.rgb(107,114,128); LINE=Color.rgb(229,231,235);
        LINE_STRONG=Color.rgb(203,213,225); SECONDARY=Color.rgb(243,244,246);
        RED=Color.rgb(229,28,42); RED_DARK=Color.rgb(185,28,28); RED_SOFT=Color.rgb(255,241,242); RED_LIGHT=Color.rgb(252,165,165);
        GREEN=Color.rgb(22,163,74); GREEN_DARK=Color.rgb(21,128,61); GREEN_SOFT=Color.rgb(236,253,245); GREEN_LIGHT=Color.rgb(134,239,172);
        ORANGE=Color.rgb(234,88,12); ORANGE_DARK=Color.rgb(194,65,12); ORANGE_SOFT=Color.rgb(255,247,237); ORANGE_LIGHT=Color.rgb(254,215,170);
        WARNING_TEXT=Color.rgb(146,64,14); YELLOW=Color.rgb(253,224,71); YELLOW_LIGHT=Color.rgb(253,230,138);
        SLATE=Color.rgb(148,163,184); BLUE=Color.rgb(37,99,235); BLUE_SOFT=Color.rgb(239,246,255); DARK=Color.rgb(22,26,34); ON_STRONG=Color.WHITE;

        GLOBAL_DP_SCALE=1f; TEXT_SCALE=1f; CARD_RADIUS=16f; BUTTON_RADIUS=12f;
        CARD_ELEVATION_DP=1; CARD_BORDER_WIDTH=0; CARD_BORDER_COLOR=LINE;
        BUTTON_HEIGHT_DP=48; COMPACT_BUTTON_HEIGHT_DP=46; BUTTON_PAD_H_DP=14; BUTTON_PAD_V_DP=10; BUTTON_ELEVATION_DP=0; BUTTON_TEXT_SIZE_SP=13f;
        BUTTON_PRIMARY_BG=DARK;BUTTON_PRIMARY_FG=ON_STRONG;BUTTON_SECONDARY_BG=SECONDARY;BUTTON_SECONDARY_FG=TEXT;
        BUTTON_OUTLINE_BG=SURFACE;BUTTON_OUTLINE_FG=TEXT;BUTTON_OUTLINE_BORDER=LINE_STRONG;
        BUTTON_DANGER_BG=RED;BUTTON_DANGER_FG=ON_STRONG;BUTTON_DANGER_BORDER=RED_DARK;
        BUTTON_WARNING_BG=ORANGE;BUTTON_WARNING_FG=ON_STRONG;BUTTON_WARNING_BORDER=ORANGE_DARK;
        BUTTON_SUCCESS_BG=GREEN;BUTTON_SUCCESS_FG=ON_STRONG;BUTTON_SUCCESS_BORDER=GREEN_DARK;
        INPUT_HEIGHT_DP=54; INPUT_PAD_H_DP=14; INPUT_BORDER_WIDTH=1; INPUT_TEXT_SIZE_SP=16f;
        TOOLBAR_HEIGHT_DP=56; TOOLBAR_PAD_H_DP=10; TOOLBAR_MENU_SIZE_DP=46; TOOLBAR_ELEVATION_DP=1; TOOLBAR_TITLE_SIZE_SP=19f; CONNECTION_TEXT_SIZE_SP=10f;
        DRAWER_WIDTH_DP=320; DRAWER_PAD_H_DP=18; DRAWER_PAD_TOP_DP=22; DRAWER_ITEM_HEIGHT_DP=52; DRAWER_LOGO_HEIGHT_DP=92;
        SCREEN_PAD_H_DP=14; SCREEN_PAD_TOP_DP=12; SCREEN_PAD_BOTTOM_DP=24;
        TAB_HEIGHT_DP=48; TAB_GAP_DP=4; TAB_INSET_DP=3; TAB_TEXT_SIZE_SP=13f;TAB_CONTAINER_BG=LINE;TAB_ACTIVE_BG=DARK;TAB_ACTIVE_TEXT=ON_STRONG;TAB_INACTIVE_TEXT=MUTED;

        SHOW_HOME_BRANCH_STATUS=true; SHOW_HOME_SCHEDULED_TAB=true; SHOW_AVAILABILITY_SUMMARY=true; SHOW_HOME_AVAIL_ALERT=true;
        SHOW_HISTORY_SEARCH=true; SHOW_HISTORY_DATE_FILTER=true; SHOW_PRINTER_PAGE=true; SHOW_DRAWER_LOGO=true;

        STATUS_READY_BG=GREEN; STATUS_READY_BORDER=GREEN_LIGHT; STATUS_BUSY_BG=RED; STATUS_BUSY_BORDER=RED_LIGHT;
        STATUS_OFFLINE_BG=ORANGE; STATUS_OFFLINE_BORDER=ORANGE_LIGHT; STATUS_DELAY_BG=GREEN; STATUS_DELAY_BORDER=YELLOW; STATUS_BUSY_DELAY_BORDER=YELLOW;
        HOME_STATUS_RADIUS_DP=18; HOME_STATUS_BORDER_WIDTH=0; HOME_STATUS_ELEVATION_DP=3;
        HOME_STATUS_PAD_H_DP=15; HOME_STATUS_PAD_V_DP=10; HOME_STATUS_TOP_HEIGHT_DP=32; HOME_STATUS_STATS_HEIGHT_DP=56;
        HOME_STATUS_LABEL_HEIGHT_DP=22; HOME_STATUS_VALUE_HEIGHT_DP=32; HOME_STATUS_LABEL_VALUE_GAP_DP=1;
        HOME_STATUS_TITLE_SP=15f; HOME_STATUS_INDICATOR_SP=11f; HOME_STATUS_LABEL_SP=11f; HOME_STATUS_VALUE_SP=18f;
        HOME_AVAIL_ALERT_BG=RED_SOFT; HOME_AVAIL_ALERT_BORDER=RED_DARK; HOME_AVAIL_ALERT_TEXT=RED_DARK; HOME_AVAIL_ALERT_COUNT_BG=RED_DARK; HOME_AVAIL_ALERT_COUNT_TEXT=ON_STRONG;
        HOME_AVAIL_ALERT_HEIGHT_DP=46; HOME_AVAIL_ALERT_MARGIN_TOP_DP=9; HOME_AVAIL_ALERT_PAD_H_DP=12; HOME_AVAIL_ALERT_RADIUS_DP=12; HOME_AVAIL_ALERT_BORDER_WIDTH=2;
        HOME_AVAIL_ALERT_COUNT_WIDTH_DP=38; HOME_AVAIL_ALERT_COUNT_HEIGHT_DP=30; HOME_AVAIL_ALERT_TEXT_SP=13f; HOME_AVAIL_ALERT_COUNT_SP=14f;

        ORDER_CARD_PAD_H_DP=16; ORDER_CARD_PAD_TOP_DP=15; ORDER_CARD_PAD_BOTTOM_DP=14; ORDER_CARD_ELEVATION_DP=1;
        ORDER_CARD_MARGIN_H_DP=12; ORDER_CARD_MARGIN_TOP_DP=5; ORDER_CARD_MARGIN_BOTTOM_DP=7;
        ORDER_NO_SP=22f; ORDER_CUSTOMER_SP=17f; ORDER_META_SP=12f; ORDER_ITEMS_SP=13.5f; ORDER_STATUS_SP=12f;
        ORDER_STATUS_PAD_H_DP=10; ORDER_STATUS_PAD_V_DP=6; ORDER_ACTION_HEIGHT_DP=48; ORDER_PRINT_WIDTH_DP=86;
        SHOW_ORDER_PREVIEW_ITEMS=true; SHOW_ORDER_TIMER=true; SHOW_ORDER_CUSTOMER=true;

        BRANCH_SUMMARY_BG=DARK; BRANCH_SUMMARY_PAD_H_DP=16; BRANCH_SUMMARY_PAD_V_DP=15; BRANCH_SUMMARY_ELEVATION_DP=2;
        BRANCH_SUMMARY_STATUS_SP=21f; BRANCH_SUMMARY_META_SP=13f; BRANCH_BUSY_BUTTON_HEIGHT_DP=54; BRANCH_DELAY_BUTTON_HEIGHT_DP=52;

        DELAY_CANCEL_BG=RED; DELAY_CANCEL_BORDER=RED_DARK; DELAY_CANCEL_TEXT=Color.WHITE; DELAY_CANCEL_BORDER_WIDTH=3;
        DELAY_CANCEL_HEIGHT_DP=60; DELAY_CANCEL_TEXT_SIZE_SP=14f; DELAY_CANCEL_ELEVATION_DP=6;

        AVAIL_SUMMARY_AVAILABLE_BG=GREEN; AVAIL_SUMMARY_UNAVAILABLE_BG=ORANGE; AVAIL_SUMMARY_HEIGHT_DP=64;
        AVAIL_CATEGORY_HEIGHT_DP=66; AVAIL_ITEM_HEIGHT_DP=62; AVAIL_CATEGORY_ELEVATION_DP=1;
        AVAIL_CATEGORY_TEXT_SP=17f; AVAIL_ITEM_TEXT_SP=16f; AVAIL_BADGE_TEXT_SP=13f;
        AVAIL_BADGE_BG=ORANGE; AVAIL_BADGE_WIDTH_DP=34; AVAIL_BADGE_HEIGHT_DP=30;
        AVAIL_SWITCH_WIDTH_DP=58; AVAIL_SWITCH_HEIGHT_DP=34; AVAIL_SWITCH_KNOB_DP=28; AVAIL_SWITCH_ON_BG=GREEN; AVAIL_SWITCH_OFF_BG=SLATE;

        HISTORY_SEARCH_HEIGHT_DP=50; HISTORY_DATE_HEIGHT_DP=46; HISTORY_DATE_CLEAR_WIDTH_DP=112; HISTORY_TAB_HEIGHT_DP=48;
        HISTORY_CARD_PAD_H_DP=15; HISTORY_CARD_PAD_TOP_DP=13; HISTORY_CARD_PAD_BOTTOM_DP=13; HISTORY_CARD_ELEVATION_DP=1;
        HISTORY_ORDER_NO_SP=20f; HISTORY_CUSTOMER_SP=16f; HISTORY_META_SP=12f; HISTORY_TOTAL_SP=16f;
        HISTORY_STATUS_DELIVERED_BG=GREEN_DARK; HISTORY_STATUS_DELIVERED_TEXT=Color.WHITE; HISTORY_STATUS_DELIVERED_BORDER=GREEN_LIGHT;
        HISTORY_STATUS_CANCELLED_BG=RED_DARK; HISTORY_STATUS_CANCELLED_TEXT=Color.WHITE; HISTORY_STATUS_CANCELLED_BORDER=RED_LIGHT;
        HISTORY_STATUS_BORDER_WIDTH=1; HISTORY_STATUS_MIN_WIDTH_DP=96; HISTORY_STATUS_MIN_HEIGHT_DP=38;
        HISTORY_STATUS_PAD_H_DP=12; HISTORY_STATUS_PAD_V_DP=7; HISTORY_STATUS_TEXT_SIZE_SP=13f; HISTORY_STATUS_ELEVATION_DP=2;

        PRINTER_TITLE_SP=16f; PRINTER_STATUS_SP=20f; PRINTER_HELP_SP=13f; PRINTER_TEST_BUTTON_HEIGHT_DP=54;
        DIALOG_PAD_H_DP=18; DIALOG_PAD_TOP_DP=16; DIALOG_PAD_BOTTOM_DP=18; DIALOG_CLOSE_SIZE_DP=46;
        DIALOG_ORDER_NO_SP=28f; DIALOG_CUSTOMER_SP=21f; DIALOG_META_SP=13f; DIALOG_TOTAL_SP=23f; DIALOG_SECTION_SP=13f;
        DIALOG_ACTION_HEIGHT_DP=50; DIALOG_PRINT_WIDTH_DP=92; DIALOG_REJECT_WIDTH_DP=84;
    }

    static synchronized boolean applyConfig(String raw) {
        if(raw==null||raw.trim().isEmpty()){resetDefaults();return false;}
        try{return applyConfig(new JSONObject(raw));}catch(Exception e){resetDefaults();return false;}
    }

    static synchronized boolean applyConfig(JSONObject root) {
        resetDefaults();
        if(root==null||root.optInt("schemaVersion",0)<1)return false;
        CONFIG=root;

        JSONObject t=root.optJSONObject("theme");
        if(t!=null){
            BG=color(t,"bg",BG);SURFACE=color(t,"surface",SURFACE);SURFACE_ALT=color(t,"surfaceAlt",SURFACE_ALT);TEXT=color(t,"text",TEXT);MUTED=color(t,"muted",MUTED);
            LINE=color(t,"line",LINE);LINE_STRONG=color(t,"lineStrong",LINE_STRONG);SECONDARY=color(t,"secondary",SECONDARY);RED=color(t,"red",RED);RED_DARK=color(t,"redDark",RED_DARK);
            RED_SOFT=color(t,"redSoft",RED_SOFT);RED_LIGHT=color(t,"redLight",RED_LIGHT);GREEN=color(t,"green",GREEN);GREEN_DARK=color(t,"greenDark",GREEN_DARK);GREEN_SOFT=color(t,"greenSoft",GREEN_SOFT);
            GREEN_LIGHT=color(t,"greenLight",GREEN_LIGHT);ORANGE=color(t,"orange",ORANGE);ORANGE_DARK=color(t,"orangeDark",ORANGE_DARK);ORANGE_SOFT=color(t,"orangeSoft",ORANGE_SOFT);ORANGE_LIGHT=color(t,"orangeLight",ORANGE_LIGHT);
            WARNING_TEXT=color(t,"warningText",WARNING_TEXT);YELLOW=color(t,"yellow",YELLOW);YELLOW_LIGHT=color(t,"yellowLight",YELLOW_LIGHT);SLATE=color(t,"slate",SLATE);BLUE=color(t,"blue",BLUE);BLUE_SOFT=color(t,"blueSoft",BLUE_SOFT);DARK=color(t,"dark",DARK);ON_STRONG=color(t,"onStrong",ON_STRONG);
        }

        GLOBAL_DP_SCALE=numf("layout.globalScale",1f,.80f,1.30f); TEXT_SCALE=numf("typography.scale",1f,.80f,1.35f);
        CARD_RADIUS=numf("radii.card",16f,0f,40f); BUTTON_RADIUS=numf("radii.button",12f,0f,40f);
        CARD_ELEVATION_DP=numi("components.card.elevationDp",1,0,16);CARD_BORDER_WIDTH=numi("components.card.borderWidth",0,0,6);CARD_BORDER_COLOR=colorPath("components.card.border",LINE);
        BUTTON_HEIGHT_DP=numi("components.button.heightDp",48,40,80);COMPACT_BUTTON_HEIGHT_DP=numi("components.button.compactHeightDp",46,36,72);
        BUTTON_PAD_H_DP=numi("components.button.paddingHorizontalDp",14,4,30);BUTTON_PAD_V_DP=numi("components.button.paddingVerticalDp",10,2,22);BUTTON_ELEVATION_DP=numi("components.button.elevationDp",0,0,16);BUTTON_TEXT_SIZE_SP=numf("components.button.textSizeSp",13f,10f,22f);
        BUTTON_PRIMARY_BG=colorPath("components.button.primaryBg",DARK);BUTTON_PRIMARY_FG=colorPath("components.button.primaryText",ON_STRONG);
        BUTTON_SECONDARY_BG=colorPath("components.button.secondaryBg",SECONDARY);BUTTON_SECONDARY_FG=colorPath("components.button.secondaryText",TEXT);
        BUTTON_OUTLINE_BG=colorPath("components.button.outlineBg",SURFACE);BUTTON_OUTLINE_FG=colorPath("components.button.outlineText",TEXT);BUTTON_OUTLINE_BORDER=colorPath("components.button.outlineBorder",LINE_STRONG);
        BUTTON_DANGER_BG=colorPath("components.button.dangerBg",RED);BUTTON_DANGER_FG=colorPath("components.button.dangerText",ON_STRONG);BUTTON_DANGER_BORDER=colorPath("components.button.dangerBorder",RED_DARK);
        BUTTON_WARNING_BG=colorPath("components.button.warningBg",ORANGE);BUTTON_WARNING_FG=colorPath("components.button.warningText",ON_STRONG);BUTTON_WARNING_BORDER=colorPath("components.button.warningBorder",ORANGE_DARK);
        BUTTON_SUCCESS_BG=colorPath("components.button.successBg",GREEN);BUTTON_SUCCESS_FG=colorPath("components.button.successText",ON_STRONG);BUTTON_SUCCESS_BORDER=colorPath("components.button.successBorder",GREEN_DARK);
        INPUT_HEIGHT_DP=numi("components.input.heightDp",54,42,80);INPUT_PAD_H_DP=numi("components.input.paddingHorizontalDp",14,4,30);INPUT_BORDER_WIDTH=numi("components.input.borderWidth",1,0,6);INPUT_TEXT_SIZE_SP=numf("components.input.textSizeSp",16f,11f,24f);
        TOOLBAR_HEIGHT_DP=numi("components.toolbar.heightDp",56,46,84);TOOLBAR_PAD_H_DP=numi("components.toolbar.paddingHorizontalDp",10,0,28);TOOLBAR_MENU_SIZE_DP=numi("components.toolbar.menuSizeDp",46,38,68);TOOLBAR_ELEVATION_DP=numi("components.toolbar.elevationDp",1,0,16);TOOLBAR_TITLE_SIZE_SP=numf("components.toolbar.titleSizeSp",19f,13f,28f);CONNECTION_TEXT_SIZE_SP=numf("components.toolbar.connectionTextSizeSp",10f,8f,18f);
        DRAWER_WIDTH_DP=numi("components.drawer.widthDp",320,220,420);DRAWER_PAD_H_DP=numi("components.drawer.paddingHorizontalDp",18,6,32);DRAWER_PAD_TOP_DP=numi("components.drawer.paddingTopDp",22,0,48);DRAWER_ITEM_HEIGHT_DP=numi("components.drawer.itemHeightDp",52,40,72);DRAWER_LOGO_HEIGHT_DP=numi("components.drawer.logoHeightDp",92,48,150);
        SCREEN_PAD_H_DP=numi("layout.screenPaddingHorizontalDp",14,0,36);SCREEN_PAD_TOP_DP=numi("layout.screenPaddingTopDp",12,0,36);SCREEN_PAD_BOTTOM_DP=numi("layout.screenPaddingBottomDp",24,0,48);
        TAB_HEIGHT_DP=numi("components.tabs.heightDp",48,36,70);TAB_GAP_DP=numi("components.tabs.gapDp",4,0,16);TAB_INSET_DP=numi("components.tabs.insetDp",3,0,12);TAB_TEXT_SIZE_SP=numf("components.tabs.textSizeSp",13f,10f,22f);TAB_CONTAINER_BG=colorPath("components.tabs.containerBg",LINE);TAB_ACTIVE_BG=colorPath("components.tabs.activeBg",DARK);TAB_ACTIVE_TEXT=colorPath("components.tabs.activeText",ON_STRONG);TAB_INACTIVE_TEXT=colorPath("components.tabs.inactiveText",MUTED);

        SHOW_HOME_BRANCH_STATUS=bool("visibility.homeBranchStatus",true);SHOW_HOME_SCHEDULED_TAB=bool("visibility.homeScheduledTab",true);SHOW_AVAILABILITY_SUMMARY=bool("visibility.availabilitySummary",true);SHOW_HOME_AVAIL_ALERT=bool("visibility.homeAvailabilityAlert",true);
        SHOW_HISTORY_SEARCH=bool("visibility.historySearch",true);SHOW_HISTORY_DATE_FILTER=bool("visibility.historyDateFilter",true);SHOW_PRINTER_PAGE=bool("visibility.printerPage",true);SHOW_DRAWER_LOGO=bool("visibility.drawerLogo",true);
        SHOW_ORDER_PREVIEW_ITEMS=bool("visibility.orderPreviewItems",true);SHOW_ORDER_TIMER=bool("visibility.orderTimer",true);SHOW_ORDER_CUSTOMER=bool("visibility.orderCustomer",true);

        STATUS_READY_BG=colorPath("components.branchStatus.readyBg",GREEN);STATUS_READY_BORDER=colorPath("components.branchStatus.readyBorder",GREEN_LIGHT);STATUS_BUSY_BG=colorPath("components.branchStatus.busyBg",RED);STATUS_BUSY_BORDER=colorPath("components.branchStatus.busyBorder",RED_LIGHT);STATUS_OFFLINE_BG=colorPath("components.branchStatus.offlineBg",ORANGE);STATUS_OFFLINE_BORDER=colorPath("components.branchStatus.offlineBorder",ORANGE_LIGHT);STATUS_DELAY_BG=colorPath("components.branchStatus.delayBg",GREEN);STATUS_DELAY_BORDER=colorPath("components.branchStatus.delayBorder",YELLOW);STATUS_BUSY_DELAY_BORDER=colorPath("components.branchStatus.busyDelayBorder",YELLOW);
        HOME_STATUS_RADIUS_DP=numi("components.branchStatus.radiusDp",18,0,40);HOME_STATUS_BORDER_WIDTH=numi("components.branchStatus.borderWidth",0,0,8);HOME_STATUS_ELEVATION_DP=numi("components.branchStatus.elevationDp",3,0,18);HOME_STATUS_PAD_H_DP=numi("components.branchStatus.paddingHorizontalDp",15,0,30);HOME_STATUS_PAD_V_DP=numi("components.branchStatus.paddingVerticalDp",10,4,28);HOME_STATUS_TOP_HEIGHT_DP=numi("components.branchStatus.topHeightDp",32,24,56);HOME_STATUS_STATS_HEIGHT_DP=numi("components.branchStatus.statsHeightDp",56,42,96);HOME_STATUS_LABEL_HEIGHT_DP=numi("components.branchStatus.labelHeightDp",22,18,42);HOME_STATUS_VALUE_HEIGHT_DP=numi("components.branchStatus.valueHeightDp",32,28,56);HOME_STATUS_LABEL_VALUE_GAP_DP=numi("components.branchStatus.labelValueGapDp",1,0,12);HOME_STATUS_TITLE_SP=numf("components.branchStatus.titleSizeSp",15f,11f,24f);HOME_STATUS_INDICATOR_SP=numf("components.branchStatus.indicatorSizeSp",11f,9f,20f);HOME_STATUS_LABEL_SP=numf("components.branchStatus.labelSizeSp",11f,8f,18f);HOME_STATUS_VALUE_SP=numf("components.branchStatus.valueSizeSp",18f,13f,28f);
        HOME_AVAIL_ALERT_BG=colorPath("components.homeAvailabilityAlert.bg",RED_SOFT);HOME_AVAIL_ALERT_BORDER=colorPath("components.homeAvailabilityAlert.border",RED_DARK);HOME_AVAIL_ALERT_TEXT=colorPath("components.homeAvailabilityAlert.text",RED_DARK);HOME_AVAIL_ALERT_COUNT_BG=colorPath("components.homeAvailabilityAlert.countBg",RED_DARK);HOME_AVAIL_ALERT_COUNT_TEXT=colorPath("components.homeAvailabilityAlert.countText",ON_STRONG);
        HOME_AVAIL_ALERT_HEIGHT_DP=numi("components.homeAvailabilityAlert.heightDp",46,36,72);HOME_AVAIL_ALERT_MARGIN_TOP_DP=numi("components.homeAvailabilityAlert.marginTopDp",9,0,20);HOME_AVAIL_ALERT_PAD_H_DP=numi("components.homeAvailabilityAlert.paddingHorizontalDp",12,4,24);HOME_AVAIL_ALERT_RADIUS_DP=numi("components.homeAvailabilityAlert.radiusDp",12,0,30);HOME_AVAIL_ALERT_BORDER_WIDTH=numi("components.homeAvailabilityAlert.borderWidth",2,0,6);HOME_AVAIL_ALERT_COUNT_WIDTH_DP=numi("components.homeAvailabilityAlert.countWidthDp",38,28,60);HOME_AVAIL_ALERT_COUNT_HEIGHT_DP=numi("components.homeAvailabilityAlert.countHeightDp",30,24,46);HOME_AVAIL_ALERT_TEXT_SP=numf("components.homeAvailabilityAlert.textSizeSp",13f,10f,20f);HOME_AVAIL_ALERT_COUNT_SP=numf("components.homeAvailabilityAlert.countTextSizeSp",14f,10f,22f);

        ORDER_CARD_PAD_H_DP=numi("components.orderCard.paddingHorizontalDp",16,6,30);ORDER_CARD_PAD_TOP_DP=numi("components.orderCard.paddingTopDp",15,4,28);ORDER_CARD_PAD_BOTTOM_DP=numi("components.orderCard.paddingBottomDp",14,4,28);ORDER_CARD_ELEVATION_DP=numi("components.orderCard.elevationDp",1,0,16);ORDER_CARD_MARGIN_H_DP=numi("components.orderCard.marginHorizontalDp",12,0,28);ORDER_CARD_MARGIN_TOP_DP=numi("components.orderCard.marginTopDp",5,0,20);ORDER_CARD_MARGIN_BOTTOM_DP=numi("components.orderCard.marginBottomDp",7,0,20);ORDER_NO_SP=numf("components.orderCard.orderNoSizeSp",22f,14f,32f);ORDER_CUSTOMER_SP=numf("components.orderCard.customerSizeSp",17f,12f,26f);ORDER_META_SP=numf("components.orderCard.metaSizeSp",12f,9f,20f);ORDER_ITEMS_SP=numf("components.orderCard.itemsSizeSp",13.5f,10f,22f);ORDER_STATUS_SP=numf("components.orderCard.statusSizeSp",12f,9f,20f);ORDER_STATUS_PAD_H_DP=numi("components.orderCard.statusPaddingHorizontalDp",10,3,22);ORDER_STATUS_PAD_V_DP=numi("components.orderCard.statusPaddingVerticalDp",6,2,14);ORDER_ACTION_HEIGHT_DP=numi("components.orderCard.actionHeightDp",48,40,74);ORDER_PRINT_WIDTH_DP=numi("components.orderCard.printWidthDp",86,64,130);

        BRANCH_SUMMARY_BG=colorPath("components.branchPage.summaryBg",DARK);BRANCH_SUMMARY_PAD_H_DP=numi("components.branchPage.summaryPaddingHorizontalDp",16,4,30);BRANCH_SUMMARY_PAD_V_DP=numi("components.branchPage.summaryPaddingVerticalDp",15,4,28);BRANCH_SUMMARY_ELEVATION_DP=numi("components.branchPage.summaryElevationDp",2,0,16);BRANCH_SUMMARY_STATUS_SP=numf("components.branchPage.statusSizeSp",21f,14f,32f);BRANCH_SUMMARY_META_SP=numf("components.branchPage.metaSizeSp",13f,9f,22f);BRANCH_BUSY_BUTTON_HEIGHT_DP=numi("components.branchPage.busyButtonHeightDp",54,40,80);BRANCH_DELAY_BUTTON_HEIGHT_DP=numi("components.branchPage.delayButtonHeightDp",52,40,80);

        DELAY_CANCEL_BG=colorPath("components.delayCancel.bg",RED);DELAY_CANCEL_BORDER=colorPath("components.delayCancel.border",RED_DARK);DELAY_CANCEL_TEXT=colorPath("components.delayCancel.text",Color.WHITE);DELAY_CANCEL_BORDER_WIDTH=numi("components.delayCancel.borderWidth",3,0,8);DELAY_CANCEL_HEIGHT_DP=numi("components.delayCancel.heightDp",60,44,96);DELAY_CANCEL_TEXT_SIZE_SP=numf("components.delayCancel.textSizeSp",14f,10f,24f);DELAY_CANCEL_ELEVATION_DP=numi("components.delayCancel.elevationDp",6,0,16);

        AVAIL_SUMMARY_AVAILABLE_BG=colorPath("components.availability.summaryAvailableBg",GREEN);AVAIL_SUMMARY_UNAVAILABLE_BG=colorPath("components.availability.summaryUnavailableBg",ORANGE);AVAIL_SUMMARY_HEIGHT_DP=numi("components.availability.summaryHeightDp",64,44,90);AVAIL_CATEGORY_HEIGHT_DP=numi("components.availability.categoryHeightDp",66,46,92);AVAIL_ITEM_HEIGHT_DP=numi("components.availability.itemHeightDp",62,44,90);AVAIL_CATEGORY_ELEVATION_DP=numi("components.availability.categoryElevationDp",1,0,12);AVAIL_CATEGORY_TEXT_SP=numf("components.availability.categoryTextSizeSp",17f,12f,26f);AVAIL_ITEM_TEXT_SP=numf("components.availability.itemTextSizeSp",16f,11f,24f);AVAIL_BADGE_TEXT_SP=numf("components.availability.badgeTextSizeSp",13f,9f,20f);AVAIL_BADGE_BG=colorPath("components.availability.badgeBg",ORANGE);AVAIL_BADGE_WIDTH_DP=numi("components.availability.badgeWidthDp",34,24,60);AVAIL_BADGE_HEIGHT_DP=numi("components.availability.badgeHeightDp",30,22,52);AVAIL_SWITCH_WIDTH_DP=numi("components.availability.switchWidthDp",58,44,84);AVAIL_SWITCH_HEIGHT_DP=numi("components.availability.switchHeightDp",34,28,52);AVAIL_SWITCH_KNOB_DP=numi("components.availability.switchKnobDp",28,20,46);AVAIL_SWITCH_ON_BG=colorPath("components.availability.switchOnBg",GREEN);AVAIL_SWITCH_OFF_BG=colorPath("components.availability.switchOffBg",SLATE);

        HISTORY_SEARCH_HEIGHT_DP=numi("components.history.searchHeightDp",50,40,72);HISTORY_DATE_HEIGHT_DP=numi("components.history.dateHeightDp",46,38,68);HISTORY_DATE_CLEAR_WIDTH_DP=numi("components.history.dateClearWidthDp",112,78,160);HISTORY_TAB_HEIGHT_DP=numi("components.history.tabHeightDp",48,38,68);HISTORY_CARD_PAD_H_DP=numi("components.history.cardPaddingHorizontalDp",15,6,28);HISTORY_CARD_PAD_TOP_DP=numi("components.history.cardPaddingTopDp",13,4,26);HISTORY_CARD_PAD_BOTTOM_DP=numi("components.history.cardPaddingBottomDp",13,4,26);HISTORY_CARD_ELEVATION_DP=numi("components.history.cardElevationDp",1,0,16);HISTORY_ORDER_NO_SP=numf("components.history.orderNoSizeSp",20f,14f,30f);HISTORY_CUSTOMER_SP=numf("components.history.customerSizeSp",16f,11f,24f);HISTORY_META_SP=numf("components.history.metaSizeSp",12f,9f,20f);HISTORY_TOTAL_SP=numf("components.history.totalSizeSp",16f,11f,24f);
        HISTORY_STATUS_DELIVERED_BG=colorPath("components.historyStatusBadge.deliveredBg",GREEN_DARK);HISTORY_STATUS_DELIVERED_TEXT=colorPath("components.historyStatusBadge.deliveredText",Color.WHITE);HISTORY_STATUS_DELIVERED_BORDER=colorPath("components.historyStatusBadge.deliveredBorder",GREEN_LIGHT);HISTORY_STATUS_CANCELLED_BG=colorPath("components.historyStatusBadge.cancelledBg",RED_DARK);HISTORY_STATUS_CANCELLED_TEXT=colorPath("components.historyStatusBadge.cancelledText",Color.WHITE);HISTORY_STATUS_CANCELLED_BORDER=colorPath("components.historyStatusBadge.cancelledBorder",RED_LIGHT);HISTORY_STATUS_BORDER_WIDTH=numi("components.historyStatusBadge.borderWidth",1,0,6);HISTORY_STATUS_MIN_WIDTH_DP=numi("components.historyStatusBadge.minWidthDp",96,64,180);HISTORY_STATUS_MIN_HEIGHT_DP=numi("components.historyStatusBadge.minHeightDp",38,30,64);HISTORY_STATUS_PAD_H_DP=numi("components.historyStatusBadge.paddingHorizontalDp",12,6,24);HISTORY_STATUS_PAD_V_DP=numi("components.historyStatusBadge.paddingVerticalDp",7,3,16);HISTORY_STATUS_TEXT_SIZE_SP=numf("components.historyStatusBadge.textSizeSp",13f,11f,20f);HISTORY_STATUS_ELEVATION_DP=numi("components.historyStatusBadge.elevationDp",2,0,12);

        PRINTER_TITLE_SP=numf("components.printer.titleSizeSp",16f,11f,24f);PRINTER_STATUS_SP=numf("components.printer.statusSizeSp",20f,14f,30f);PRINTER_HELP_SP=numf("components.printer.helpSizeSp",13f,10f,22f);PRINTER_TEST_BUTTON_HEIGHT_DP=numi("components.printer.testButtonHeightDp",54,40,80);
        DIALOG_PAD_H_DP=numi("components.orderDialog.paddingHorizontalDp",18,6,34);DIALOG_PAD_TOP_DP=numi("components.orderDialog.paddingTopDp",16,4,32);DIALOG_PAD_BOTTOM_DP=numi("components.orderDialog.paddingBottomDp",18,4,36);DIALOG_CLOSE_SIZE_DP=numi("components.orderDialog.closeSizeDp",46,36,64);DIALOG_ORDER_NO_SP=numf("components.orderDialog.orderNoSizeSp",28f,18f,38f);DIALOG_CUSTOMER_SP=numf("components.orderDialog.customerSizeSp",21f,14f,30f);DIALOG_META_SP=numf("components.orderDialog.metaSizeSp",13f,10f,22f);DIALOG_TOTAL_SP=numf("components.orderDialog.totalSizeSp",23f,16f,34f);DIALOG_SECTION_SP=numf("components.orderDialog.sectionSizeSp",13f,10f,22f);DIALOG_ACTION_HEIGHT_DP=numi("components.orderDialog.actionHeightDp",50,40,76);DIALOG_PRINT_WIDTH_DP=numi("components.orderDialog.printWidthDp",92,64,140);DIALOG_REJECT_WIDTH_DP=numi("components.orderDialog.rejectWidthDp",84,62,130);
        return true;
    }

    static int screenBg(String key){return colorPath("screens."+key+".background",BG);}

    static String phrase(boolean arabic,String en,String ar){
        try{JSONObject strings=CONFIG.optJSONObject("strings");JSONObject lang=strings==null?null:strings.optJSONObject(arabic?"ar":"en");if(lang!=null&&lang.has(en)){String v=lang.optString(en,"").trim();if(!v.isEmpty()){if(arabic&&Language.hasLatin(v)&&!Language.hasArabic(v))return ar;return v;}}}catch(Exception ignored){}
        return arabic?ar:en;
    }

    static String label(String key, boolean arabic, String fallback){
        String path="labels."+(arabic?"ar":"en")+"."+key;
        String v=str(path,"");if(v.isEmpty())return fallback;if(arabic&&Language.hasLatin(v)&&!Language.hasArabic(v))return fallback;return v;
    }

    static List<String> drawerOrder(){
        JSONArray a=array("navigation.drawerOrder");
        ArrayList<String> out=new ArrayList<>();
        if(a!=null)for(int i=0;i<a.length();i++){String s=a.optString(i,"").trim();if(!s.isEmpty()&&!out.contains(s))out.add(s);}
        if(out.isEmpty()){out.add("home");out.add("branchStatus");out.add("availability");out.add("history");out.add("settings");}
        return out;
    }

    static boolean bool(String path, boolean fallback){Object o=at(path);return o instanceof Boolean?(Boolean)o:fallback;}
    static String str(String path,String fallback){Object o=at(path);return o instanceof String?(String)o:fallback;}
    static JSONArray array(String path){Object o=at(path);return o instanceof JSONArray?(JSONArray)o:null;}
    static int colorPath(String path,int fallback){Object o=at(path);if(!(o instanceof String))return fallback;try{return Color.parseColor(((String)o).trim());}catch(Exception e){return fallback;}}
    static int numi(String path,int fallback,int min,int max){Object o=at(path);if(!(o instanceof Number))return fallback;int v=((Number)o).intValue();return v<min||v>max?fallback:v;}
    static float numf(String path,float fallback,float min,float max){Object o=at(path);if(!(o instanceof Number))return fallback;float v=((Number)o).floatValue();return Float.isNaN(v)||v<min||v>max?fallback:v;}

    private static Object at(String path){
        if(path==null||path.isEmpty())return null;Object cur=CONFIG;String[] parts=path.split("\\.");
        for(String p:parts){if(!(cur instanceof JSONObject))return null;JSONObject j=(JSONObject)cur;if(!j.has(p))return null;cur=j.opt(p);}return cur;
    }
    private static int color(JSONObject o,String key,int fallback){String v=o.optString(key,"").trim();if(v.isEmpty())return fallback;try{return Color.parseColor(v);}catch(Exception ignored){return fallback;}}

    static int dp(Context c,float v){return Math.round(v*GLOBAL_DP_SCALE*c.getResources().getDisplayMetrics().density);}
    static int sp(Context c,float v){return Math.round(v*TEXT_SCALE*c.getResources().getDisplayMetrics().scaledDensity);}

    static GradientDrawable roundRect(int color,float radiusDp,Context c){GradientDrawable g=new GradientDrawable();g.setColor(color);g.setCornerRadius(dp(c,radiusDp));return g;}
    static GradientDrawable stroked(int color,int strokeColor,float radiusDp,Context c){return stroked(color,strokeColor,radiusDp,1,c);}
    static GradientDrawable stroked(int color,int strokeColor,float radiusDp,int strokeWidthDp,Context c){GradientDrawable g=roundRect(color,radiusDp,c);if(strokeWidthDp>0)g.setStroke(dp(c,strokeWidthDp),strokeColor);return g;}
    static android.graphics.drawable.Drawable ripple(Context c,int baseColor,float radiusDp){return roundRect(baseColor,radiusDp,c);}

    static TextView text(Context c,String value,float sizeSp,int color,boolean bold){
        TextView v=new TextView(c);v.setText(value);v.setTextSize(sizeSp*TEXT_SCALE);v.setTextColor(color);v.setGravity(Gravity.CENTER_VERTICAL);v.setIncludeFontPadding(false);
        v.setTypeface(Typeface.create(bold?"sans-serif-medium":"sans-serif",Typeface.NORMAL));return v;
    }
    static TextView button(Context c,String value,int bg,int fg,float radiusDp){
        TextView b=text(c,value,BUTTON_TEXT_SIZE_SP,fg,true);b.setGravity(Gravity.CENTER);b.setMinHeight(dp(c,BUTTON_HEIGHT_DP));b.setPadding(dp(c,BUTTON_PAD_H_DP),dp(c,BUTTON_PAD_V_DP),dp(c,BUTTON_PAD_H_DP),dp(c,BUTTON_PAD_V_DP));b.setBackground(ripple(c,bg,radiusDp));b.setClickable(true);b.setFocusable(true);b.setElevation(dp(c,BUTTON_ELEVATION_DP));attachPressScale(b);return b;
    }
    static TextView primaryButton(Context c,String value){return button(c,value,BUTTON_PRIMARY_BG,BUTTON_PRIMARY_FG,BUTTON_RADIUS);}
    static TextView secondaryButton(Context c,String value){return button(c,value,BUTTON_SECONDARY_BG,BUTTON_SECONDARY_FG,BUTTON_RADIUS);}
    static TextView outlineButton(Context c,String value){TextView b=button(c,value,BUTTON_OUTLINE_BG,BUTTON_OUTLINE_FG,BUTTON_RADIUS);b.setBackground(stroked(BUTTON_OUTLINE_BG,BUTTON_OUTLINE_BORDER,BUTTON_RADIUS,1,c));return b;}
    static TextView dangerButton(Context c,String value){TextView b=button(c,value,BUTTON_DANGER_BG,BUTTON_DANGER_FG,BUTTON_RADIUS);b.setBackground(stroked(BUTTON_DANGER_BG,BUTTON_DANGER_BORDER,BUTTON_RADIUS,2,c));return b;}
    static TextView warningButton(Context c,String value){TextView b=button(c,value,BUTTON_WARNING_BG,BUTTON_WARNING_FG,BUTTON_RADIUS);b.setBackground(stroked(BUTTON_WARNING_BG,BUTTON_WARNING_BORDER,BUTTON_RADIUS,1,c));return b;}
    static TextView successButton(Context c,String value){TextView b=button(c,value,BUTTON_SUCCESS_BG,BUTTON_SUCCESS_FG,BUTTON_RADIUS);b.setBackground(stroked(BUTTON_SUCCESS_BG,BUTTON_SUCCESS_BORDER,BUTTON_RADIUS,1,c));return b;}
    static TextView delayCancelButton(Context c,String value){TextView b=button(c,value,DELAY_CANCEL_BG,DELAY_CANCEL_TEXT,BUTTON_RADIUS);b.setTextSize(DELAY_CANCEL_TEXT_SIZE_SP*TEXT_SCALE);b.setBackground(stroked(DELAY_CANCEL_BG,DELAY_CANCEL_BORDER,BUTTON_RADIUS,DELAY_CANCEL_BORDER_WIDTH,c));b.setElevation(dp(c,DELAY_CANCEL_ELEVATION_DP));return b;}
    static GradientDrawable card(Context c){return CARD_BORDER_WIDTH>0?stroked(SURFACE,CARD_BORDER_COLOR,CARD_RADIUS,CARD_BORDER_WIDTH,c):roundRect(SURFACE,CARD_RADIUS,c);}
    static void elevateCard(View v,Context c){if(v!=null)v.setElevation(dp(c,CARD_ELEVATION_DP));}
    static void attachPressScale(View v){
        if(v==null)return;
        v.setOnTouchListener((view,event)->{
            if(!view.isEnabled())return false;
            int a=event.getActionMasked();
            // Dedicated Sunmi terminals have a small GPU budget. An immediate alpha state gives
            // visible touch acknowledgement without animating scaled shadows for every button.
            if(a==MotionEvent.ACTION_DOWN)view.setAlpha(.82f);
            else if(a==MotionEvent.ACTION_UP||a==MotionEvent.ACTION_CANCEL)view.setAlpha(1f);
            return false;
        });
    }
    static void setMargins(View v,int l,int t,int r,int b){if(!(v.getLayoutParams() instanceof android.view.ViewGroup.MarginLayoutParams))return;android.view.ViewGroup.MarginLayoutParams p=(android.view.ViewGroup.MarginLayoutParams)v.getLayoutParams();p.setMargins(l,t,r,b);v.setLayoutParams(p);}
}
