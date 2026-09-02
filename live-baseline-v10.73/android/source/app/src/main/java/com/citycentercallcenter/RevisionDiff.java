package com.citycentercallcenter;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Builds a human-readable, deterministic diff for a pending revision snapshot. */
final class RevisionDiff {
    enum Kind { ADDED, REMOVED, CHANGED, INFO }

    static final class Change {
        final String section;
        final String labelEn;
        final String labelAr;
        final String before;
        final String after;
        final Kind kind;

        Change(String section, String labelEn, String labelAr, String before, String after, Kind kind) {
            this.section = section;
            this.labelEn = labelEn;
            this.labelAr = labelAr;
            this.before = clean(before);
            this.after = clean(after);
            this.kind = kind;
        }
    }

    private RevisionDiff() { }

    static List<Change> between(OrderModel order) {
        ArrayList<Change> out = new ArrayList<>();
        if (order == null || order.revision == null) return out;
        JSONObject before = order.raw;
        JSONObject after = order.revision.optJSONObject("snapshot");
        if (after == null) {
            String note = order.revisionText();
            if (!clean(note).isEmpty()) out.add(new Change("summary", "Agent note", "ملاحظة الموظف", "", note, Kind.INFO));
            return out;
        }

        compareText(out, "order", "Order notes", "ملاحظات الطلب",
                ReceiptText.dedupeOrderNotes(before.optString("generalNotes", "")),
                ReceiptText.dedupeOrderNotes(after.optString("generalNotes", "")));
        compareText(out, "order", "Address", "العنوان", address(before.optJSONObject("address")), address(after.optJSONObject("address")));
        compareText(out, "order", "Assigned branch", "الفرع المستلم", before.optString("branch", ""), after.optString("branch", ""));
        compareText(out, "order", "Delivery time", "موعد التوصيل", deliveryTime(before), deliveryTime(after));
        compareNumber(out, "order", "ETA", "الوقت المتوقع", before, after, "eta", " min");
        compareText(out, "order", "Payment", "طريقة الدفع", before.optString("payment", ""), after.optString("payment", ""));
        compareNumber(out, "order", "Subtotal", "المجموع الفرعي", before, after, "subtotal", " IQD");
        compareNumber(out, "order", "Delivery fee", "أجور التوصيل", before, after, "deliveryFee", " IQD");
        compareNumber(out, "order", "Total", "الإجمالي", before, after, "finalTotal", " IQD");
        compareItems(out, before.optJSONArray("items"), after.optJSONArray("items"));

        if (out.isEmpty()) {
            String note = order.revisionText();
            out.add(new Change("summary", "Change summary", "ملخص التعديل", "", clean(note).isEmpty() ? "Order data refreshed" : note, Kind.INFO));
        }
        return out;
    }

    private static void compareItems(List<Change> out, JSONArray beforeArray, JSONArray afterArray) {
        Map<String, JSONObject> before = itemMap(beforeArray);
        Map<String, JSONObject> after = itemMap(afterArray);
        for (Map.Entry<String, JSONObject> entry : before.entrySet()) {
            JSONObject oldItem = entry.getValue();
            JSONObject newItem = after.remove(entry.getKey());
            String name = itemName(oldItem);
            if (newItem == null) {
                out.add(new Change("items", "Removed item", "مادة محذوفة", itemSummary(oldItem), "", Kind.REMOVED));
                continue;
            }
            String nextName = itemName(newItem);
            if (!same(name, nextName)) compareText(out, "items", "Item name", "اسم المادة", name, nextName);
            compareItemNumber(out, name, "Quantity", "الكمية", oldItem, newItem, "qty", "");
            compareText(out, "items", name + " — Modifiers", name + " — الإضافات", modifiers(oldItem), modifiers(newItem));
            compareText(out, "items", name + " — Item note", name + " — ملاحظة المادة", oldItem.optString("note", ""), newItem.optString("note", ""));
            compareItemNumber(out, name, "Unit price", "سعر الوحدة", oldItem, newItem, "unitPrice", " IQD");
        }
        for (JSONObject item : after.values()) {
            out.add(new Change("items", "Added item", "مادة مضافة", "", itemSummary(item), Kind.ADDED));
        }
    }

