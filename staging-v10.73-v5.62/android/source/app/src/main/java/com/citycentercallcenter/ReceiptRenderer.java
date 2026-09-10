package com.citycentercallcenter;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextDirectionHeuristics;
import android.text.TextPaint;

import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * Builds a procedural SUNMI receipt.
 *
 * v5.33 keeps the v5.30 hybrid SUNMI strategy. Header/customer/time remain native
 * printer text, while Arabic-sensitive item/modifier/note/totals blocks are
 * rendered by Android into exact-width 384 px thermal bitmaps. This avoids the
 * SUNMI multi-column Arabic shaping/wrapping bug that can print one character
 * per line on narrow columns.
 */
final class ReceiptRenderer {
    enum PrintContext { INITIAL, REVISION, NOTE_ACK, MANUAL }

    private static final int PAPER_W = 384;
    private static final int LOGO_W = 205;
    private static final int THERMAL_BLACK_THRESHOLD = 226;
    private static final int BITMAP_MARGIN = 12;
    private static final int ITEM_RIGHT_COLUMN_W = 246;
    private static final int BITMAP_MAX_CHUNK_H = 760;
    private static final String RULE = "--------------------------------";
    private static final String STRONG_RULE = "================================";

    private final Context context;
    private final Language lang;

    ReceiptRenderer(Context context, Language lang) {
        this.context = context.getApplicationContext();
        this.lang = lang;
    }

    ReceiptDocument renderDocument(OrderModel o, PrintContext printContext, int copyNumber) {
        ReceiptDocument d = new ReceiptDocument();
        PrintContext context = printContext == null ? PrintContext.INITIAL : printContext;

        Bitmap logo = renderLogo();
        if (logo != null) d.bitmap(logo);
        d.feed(1);

        d.text(context == PrintContext.REVISION ? "طلب معدل" : context == PrintContext.NOTE_ACK ? "ملاحظة جديدة للطلب" : "طلب توصيل", 23f, true, ReceiptDocument.ALIGN_CENTER);
        // Every successful copy after the first is a reprint, including automatic
        // copies produced after a branch acknowledges a note or revision.
        String reprintLabel = ReceiptText.reprintLabel(copyNumber, true);
        if (!reprintLabel.isEmpty()) d.text(reprintLabel, 23f, true, ReceiptDocument.ALIGN_CENTER);
        d.text("ORDER #" + safe(o.orderNo), 38f, true, ReceiptDocument.ALIGN_CENTER);
        RiderReceiptData riderReceipt = RiderReceiptData.from(o.raw.optJSONObject("riderClaim"));
        if (riderReceipt != null) {
            d.text("رمز استلام السائق", 24f, true, ReceiptDocument.ALIGN_CENTER);
            if (!riderReceipt.code.isEmpty()) d.text(riderReceipt.code, 42f, true, ReceiptDocument.ALIGN_CENTER);
            d.qr(riderReceipt.qr);
        }
        d.text(lang.ar(o.branch), 25.2f, true, ReceiptDocument.ALIGN_CENTER);
        d.text(formatDate(o.createdMs()) + "  " + formatTime(o.createdMs()), 27.6f, true, ReceiptDocument.ALIGN_CENTER);
        d.rule();

        d.text("العميل", 31f, true, ReceiptDocument.ALIGN_CENTER);
        String customerLine = safeOr(o.customerName(), "—") + (o.isVip() ? "   VIP" : "");
        d.text(customerLine, 36f, true, ReceiptDocument.ALIGN_CENTER);
        if (!safe(o.phone).trim().isEmpty()) d.text(o.phone, 28.8f, true, ReceiptDocument.ALIGN_CENTER);

        String address = formattedAddress(o);
        if (!address.isEmpty()) {
            d.feed(1);
            d.text("العنوان", 22f, true, ReceiptDocument.ALIGN_CENTER);
            d.text(address, 33.1f, true, ReceiptDocument.ALIGN_CENTER);
        }

        String details = safe(o.address.optString("details", "")).trim();
        if (!details.isEmpty()) d.text(details, 31.7f, true, ReceiptDocument.ALIGN_CENTER);

        d.feed(1);
        printPaymentBadge(d, o.payment);
        d.feed(1);

        long expectedMs = expectedTimeMs(o);
        d.text("الوقت المتوقع", 26.5f, false, ReceiptDocument.ALIGN_CENTER);
        d.text(formatTime(expectedMs), 37f, true, ReceiptDocument.ALIGN_CENTER);
        d.text(totalQty(o) + " عناصر", 19f, true, ReceiptDocument.ALIGN_CENTER);
        d.rule();


        for (OrderModel.OrderItem i : o.items) {
            addBitmapChunks(d, renderItemBlock(i));
        }

        String orderNotes = ReceiptText.dedupeOrderNotes(o.generalNotes);
        if (!orderNotes.isEmpty()) {
            d.rule();
            d.text("ملاحظة الطلب", 20f, true, ReceiptDocument.ALIGN_CENTER);
            d.text("** " + orderNotes + " **", 21f, true, ReceiptDocument.ALIGN_RIGHT);
        }

        d.rule();
        addBitmapChunks(d, renderTotalsBlock(o));
        d.strongRule();

        long recv = o.receivedMs() > 0 ? o.receivedMs() : o.createdMs();
        d.text("وقت استلام الفرع: " + formatTime(recv), 20.5f, false, ReceiptDocument.ALIGN_CENTER);
        d.text("وقت الطباعة: " + formatTime(System.currentTimeMillis()), 20.5f, false, ReceiptDocument.ALIGN_CENTER);
        return d;
    }

