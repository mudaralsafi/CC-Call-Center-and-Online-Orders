package com.citycentercallcenter;

import android.app.Dialog;
import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

/** Full-screen order preview. The footer stays visible for long orders. */
final class IncomingOrderAlert extends Dialog {
    private final Language language;
    private final LinearLayout page, items;
    private final TextView count, number, customer, delivery, total, note, message;
    private final TextView accept, reject, later;
    private final ScrollView scroll;
    private final ProgressBar progress;
    private String displayed = "";
    private int additional = -1;

    IncomingOrderAlert(Context context, Language language, Runnable onAccept, Runnable onReject) {
        super(context);
        this.language = language;
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        setCanceledOnTouchOutside(false);
        page = vertical();
        page.setLayoutDirection(language.direction());
        page.setBackgroundColor(Ui.BG);
        page.setPadding(dp(16), dp(18), dp(16), dp(14));

        LinearLayout header = vertical();
        header.setPadding(dp(17), dp(14), dp(17), dp(14));
        header.setBackground(Ui.roundRect(Ui.DARK, 16, context));
        page.addView(header, fill());
        TextView title = text(language.t("New incoming order", "طلب جديد"), 18, Color.WHITE, true);
        title.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        header.addView(title);
        number = text("", 34, Color.WHITE, true);
        gap(header, number, 5);
        customer = text("", 17, Color.WHITE, true);
        gap(header, customer, 3);
        count = text("", 14, 0xFFFFD7A9, true);
        gap(header, count, 8);

        scroll = new ScrollView(context);
        scroll.setClipToPadding(false);
        scroll.setPadding(0, dp(12), 0, dp(8));
        LinearLayout body = vertical();
        scroll.addView(body, new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        page.addView(scroll, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        delivery = text("", 16, Ui.TEXT, true);
        body.addView(delivery);
        items = vertical();
        gap(body, items, 9);
        note = text("", 16, Ui.WARNING_TEXT, true);
        note.setPadding(dp(12), dp(12), dp(12), dp(12));
        note.setBackground(Ui.roundRect(Ui.ORANGE_SOFT, 12, context));
        gap(body, note, 10);
        total = text("", 19, Ui.TEXT, true);
        gap(body, total, 12);

        LinearLayout feedback = new LinearLayout(context);
        feedback.setGravity(Gravity.CENTER_VERTICAL);
        progress = new ProgressBar(context);
        LinearLayout.LayoutParams spinnerParams = new LinearLayout.LayoutParams(dp(22), dp(22));
        spinnerParams.setMarginEnd(dp(8));
        feedback.addView(progress, spinnerParams);
        progress.setVisibility(View.GONE);
        message = text("", 14, Ui.TEXT, true);
        message.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        message.setVisibility(View.GONE);
        feedback.addView(message, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        page.addView(feedback);

        accept = Ui.button(context, language.t("Accept & Print", "قبول وطباعة"), Ui.GREEN_DARK, Color.WHITE, 12);
        accept.setMinHeight(dp(60));
        accept.setTextSize(19 * Ui.TEXT_SCALE);
        accept.setOnClickListener(v -> onAccept.run());
        gap(page, accept, 7);
        reject = Ui.button(context, language.t("Reject", "رفض"), Ui.RED_SOFT, Ui.RED_DARK, 12);
        reject.setMinHeight(dp(50));
        reject.setOnClickListener(v -> onReject.run());
        later = Ui.secondaryButton(context, language.t("Review later", "عرض لاحقاً"));
        later.setMinHeight(dp(50));
        later.setOnClickListener(v -> cancel());

        LinearLayout secondaryActions = new LinearLayout(context);
        secondaryActions.addView(reject, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        LinearLayout.LayoutParams laterParams = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1);
        laterParams.setMarginStart(dp(7));
        secondaryActions.addView(later, laterParams);
        gap(page, secondaryActions, 7);
        setContentView(page);
        Window window = getWindow();
        if (window != null) {
            window.setBackgroundDrawable(new ColorDrawable(Ui.BG));
            window.setWindowAnimations(0);
            window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        }
    }

    void bind(OrderModel order, int others, String expectedTime, String formattedTotal) {
        setAdditional(others);
        String signature = order.contentVersion + "|" + order.fingerprint() + "|" + order.generalNotes + "|" + expectedTime;
        if (signature.equals(displayed)) return;
        displayed = signature;
        number.setText("\u2066#" + order.orderNo + "\u2069");
        customer.setText(order.customerName());
        delivery.setText(language.t("Expected delivery  ", "وقت التوصيل المتوقع  ") + expectedTime);
        items.removeAllViews();
        for (OrderModel.OrderItem item : order.items) {
            LinearLayout row = vertical();
            row.setPadding(dp(12), dp(10), dp(12), dp(10));
            row.setBackground(Ui.stroked(Ui.SURFACE, Ui.LINE, 11, getContext()));
            row.addView(text(item.qty + " × " + language.display(item.name), 17, Ui.TEXT, true));
            for (OrderModel.Modifier modifier : item.modifiers) {
                gap(row, text("• " + modifier.quantityLabel(language.display(modifier.name)), 15, Ui.MUTED, false), 4);
            }
            if (!item.note.isEmpty()) gap(row, text(item.note, 15, Ui.WARNING_TEXT, true), 5);
            gap(items, row, 6);
        }
        note.setText(order.generalNotes);
        note.setVisibility(order.generalNotes.isEmpty() ? View.GONE : View.VISIBLE);
        total.setText(language.t("Total  ", "الإجمالي  ") + formattedTotal);
    }

    void setAdditional(int others) {
        if (additional != others) {
            additional = others;
            count.setText(language.t(others + " more waiting", "طلبات أخرى بانتظار القبول: " + others));
            count.setVisibility(others > 0 ? View.VISIBLE : View.GONE);
        }
    }

    void setWorking(boolean working, String label) {
        accept.setEnabled(!working);
        reject.setEnabled(!working);
        later.setEnabled(!working);
        accept.setAlpha(working ? .55f : 1);
        reject.setAlpha(working ? .55f : 1);
        later.setAlpha(working ? .55f : 1);
        setCancelable(!working);
        progress.setVisibility(working ? View.VISIBLE : View.GONE);
        message.setText(label);
        message.setTextColor(working ? Ui.TEXT : Ui.RED_DARK);
        message.setVisibility(label.isEmpty() ? View.GONE : View.VISIBLE);
    }

    void configureActions(boolean canAccept, boolean canReject) {
        accept.setVisibility(canAccept ? View.VISIBLE : View.GONE);
        reject.setVisibility(canReject ? View.VISIBLE : View.GONE);
    }

    @Override public void show() {
        super.show();
        Window window = getWindow();
        if (window != null) window.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        if (Build.VERSION.SDK_INT < 26 || android.animation.ValueAnimator.areAnimatorsEnabled()) {
            page.setTranslationY(dp(16));
            page.setAlpha(.89f);
            page.animate().translationY(0).alpha(1).setDuration(150).start();
        }
    }

    private int dp(int size) { return Ui.dp(getContext(), size); }
    private TextView text(String label, int size, int color, boolean bold) {
        TextView view = Ui.text(getContext(), label, size, color, bold);
        view.setGravity(Gravity.START);
        return view;
    }
    private LinearLayout vertical() {
        LinearLayout view = new LinearLayout(getContext());
        view.setOrientation(LinearLayout.VERTICAL);
        return view;
    }
    private LinearLayout.LayoutParams fill() {
        return new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    }
    private void gap(LinearLayout parent, View child, int top) {
        LinearLayout.LayoutParams params = fill();
        params.topMargin = dp(top);
        parent.addView(child, params);
    }
}