    private static Map<String, JSONObject> itemMap(JSONArray array) {
        LinkedHashMap<String, JSONObject> out = new LinkedHashMap<>();
        LinkedHashMap<String, Integer> occurrences = new LinkedHashMap<>();
        if (array == null) return out;
        for (int i = 0; i < array.length(); i++) {
            JSONObject item = array.optJSONObject(i);
            if (item == null) continue;
            String stable = first(item, "lineId", "itemId", "id");
            if (stable.isEmpty()) stable = "sku:" + item.optString("sku", item.optString("name", "item"));
            int occurrence = occurrences.containsKey(stable) ? occurrences.get(stable) + 1 : 1;
            occurrences.put(stable, occurrence);
            out.put(stable + "#" + occurrence, item);
        }
        return out;
    }

    private static void compareItemNumber(List<Change> out, String itemName, String en, String ar,
                                          JSONObject before, JSONObject after, String key, String suffix) {
        long oldValue = Math.round(before.optDouble(key, "qty".equals(key) ? 1 : 0));
        long newValue = Math.round(after.optDouble(key, "qty".equals(key) ? 1 : 0));
        if (oldValue == newValue) return;
        out.add(new Change("items", itemName + " — " + en, itemName + " — " + ar,
                format(oldValue) + suffix, format(newValue) + suffix, Kind.CHANGED));
    }

    private static void compareNumber(List<Change> out, String section, String en, String ar,
                                      JSONObject before, JSONObject after, String key, String suffix) {
        long oldValue = Math.round(before.optDouble(key, 0));
        long newValue = Math.round(after.optDouble(key, 0));
        if (oldValue == newValue) return;
        out.add(new Change(section, en, ar, format(oldValue) + suffix, format(newValue) + suffix, Kind.CHANGED));
    }

    private static void compareText(List<Change> out, String section, String en, String ar, String before, String after) {
        String oldValue = clean(before), newValue = clean(after);
        if (same(oldValue, newValue)) return;
        Kind kind = oldValue.isEmpty() ? Kind.ADDED : newValue.isEmpty() ? Kind.REMOVED : Kind.CHANGED;
        out.add(new Change(section, en, ar, oldValue, newValue, kind));
    }

    private static String itemSummary(JSONObject item) {
        StringBuilder out = new StringBuilder();
        out.append(Math.max(1, item.optInt("qty", 1))).append(" × ").append(itemName(item));
        String modifiers = modifiers(item), note = clean(item.optString("note", ""));
        if (!modifiers.isEmpty()) out.append("\n").append(modifiers);
        if (!note.isEmpty()) out.append("\n").append(note);
        return out.toString();
    }

    private static String modifiers(JSONObject item) {
        JSONArray values = item == null ? null : item.optJSONArray("modifiers");
        if (values == null) return "";
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < values.length(); i++) {
            JSONObject modifier = values.optJSONObject(i);
            if (modifier == null) continue;
            String name = clean(modifier.optString("name", ""));
            if (name.isEmpty()) continue;
            if (out.length() > 0) out.append("، ");
            int quantity = Math.max(1, modifier.optInt("quantity", modifier.optInt("qty", 1)));
            if (quantity > 1) out.append(quantity).append(" × ");
            out.append(name);
            long price = Math.round(modifier.optDouble("price", 0));
            if (price != 0) out.append(" (").append(format(price * quantity)).append(" IQD)");
        }
        return out.toString();
    }

    private static String itemName(JSONObject item) {
        if (item == null) return "Item";
        String name = clean(item.optString("name", ""));
        return name.isEmpty() ? clean(item.optString("sku", "Item")) : name;
    }

    private static String address(JSONObject value) {
        if (value == null) return "";
        StringBuilder out = new StringBuilder();
        append(out, value.optString("area", ""));
        append(out, value.optString("street", ""));
        append(out, value.optString("details", ""));
        return out.toString();
    }

    private static String deliveryTime(JSONObject value) {
        if (value == null) return "";
        String when = clean(value.optString("deliveryWhen", "now"));
        if ("later".equalsIgnoreCase(when)) return clean(value.optString("scheduledAt", ""));
        return "Now";
    }

    private static void append(StringBuilder out, String value) {
        String clean = clean(value);
        if (clean.isEmpty()) return;
        if (out.length() > 0) out.append("، ");
        out.append(clean);
    }

    private static String first(JSONObject value, String... keys) {
        for (String key : keys) {
            String candidate = clean(value.optString(key, ""));
            if (!candidate.isEmpty()) return candidate;
        }
        return "";
    }

    private static boolean same(String left, String right) {
        return clean(left).equals(clean(right));
    }

    private static String clean(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", " ");
    }

    private static String format(long value) {
        return String.format(Locale.US, "%,d", value);
    }
}
