package com.citycentercallcenter;

import android.app.Dialog;
import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

/** The branch's full-screen order alert. Only the order contents scroll. */
final class IncomingOrderAlert extends Dialog {
    private static final int BURGUNDY = 0xff8f2533;
    private static final int BURGUNDY_DARK = 0xff611b25;
    private static final int CREAM = 0xfffcf8f2;
    private static final int PAPER = 0xfffffdf9;
    private static final int INK = 0xff241c18;
    private static final int MUTED = 0xff694e44;
    private static final int RULE = 0xffe7dbd0;
    private static final int GREEN = 0xff11613f;
    private static final int GREEN_PENDING = 0xff1d5842;
    private static final int AMBER = 0xfff9e2af;
    private static final int AMBER_INK = 0xff613900;
    private static Typeface regularFont;
    private static Typeface boldFont;

    private final Language language;
    private final LinearLayout page, items, noteCard;
    private final TextView branch, count, number, customer, delivery, address, addressDetails, total, note, message;
    private final TextView accept, reject, later;
    private final FrameLayout acceptSlot;
    private final ProgressBar progress;
    private final String acceptLabel;
    private OrderModel lastOrder;
    private String lastTime = "";
    private String displayed = "";
    private int additional = -1;

    IncomingOrderAlert(Context context, Language language, Runnable onAccept, Runnable onReject) {
        super(context);
        this.language = language;
        if (regularFont == null) {
            regularFont = Typeface.createFromAsset(context.getAssets(), "incoming_order/IBMPlexSansArabic-Regular.ttf");
            boldFont = Typeface.createFromAsset(context.getAssets(), "incoming_order/IBMPlexSansArabic-Bold.ttf");
        }
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        setCanceledOnTouchOutside(false);
        page = vertical();
        page.setLayoutDirection(language.direction());
        page.setBackgroundColor(CREAM);

        LinearLayout header = vertical();
        header.setPadding(dp(18), dp(9), dp(18), dp(13));
        header.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
            new int[]{BURGUNDY, BURGUNDY_DARK}));
        page.addView(header, fill());

        LinearLayout toolbar = horizontal(Gravity.CENTER_VERTICAL);
        branch = text("", 15, Color.WHITE, true);
        toolbar.addView(branch, weighted());
        later = button(language.t("Review later", "عرض لاحقاً"), 14, 44,
            Ui.stroked(Color.TRANSPARENT, 0xffd69ea4, 8, context), Color.WHITE);
        later.setOnClickListener(v -> cancel());
        toolbar.addView(later);
        header.addView(toolbar, fill());

        TextView title = text(language.t("New incoming order", "طلب جديد"), 17, 0xfff6cad0, true);
        title.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        gap(header, title, 4);
        LinearLayout identification = horizontal(Gravity.BOTTOM);
        number = text("", 42, Color.WHITE, true);
        number.setTextDirection(View.TEXT_DIRECTION_LTR);
        identification.addView(number, weighted());
        count = text("", 13, AMBER_INK, true);
        count.setPadding(dp(8), dp(4), dp(8), dp(4));
        count.setBackground(Ui.roundRect(AMBER, 7, context));
        LinearLayout.LayoutParams badge = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        badge.setMarginStart(dp(6));
        badge.bottomMargin = dp(3);
        identification.addView(count, badge);
        gap(header, identification, 3);

        ScrollView scroll = new ScrollView(context);
        scroll.setClipToPadding(false);
        scroll.setPadding(dp(16), dp(12), dp(16), dp(11));
        LinearLayout body = vertical();
        scroll.addView(body, new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        page.addView(scroll, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));

        LinearLayout contextRow = horizontal(Gravity.TOP);
        contextRow.setBaselineAligned(false);
        customer = text("", 17, INK, true);
        LinearLayout.LayoutParams customerCard = weighted();
        customerCard.height = ViewGroup.LayoutParams.MATCH_PARENT;
        contextRow.addView(infoCard(language.t("Customer", "الزبون"), customer), customerCard);
        delivery = text("", 17, INK, true);
        delivery.setTextDirection(View.TEXT_DIRECTION_LTR);
        LinearLayout.LayoutParams deliveryCard = weighted();
        deliveryCard.height = ViewGroup.LayoutParams.MATCH_PARENT;
        deliveryCard.setMarginStart(dp(8));
        contextRow.addView(infoCard(language.t("Expected delivery", "وقت التوصيل المتوقع"), delivery), deliveryCard);
        body.addView(contextRow, fill());

        LinearLayout addressCard = panel();
        addressCard.setBackground(Ui.stroked(PAPER, 0xffe3cfd0, 9, context));
        addressCard.addView(text(language.t("Delivery address", "عنوان التوصيل"), 13, BURGUNDY_DARK, true));
        address = text("", 17, INK, true);
        addressCard.addView(address, fill());
        addressDetails = text("", 14, MUTED, false);
        gap(addressCard, addressDetails, 2);
        LinearLayout addressRow = horizontal(Gravity.TOP);
        addressRow.setBackground(Ui.roundRect(BURGUNDY, 9, context));
        LinearLayout.LayoutParams addressFrame = weighted();
        addressFrame.setMarginStart(dp(4));
        addressRow.addView(addressCard, addressFrame);
        gap(body, addressRow, 9);

        LinearLayout itemsCard = panel();
        itemsCard.addView(text(language.t("Items", "المواد"), 15, BURGUNDY_DARK, true));
        items = vertical();
        gap(itemsCard, items, 4);
        gap(body, itemsCard, 10);

        noteCard = vertical();
        noteCard.setPadding(dp(10), dp(7), dp(10), dp(7));
        noteCard.setBackground(Ui.roundRect(0xfffbedd4, 8, context));
        noteCard.addView(text(language.t("Order note", "ملاحظة الطلب"), 14, AMBER_INK, true));
        note = text("", 15, AMBER_INK, false);
        noteCard.addView(note, fill());
        gap(body, noteCard, 9);

        rule(page);
        LinearLayout footer = vertical();
        footer.setBackgroundColor(PAPER);
        footer.setPadding(dp(16), dp(7), dp(16), dp(12));
        page.addView(footer, fill());
        LinearLayout totalRow = horizontal(Gravity.CENTER_VERTICAL);
        totalRow.addView(text(language.t("Total", "الإجمالي"), 15, MUTED, true), weighted());
        total = text("", 23, INK, true);
        totalRow.addView(total);
        footer.addView(totalRow, fill());

        message = text("", 14, BURGUNDY_DARK, true);
        message.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        message.setVisibility(View.GONE);
        gap(footer, message, 4);

        acceptLabel = language.t("Accept & Print", "قبول وطباعة");
        accept = button(acceptLabel, 19, 54, Ui.roundRect(GREEN, 9, context), Color.WHITE);
        accept.setPadding(dp(38), dp(6), dp(38), dp(6));
        accept.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        accept.setOnClickListener(v -> onAccept.run());
        acceptSlot = new FrameLayout(context);
        acceptSlot.addView(accept, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        progress = new ProgressBar(context);
        progress.setIndeterminateTintList(ColorStateList.valueOf(0xffbbe2ca));
        progress.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        progress.setVisibility(View.GONE);
        FrameLayout.LayoutParams spinner = new FrameLayout.LayoutParams(dp(18), dp(18), Gravity.START | Gravity.CENTER_VERTICAL);
        spinner.setMarginStart(dp(14));
        acceptSlot.addView(progress, spinner);
        gap(footer, acceptSlot, 6);

        reject = button(language.t("Reject order", "رفض الطلب"), 16, 44,
            Ui.stroked(PAPER, 0xffdeb6bb, 9, context), BURGUNDY);
        reject.setOnClickListener(v -> onReject.run());
        gap(footer, reject, 7);
        setContentView(page);

        Window window = getWindow();
        if (window != null) {
            window.setBackgroundDrawable(new ColorDrawable(CREAM));
            window.setWindowAnimations(0);
            window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        }
    }

    void bind(OrderModel order, int others, String expectedTime, String formattedTotal) {
        setAdditional(others);
        if (order == lastOrder && expectedTime.equals(lastTime)) return;
        lastOrder = order;
        lastTime = expectedTime;
        String area = language.display(OrderModel.str(order.address, "area"));
        String street = OrderModel.str(order.address, "street");
        String details = OrderModel.str(order.address, "details");
        String primaryAddress = area.isEmpty() ? street : street.isEmpty() ? area
            : area + language.t(", ", "، ") + street;
        String signature = order.contentVersion + "|" + order.fingerprint() + "|" + order.customerName()
            + "|" + order.branch + "|" + primaryAddress + "|" + details + "|" + order.generalNotes + "|" + expectedTime;
        if (signature.equals(displayed)) return;
        displayed = signature;

        branch.setText(language.t("", "فرع ") + language.display(order.branch));
        number.setText("#" + order.orderNo);
        customer.setText(order.customerName());
        delivery.setText(expectedTime);
        address.setText(primaryAddress.isEmpty() ? details.isEmpty()
            ? language.t("Address not provided", "عنوان التوصيل غير مسجل") : details : primaryAddress);
        addressDetails.setText(details);
        addressDetails.setVisibility(primaryAddress.isEmpty() || details.isEmpty() ? View.GONE : View.VISIBLE);

        items.removeAllViews();
        for (OrderModel.OrderItem item : order.items) {
            rule(items);
            LinearLayout row = horizontal(Gravity.TOP);
            row.setPadding(0, dp(7), 0, dp(7));
            TextView quantity = text(String.valueOf(item.qty), 15, BURGUNDY_DARK, true);
            quantity.setGravity(Gravity.CENTER);
            quantity.setMinWidth(dp(25));
            quantity.setMinHeight(dp(25));
            quantity.setPadding(dp(4), 0, dp(4), 0);
            quantity.setBackground(Ui.roundRect(0xfff3e7df, 6, getContext()));
            row.addView(quantity);
            LinearLayout description = vertical();
            LinearLayout.LayoutParams column = weighted();
            column.setMarginStart(dp(8));
            row.addView(description, column);
            description.addView(text(language.display(item.name), 17, INK, true));
            for (OrderModel.Modifier modifier : item.modifiers) {
                description.addView(text(modifier.quantityLabel(language.display(modifier.name)), 14, MUTED, false));
            }
            if (!item.note.isEmpty()) description.addView(text(item.note, 14, AMBER_INK, false));
            items.addView(row, fill());
        }
        note.setText(order.generalNotes);
        noteCard.setVisibility(order.generalNotes.isEmpty() ? View.GONE : View.VISIBLE);
        total.setText(formattedTotal);
    }

    void setAdditional(int others) {
        if (additional == others) return;
        additional = others;
        count.setText(language.t(others + " more waiting", others + " بانتظار القبول"));
        count.setVisibility(others > 0 ? View.VISIBLE : View.GONE);
    }

    void setWorking(boolean working, String label) {
        accept.setEnabled(!working);
        reject.setEnabled(!working);
        later.setEnabled(!working);
        reject.setAlpha(working ? .45f : 1);
        later.setAlpha(working ? .45f : 1);
        setCancelable(!working);
        accept.setText(working ? label : acceptLabel);
        accept.setBackgroundTintList(ColorStateList.valueOf(working ? GREEN_PENDING : GREEN));
        progress.setVisibility(working ? View.VISIBLE : View.GONE);
        message.setText(working ? "" : label);
        message.setVisibility(working || label.isEmpty() ? View.GONE : View.VISIBLE);
    }

    void configureActions(boolean canAccept, boolean canReject) {
        acceptSlot.setVisibility(canAccept ? View.VISIBLE : View.GONE);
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

    private LinearLayout infoCard(String label, TextView value) {
        LinearLayout card = panel();
        card.addView(text(label, 13, MUTED, true));
        gap(card, value, 2);
        return card;
    }

    private LinearLayout panel() {
        LinearLayout panel = vertical();
        panel.setPadding(dp(9), dp(7), dp(9), dp(7));
        panel.setBackground(Ui.stroked(PAPER, RULE, 9, getContext()));
        return panel;
    }

    private TextView button(String label, int size, int height, GradientDrawable background, int color) {
        TextView view = Ui.button(getContext(), label, Color.TRANSPARENT, color, 9);
        view.setTypeface(boldFont);
        view.setTextSize(size * Ui.TEXT_SCALE);
        view.setMinHeight(dp(height));
        view.setPadding(dp(12), dp(6), dp(12), dp(6));
        view.setElevation(0);
        view.setBackground(background);
        return view;
    }

    private TextView text(String label, int size, int color, boolean bold) {
        TextView view = Ui.text(getContext(), label, size, color, bold);
        view.setTypeface(bold ? boldFont : regularFont);
        view.setGravity(language.isArabic() ? Gravity.RIGHT : Gravity.LEFT);
        return view;
    }

    private int dp(int size) { return Ui.dp(getContext(), size); }
    private LinearLayout vertical() {
        LinearLayout view = new LinearLayout(getContext());
        view.setOrientation(LinearLayout.VERTICAL);
        return view;
    }
    private LinearLayout horizontal(int gravity) {
        LinearLayout view = new LinearLayout(getContext());
        view.setGravity(gravity);
        return view;
    }
    private LinearLayout.LayoutParams fill() {
        return new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    }
    private LinearLayout.LayoutParams weighted() {
        return new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1);
    }
    private void gap(LinearLayout parent, View child, int top) {
        LinearLayout.LayoutParams params = fill();
        params.topMargin = dp(top);
        parent.addView(child, params);
    }
    private void rule(LinearLayout parent) {
        View line = new View(getContext());
        line.setBackgroundColor(RULE);
        parent.addView(line, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)));
    }
}