    ReceiptDocument renderTestDocument(String branch) {
        JSONObjectBuilder b = new JSONObjectBuilder();
        return renderDocument(new OrderModel(b.order(branch)), PrintContext.INITIAL, 1);
    }

    private void printPaymentBadge(ReceiptDocument d, String rawPayment) {
        String p = safe(rawPayment).trim();
        String low = p.toLowerCase(Locale.US);
        if (low.isEmpty() || low.contains("cash") || p.contains("نقد")) {
            // Cash is intentionally Arabic-only. Render it as a bitmap so the
            // border is a real rectangle and Arabic shaping is never affected
            // by the printer's native column/text layout.
            addBitmapChunks(d, renderPaymentBadgeBitmap("نقداً"));
            return;
        }

        String ar;
        String en;
        if (low.contains("card") || low.contains("visa") || low.contains("master")) {
            ar = "بطاقة";
            en = "CARD";
        } else {
            ar = lang.ar(p);
            en = p.toUpperCase(Locale.US);
        }
        String boxed = en.length() > 11 ? en.substring(0, 11) : en;
        int totalPad = Math.max(0, 11 - boxed.length());
        int leftPad = totalPad / 2;
        int rightPad = totalPad - leftPad;
        d.text(ar, 25f, true, ReceiptDocument.ALIGN_CENTER);
        d.text("+-------------+", 17f, true, ReceiptDocument.ALIGN_CENTER);
        d.text("| " + spaces(leftPad) + boxed + spaces(rightPad) + " |", 25f, true, ReceiptDocument.ALIGN_CENTER);
        d.text("+-------------+", 17f, true, ReceiptDocument.ALIGN_CENTER);
    }

