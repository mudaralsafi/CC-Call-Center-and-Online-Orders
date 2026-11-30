package com.citycentercallcenter;

import android.app.Dialog;
import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.ArrayList;

/** A touch-friendly dialog with a scrolling body and actions that stay within reach. */
final class BranchDialog extends Dialog {
    private final LinearLayout body;
    private final LinearLayout actions;
    private final TextView error;
    private final TextView incomingHint;
    private final ArrayList<View> lockedActions = new ArrayList<>();
    private boolean working;

    BranchDialog(Context context, Language language, String title, int accent) {
        super(context);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout panel = new LinearLayout(context) {
            @Override protected void onMeasure(int widthSpec, int heightSpec) {
                int maximum = Math.max(1, getResources().getDisplayMetrics().heightPixels - Ui.dp(context, 24));
                if (MeasureSpec.getMode(heightSpec) == MeasureSpec.UNSPECIFIED || MeasureSpec.getSize(heightSpec) > maximum) {
                    heightSpec = MeasureSpec.makeMeasureSpec(maximum, MeasureSpec.AT_MOST);
                }
                super.onMeasure(widthSpec, heightSpec);
            }
        };
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setLayoutDirection(language.direction());
        panel.setBackground(Ui.stroked(Ui.SURFACE, Ui.LINE, 20, context));
        panel.setClipToOutline(true);

        View rule = new View(context);
        rule.setBackgroundColor(accent);
        panel.addView(rule, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(context, 5)));

        TextView heading = Ui.text(context, title, 22, Ui.TEXT, true);
        if (android.os.Build.VERSION.SDK_INT >= 28) heading.setAccessibilityHeading(true);
        heading.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
        heading.setTextDirection(language.isArabic() ? View.TEXT_DIRECTION_RTL : View.TEXT_DIRECTION_LTR);
        heading.setPadding(Ui.dp(context, 20), Ui.dp(context, 17), Ui.dp(context, 20), Ui.dp(context, 12));
        panel.addView(heading);

        ScrollView scroll = new ScrollView(context);
        body = new LinearLayout(context);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(Ui.dp(context, 20), 0, Ui.dp(context, 20), Ui.dp(context, 14));
        scroll.addView(body, new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        panel.addView(scroll, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, 1));

        View divider = new View(context);
        divider.setBackgroundColor(Ui.LINE);
        panel.addView(divider, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Ui.dp(context, 1)));
        actions = new LinearLayout(context);
        actions.setOrientation(LinearLayout.VERTICAL);
        actions.setPadding(Ui.dp(context, 16), Ui.dp(context, 6), Ui.dp(context, 16), Ui.dp(context, 14));
        panel.addView(actions);
        error = Ui.text(context, "", 14, Ui.RED_DARK, true);
        error.setPadding(0, Ui.dp(context, 6), 0, Ui.dp(context, 4));
        error.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        error.setVisibility(View.GONE);
        actions.addView(error);

        FrameLayout frame = new FrameLayout(context);
        frame.addView(panel, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        incomingHint = Ui.text(context, language.t("New order waiting", "طلب جديد بانتظار القبول"), 11, Ui.WARNING_TEXT, true);
        incomingHint.setBackground(Ui.roundRect(Ui.ORANGE_SOFT, 6, context));
        incomingHint.setGravity(Gravity.CENTER);
        incomingHint.setPadding(Ui.dp(context, 8), 0, Ui.dp(context, 8), 0);
        incomingHint.setVisibility(View.GONE);
        FrameLayout.LayoutParams hintParams = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, Ui.dp(context, 19), Gravity.TOP | Gravity.CENTER_HORIZONTAL);
        hintParams.topMargin = Ui.dp(context, 3);
        frame.addView(incomingHint, hintParams);
        setContentView(frame);
        setCanceledOnTouchOutside(false);
        Window window = getWindow();
        if (window != null) {
            window.setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
            window.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);
            window.setDimAmount(.46f);
            window.setWindowAnimations(0);
        }
    }

    LinearLayout body() { return body; }

    void addMessage(String message) {
        TextView text = Ui.text(getContext(), message, 16, Ui.MUTED, false);
        text.setGravity(Gravity.START);
        text.setLineSpacing(Ui.dp(getContext(), 3), 1f);
        body.addView(text, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
    }

    TextView addAction(String label, int background, int foreground) {
        Context context = getContext();
        TextView button = Ui.button(context, label, background, foreground, 11);
        button.setTextSize(16 * Ui.TEXT_SCALE);
        button.setMinHeight(Ui.dp(context, 52));
        button.setElevation(0);
        LinearLayout.LayoutParams row = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        row.topMargin = Ui.dp(context, 7);
        actions.addView(button, row);
        return button;
    }

    void showError(String message) {
        error.setText(message);
        error.setVisibility(View.VISIBLE);
    }

    void setIncomingWaiting(boolean waiting) {
        incomingHint.setVisibility(waiting ? View.VISIBLE : View.GONE);
    }

    void setWorking(TextView pressed, String label) {
        working = true;
        error.setVisibility(View.GONE);
        pressed.setText(label);
        pressed.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        for (int i = 0; i < actions.getChildCount(); i++) {
            View action = actions.getChildAt(i);
            if (action != error && action.isEnabled()) {
                lockedActions.add(action);
                action.setEnabled(false);
                action.setAlpha(.63f);
            }
        }
        for (int i = 0; i < body.getChildCount(); i++) {
            View field = body.getChildAt(i);
            if (field instanceof android.widget.Spinner && field.isEnabled()) {
                lockedActions.add(field);
                field.setEnabled(false);
            }
        }
    }

    void finishWorking(TextView pressed, CharSequence label) {
        working = false;
        pressed.setText(label);
        for (View action : lockedActions) {
            action.setAlpha(1f);
            action.setEnabled(true);
        }
        lockedActions.clear();
    }

    @Override public void onBackPressed() {
        if (!working) super.onBackPressed();
    }

    @Override public void show() {
        super.show();
        Window window = getWindow();
        if (window != null) {
            int width = getContext().getResources().getDisplayMetrics().widthPixels;
            window.setLayout(Math.min(width - Ui.dp(getContext(), 28), Ui.dp(getContext(), 440)), WindowManager.LayoutParams.WRAP_CONTENT);
        }
    }
}