    private Bitmap renderPaymentBadgeBitmap(String label) {
        final int boxW = 250;
        final int boxH = 72;
        final int topPad = 6;
        Bitmap out = Bitmap.createBitmap(PAPER_W, boxH + topPad * 2, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(out);
        c.drawColor(Color.WHITE);

        Paint border = new Paint(Paint.ANTI_ALIAS_FLAG);
        border.setColor(Color.BLACK);
        border.setStyle(Paint.Style.STROKE);
        border.setStrokeWidth(4f);
        float left = (PAPER_W - boxW) / 2f;
        c.drawRect(left, topPad, left + boxW, topPad + boxH, border);

        TextPaint text = thermalPaint(34f, true);
        text.setTextAlign(Paint.Align.CENTER);
        Paint.FontMetrics fm = text.getFontMetrics();
        float baseline = topPad + boxH / 2f - (fm.ascent + fm.descent) / 2f;
        c.drawText(safe(label), PAPER_W / 2f, baseline, text);
        makeThermalBlackWhite(out);
        return out;
    }

    private static long itemLineTotal(OrderModel.OrderItem i) {
        long unit = i.unitPrice > 0 ? i.unitPrice : i.basePrice;
        if (unit < 0) unit = 0;
        return unit * Math.max(1, i.qty);
    }

    private static int totalQty(OrderModel o) {
        int n = 0;
        for (OrderModel.OrderItem i : o.items) n += Math.max(1, i.qty);
        return n;
    }

    private static long expectedTimeMs(OrderModel o) {
        if ("later".equalsIgnoreCase(o.deliveryWhen)) {
            long scheduled = OrderModel.parseMs(o.scheduledAt);
            if (scheduled > 0) return scheduled;
        }
        long created = o.createdMs();
        if (created <= 0) created = System.currentTimeMillis();
        return created + Math.max(0, o.eta) * 60_000L;
    }

    private String formattedAddress(OrderModel o) {
        String area = lang.ar(safe(o.address.optString("area", "")).trim());
        String street = safe(o.address.optString("street", "")).trim();
        if (area.isEmpty()) return street;
        if (street.isEmpty()) return area;
        return area + " - " + street;
    }

    private Bitmap renderItemBlock(OrderModel.OrderItem item) {
        TextPaint titlePaint = thermalPaint(29f, true);
        TextPaint pricePaint = thermalPaint(25f, true);
        // Modifier text is deliberately 20% larger than the previous 22px size.
        TextPaint modifierPaint = thermalPaint(26.4f, false);
        TextPaint notePaint = thermalPaint(24f, true);

        String title = "× " + Math.max(1, item.qty) + "  " + lang.ar(item.name);
        StaticLayout titleLayout = rtlLayout(title, titlePaint, ITEM_RIGHT_COLUMN_W);
        int headerH = Math.max(titleLayout.getHeight(), lineHeight(pricePaint));
        List<StaticLayout> modifierLayouts = new ArrayList<>();
        int contentW = PAPER_W - BITMAP_MARGIN * 2;
        int h = 10 + headerH;
        for (OrderModel.Modifier m : item.modifiers) {
            String mt = (m.quantity > 1 ? m.quantity + " × " : "") + modifierText(m.name);
            if (m.price > 0) mt += "  (" + moneyNumber(m.price * m.quantity) + ")";
            StaticLayout l = rtlLayout(mt, modifierPaint, contentW);
            modifierLayouts.add(l);
            h += 5 + l.getHeight();
        }
        StaticLayout noteLayout = null;
        if (!safe(item.note).trim().isEmpty()) {
            noteLayout = rtlLayout("** " + item.note.trim() + " **", notePaint, contentW);
            h += 7 + noteLayout.getHeight();
        }
        h += 12;

        Bitmap out = Bitmap.createBitmap(PAPER_W, Math.max(48, h), Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(out);
        c.drawColor(Color.WHITE);
        int y = 10;

        c.save();
        c.translate(PAPER_W - BITMAP_MARGIN - ITEM_RIGHT_COLUMN_W, y);
        titleLayout.draw(c);
        c.restore();

        pricePaint.setTextAlign(Paint.Align.LEFT);
        Paint.FontMetrics pf = pricePaint.getFontMetrics();
        float priceBaseline = y + (headerH - (pf.bottom - pf.top)) / 2f - pf.top;
        c.drawText(moneyNumber(itemLineTotal(item)), BITMAP_MARGIN, priceBaseline, pricePaint);
        y += headerH;

        for (StaticLayout l : modifierLayouts) {
            y += 5;
            c.save();
            c.translate(BITMAP_MARGIN, y);
            l.draw(c);
            c.restore();
            y += l.getHeight();
        }
        if (noteLayout != null) {
            y += 7;
            c.save();
            c.translate(BITMAP_MARGIN, y);
            noteLayout.draw(c);
            c.restore();
            y += noteLayout.getHeight();
        }
        makeThermalBlackWhite(out);
        return out;
    }

    private Bitmap renderTotalsBlock(OrderModel o) {
        int rowH = 42;
        int rows = o.deliveryFee > 0 ? 3 : 2;
        int h = 12 + rows * rowH + 24;
        Bitmap out = Bitmap.createBitmap(PAPER_W, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(out);
        c.drawColor(Color.WHITE);

        TextPaint normal = thermalPaint(22f, false);
        TextPaint total = thermalPaint(29f, true);
        int y = 10;
        drawTotalRow(c, y, "المجموع الفرعي", money(o.subtotal), normal, rowH);
        y += rowH;
        if (o.deliveryFee > 0) {
            drawTotalRow(c, y, "التوصيل", money(o.deliveryFee), normal, rowH);
            y += rowH;
        }

        Paint rule = new Paint(Paint.ANTI_ALIAS_FLAG);
        rule.setColor(Color.BLACK);
        rule.setStrokeWidth(3f);
        c.drawLine(BITMAP_MARGIN, y + 2, PAPER_W - BITMAP_MARGIN, y + 2, rule);
        y += 10;
        drawTotalRow(c, y, "الإجمالي", money(o.finalTotal), total, rowH + 2);
        makeThermalBlackWhite(out);
        return out;
    }

    private static void drawTotalRow(Canvas c, int y, String label, String amount, TextPaint paint, int rowH) {
        int amountW = 170;
        int labelW = 172;
        StaticLayout amountLayout = ltrLayout(amount, paint, amountW);
        StaticLayout labelLayout = rtlLayout(label, paint, labelW);
        int contentH = Math.max(amountLayout.getHeight(), labelLayout.getHeight());
        int top = y + Math.max(0, (rowH - contentH) / 2);

        c.save();
        c.translate(BITMAP_MARGIN, top);
        amountLayout.draw(c);
        c.restore();

        c.save();
        c.translate(PAPER_W - BITMAP_MARGIN - labelW, top);
        labelLayout.draw(c);
        c.restore();
    }

    private static TextPaint thermalPaint(float px, boolean bold) {
        TextPaint p = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        p.setColor(Color.BLACK);
        p.setTextSize(px);
        p.setTypeface(bold ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        return p;
    }

    private static StaticLayout rtlLayout(String text, TextPaint paint, int width) {
        String value = safe(text);
        return StaticLayout.Builder.obtain(value, 0, value.length(), paint, Math.max(1, width))
                .setAlignment(Layout.Alignment.ALIGN_NORMAL)
                .setTextDirection(TextDirectionHeuristics.RTL)
                .setIncludePad(false)
                .setLineSpacing(1f, 1f)
                .build();
    }

    private static StaticLayout ltrLayout(String text, TextPaint paint, int width) {
        String value = safe(text);
        return StaticLayout.Builder.obtain(value, 0, value.length(), paint, Math.max(1, width))
                .setAlignment(Layout.Alignment.ALIGN_NORMAL)
                .setTextDirection(TextDirectionHeuristics.LTR)
                .setIncludePad(false)
                .setLineSpacing(1f, 1f)
                .build();
    }

    private static int lineHeight(TextPaint paint) {
        Paint.FontMetrics fm = paint.getFontMetrics();
        return Math.max(1, Math.round(fm.bottom - fm.top));
    }

    private static void addBitmapChunks(ReceiptDocument d, Bitmap bitmap) {
        if (bitmap == null) return;
        if (bitmap.getHeight() <= BITMAP_MAX_CHUNK_H) {
            d.bitmap(bitmap);
            return;
        }
        int y = 0;
        while (y < bitmap.getHeight()) {
            int h = Math.min(BITMAP_MAX_CHUNK_H, bitmap.getHeight() - y);
            Bitmap chunk = Bitmap.createBitmap(bitmap, 0, y, bitmap.getWidth(), h);
            d.bitmap(chunk);
            y += h;
        }
        bitmap.recycle();
    }

    private Bitmap renderLogo() {
        try (InputStream in = context.getAssets().open("city_center_receipt_logo.png")) {
            Bitmap src = BitmapFactory.decodeStream(in);
            if (src == null) return null;
            int lw = Math.min(LOGO_W, src.getWidth());
            int lh = Math.max(1, Math.round(src.getHeight() * (lw / (float) src.getWidth())));
            Bitmap scaled = Bitmap.createScaledBitmap(src, lw, lh, true);
            Bitmap out = Bitmap.createBitmap(PAPER_W, lh + 6, Bitmap.Config.ARGB_8888);
            Canvas canvas = new Canvas(out);
            canvas.drawColor(Color.WHITE);
            canvas.drawBitmap(scaled, (PAPER_W - lw) / 2f, 0, null);
            makeThermalBlackWhite(out);
            if (scaled != src) scaled.recycle();
            src.recycle();
            return out;
        } catch (Exception ignored) {
            return null;
        }
    }

    private static void makeThermalBlackWhite(Bitmap b) {
        if (b == null || b.isRecycled()) return;
        int width = b.getWidth();
        int[] row = new int[width];
        for (int py = 0; py < b.getHeight(); py++) {
            b.getPixels(row, 0, width, 0, py, width, 1);
            for (int x = 0; x < width; x++) {
                int color = row[x];
                int alpha = Color.alpha(color);
                if (alpha < 32) {
                    row[x] = Color.WHITE;
                    continue;
                }
                int r = Color.red(color), g = Color.green(color), bl = Color.blue(color);
                int lum = (r * 299 + g * 587 + bl * 114) / 1000;
                row[x] = lum < THERMAL_BLACK_THRESHOLD ? Color.BLACK : Color.WHITE;
            }
            b.setPixels(row, 0, width, 0, py, width, 1);
        }
    }

    private String modifierText(String en) {
        String t = lang.ar(en);
        return ReceiptText.formatArabicModifier(t, en);
    }

    private static String safe(String s) { return s == null ? "" : s; }
    private static String spaces(int n) { StringBuilder b = new StringBuilder(); for (int i=0;i<n;i++) b.append(' '); return b.toString(); }
    private static String safeOr(String s, String fallback) { String x = safe(s).trim(); return x.isEmpty() ? fallback : x; }
    private static String moneyNumber(long n) { return String.format(Locale.US, "%,d", n); }
    private static String money(long n) { return String.format(Locale.US, "%,d د.ع", n); }
    private static String formatDate(long ms) { if (ms <= 0) ms = System.currentTimeMillis(); return new SimpleDateFormat("dd.MM.yyyy", Locale.US).format(new Date(ms)); }
    private static String formatTime(long ms) { if (ms <= 0) ms = System.currentTimeMillis(); return new SimpleDateFormat("HH:mm", Locale.US).format(new Date(ms)); }

    static final class ReceiptDocument implements AutoCloseable {
        static final int ALIGN_LEFT = 0;
        static final int ALIGN_CENTER = 1;
        static final int ALIGN_RIGHT = 2;

        static final int KIND_BITMAP = 1;
        static final int KIND_NATIVE_TEXT = 2;
        static final int KIND_FEED = 3;
        static final int KIND_COLUMNS = 4;
        static final int KIND_QR = 5;

        final List<Part> parts = new ArrayList<>();

        void bitmap(Bitmap bitmap) { if (bitmap != null) parts.add(Part.bitmap(bitmap)); }
        void qr(String data) { parts.add(Part.qr(data)); }
        void text(String text, float fontSize, boolean bold, int alignment) {
            if (!safe(text).trim().isEmpty()) parts.add(Part.text(text, fontSize, bold, alignment));
        }
        void columns(String[] texts, int[] widths, int[] aligns, float fontSize, boolean bold) {
            if (texts == null || widths == null || aligns == null || texts.length == 0 || texts.length != widths.length || texts.length != aligns.length) return;
            parts.add(Part.columns(texts, widths, aligns, fontSize, bold));
        }
        void rule() { text(RULE, 17f, true, ALIGN_CENTER); }
        void strongRule() { text(STRONG_RULE, 17f, true, ALIGN_CENTER); }
        void feed(int lines) { if (lines > 0) parts.add(Part.feed(lines)); }

        @Override public void close() {
            for (Part p : parts) {
                if (p.bitmap != null && !p.bitmap.isRecycled()) p.bitmap.recycle();
            }
            parts.clear();
        }
    }

    static final class Part {
        final int kind;
        final Bitmap bitmap;
        final String text;
        final float fontSize;
        final boolean bold;
        final int alignment;
        final int feedLines;
        final String[] columnTexts;
        final int[] columnWidths;
        final int[] columnAligns;

        private Part(int kind, Bitmap bitmap, String text, float fontSize, boolean bold, int alignment, int feedLines,
                     String[] columnTexts, int[] columnWidths, int[] columnAligns) {
            this.kind = kind;
            this.bitmap = bitmap;
            this.text = text;
            this.fontSize = fontSize;
            this.bold = bold;
            this.alignment = alignment;
            this.feedLines = feedLines;
            this.columnTexts = columnTexts;
            this.columnWidths = columnWidths;
            this.columnAligns = columnAligns;
        }

        static Part bitmap(Bitmap b) { return new Part(ReceiptDocument.KIND_BITMAP, b, null, 0, false, ReceiptDocument.ALIGN_CENTER, 0, null, null, null); }
        static Part qr(String data) { return new Part(ReceiptDocument.KIND_QR, null, data, 0, false, ReceiptDocument.ALIGN_CENTER, 0, null, null, null); }
        static Part text(String s, float fontSize, boolean bold, int alignment) { return new Part(ReceiptDocument.KIND_NATIVE_TEXT, null, safe(s), fontSize, bold, alignment, 0, null, null, null); }
        static Part feed(int lines) { return new Part(ReceiptDocument.KIND_FEED, null, null, 0, false, ReceiptDocument.ALIGN_LEFT, lines, null, null, null); }
        static Part columns(String[] texts, int[] widths, int[] aligns, float fontSize, boolean bold) {
            String[] t = texts.clone();
            for (int i=0;i<t.length;i++) t[i]=safe(t[i]);
            return new Part(ReceiptDocument.KIND_COLUMNS, null, null, fontSize, bold, ReceiptDocument.ALIGN_LEFT, 0, t, widths.clone(), aligns.clone());
        }
    }

    private static final class JSONObjectBuilder {
        org.json.JSONObject order(String branch) {
            try {
                org.json.JSONObject o = new org.json.JSONObject();
                o.put("id", "TEST");
                o.put("orderNo", "7094");
                o.put("branch", branch);
                o.put("status", "accepted");
                o.put("createdAt", IsoTime.now());
                o.put("eta", 45);
                o.put("firstName", "محمد");
                o.put("lastName", "خيري");
                o.put("phone", "00000000000");
                o.put("payment", "Cash");
                o.put("subtotal", 14000);
                o.put("deliveryFee", 2500);
                o.put("finalTotal", 16500);
                org.json.JSONObject a = new org.json.JSONObject();
                a.put("area", "حي الجهاد");
                a.put("street", "شارع 12");
                a.put("details", "قرب الصيدلية");
                o.put("address", a);
                org.json.JSONArray items = new org.json.JSONArray();
                org.json.JSONObject i = new org.json.JSONObject();
                i.put("qty", 2);
                i.put("name", "Zinger Sandwich");
                i.put("sku", "CC-1003");
                i.put("basePrice", 7000);
                i.put("unitPrice", 7000);
                org.json.JSONArray mods = new org.json.JSONArray();
                org.json.JSONObject m = new org.json.JSONObject();
                m.put("name", "Extra Cheese");
                m.put("price", 0);
                mods.put(m);
                i.put("modifiers", mods);
                i.put("note", "صوص قليل");
                items.put(i);
                o.put("items", items);
                return o;
            } catch (Exception e) {
                return new org.json.JSONObject();
            }
        }
    }
}
