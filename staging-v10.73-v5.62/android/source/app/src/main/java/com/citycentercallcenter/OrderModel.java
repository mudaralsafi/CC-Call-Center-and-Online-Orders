package com.citycentercallcenter;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

final class OrderModel {
    // The branch sorts and displays the same timestamp format on every order update.
    // SimpleDateFormat is mutable, so each thread keeps its own formatter.
    private static final ThreadLocal<SimpleDateFormat> UTC_TIMESTAMP_FORMAT = new ThreadLocal<SimpleDateFormat>() {
        @Override protected SimpleDateFormat initialValue() {
            SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
            format.setTimeZone(TimeZone.getTimeZone("UTC"));
            return format;
        }
    };

    final JSONObject raw;
    final int contentVersion;
    final String id;
    final String orderNo;
    final String firstName;
    final String lastName;
    final String phone;
    final String branch;
    final String status;
    final String createdAt;
    final String branchReceivedAt;
    final String deliveryEstimateStartedAt;
    final String acceptedAt;
    final String dispatchedAt;
    final String deliveredAt;
    final String scheduledAt;
    final String deliveryWhen;
    final int eta;
    final int branchDelayMinutes;
    final long subtotal;
    final long deliveryFee;
    final long finalTotal;
    final String payment;
    final String generalNotes;
    final String customerNotes;
    final JSONObject address;
    final JSONObject customerFlags;
    final JSONObject revision;
    final boolean revisionAck;
    final List<OrderItem> items;
    final JSONArray statusHistory;
    final String cancelReason;
    final String cancelDetails;
    final String cancelNoticeAt;
    final JSONObject noteNotice;

    OrderModel(JSONObject o) {
        raw = deepCopy(o);
        contentVersion = Math.max(1, o.optInt("contentVersion", 1));
        id = str(o, "id");
        orderNo = strOr(o, "orderNo", id);
        firstName = str(o, "firstName");
        lastName = str(o, "lastName");
        phone = str(o, "phone");
        branch = str(o, "branch");
        status = normalizeStatus(strOr(o, "status", "waiting"));
        createdAt = str(o, "createdAt");
        branchReceivedAt = str(o, "branchReceivedAt");
        deliveryEstimateStartedAt = str(o, "deliveryEstimateStartedAt");
        acceptedAt = str(o, "acceptedAt");
        dispatchedAt = str(o, "dispatchedAt");
        deliveredAt = str(o, "deliveredAt");
        revision = o.optJSONObject("revision") == null ? null : deepCopy(o.optJSONObject("revision"));
        revisionAck = o.optBoolean("revisionAck", false) || revisionApprovedByHistory(o, revision);
        // Once the server materializes an approved snapshot into the top-level
        // order, that top-level object is the current source of truth. Later
        // notes must not be replaced by the older historical snapshot.
        JSONObject approvedSnapshot = revision != null && OrderContentSource.useApprovedSnapshot(revisionAck, revision.optString("materializedAt", ""))
            ? revision.optJSONObject("snapshot") : null;
        JSONObject content = approvedSnapshot == null ? o : approvedSnapshot;
        scheduledAt = str(content, "scheduledAt");
        deliveryWhen = strOr(content, "deliveryWhen", "now");
        eta = Math.max(0, content.optInt("eta", 45));
        branchDelayMinutes = Math.max(0, content.optInt("branchDelayMinutes", 0));
        subtotal = Math.round(content.optDouble("subtotal", 0));
        deliveryFee = Math.round(content.optDouble("deliveryFee", 0));
        finalTotal = Math.round(content.optDouble("finalTotal", 0));
        payment = strOr(content, "payment", "Cash");
        // revision.note is an internal audit/change summary (added items, quantity,
        // totals, and so on). It must never be rendered as an agent order note.
        generalNotes = ReceiptText.orderNotesForReceipt(
            str(content, "generalNotes"),
            revision == null ? "" : revision.optString("note", "")
        );
        customerNotes = str(o, "customerNotes");
        address = content.optJSONObject("address") == null ? new JSONObject() : deepCopy(content.optJSONObject("address"));
        customerFlags = o.optJSONObject("customerFlags") == null ? new JSONObject() : deepCopy(o.optJSONObject("customerFlags"));
        statusHistory = o.optJSONArray("statusHistory") == null ? new JSONArray() : deepCopy(o.optJSONArray("statusHistory"));
        cancelReason = str(o, "cancelReason");
        cancelDetails = str(o, "cancelDetails");
        cancelNoticeAt = str(o, "cancelNoticeAt");
        noteNotice = o.optJSONObject("noteNotice") == null ? null : deepCopy(o.optJSONObject("noteNotice"));
        JSONArray arr = content.optJSONArray("items");
        ArrayList<OrderItem> list = new ArrayList<>();
        if (arr != null) for (int i=0;i<arr.length();i++) {
            JSONObject item = arr.optJSONObject(i);
            if (item != null) list.add(new OrderItem(item));
        }
        items = Collections.unmodifiableList(list);
    }

    String customerName() { return (firstName + " " + lastName).trim(); }
    boolean isVip() { return customerFlags.optBoolean("vip", false); }
    boolean isActive() { return "waiting".equals(status) || "accepted".equals(status) || "dispatched".equals(status); }
    boolean isDelivered() { return "delivered".equals(status); }
    boolean isCancelled() { return "cancelled".equals(status); }
    boolean isFailedDelivery() { return "failed".equals(status); }
    private static boolean revisionApprovedByHistory(JSONObject order, JSONObject revision) {
        if (order == null || revision == null) return false;
        JSONArray history = order.optJSONArray("statusHistory");
        if (history == null) return false;
        long revisionAt = parseMs(revision.optString("at", ""));
        // An undated/malformed current revision cannot safely inherit approval from an
        // older revision. Keep it pending until the server provides an exact ack.
        if (revisionAt <= 0) return false;
        for (int i = history.length() - 1; i >= 0; i--) {
            JSONObject h = history.optJSONObject(i); if (h == null) continue;
            String status = h.optString("status", "").trim().toLowerCase(Locale.US);
            if (!status.startsWith("revision approved by branch")) continue;
            long approvedAt = parseMs(h.optString("at", ""));
            if (approvedAt > 0 && approvedAt >= revisionAt) return true;
        }
        return false;
    }

    boolean hasPendingRevision() { return revision != null && !revisionAck; }
    boolean hasPendingBranchEvent() { return hasPendingRevision() || hasPendingNoteNotice(); }
    String revisionText() { return revision == null ? "" : revision.optString("note", ""); }
    boolean needsCancellationAck() { return isCancelled() && !cancelNoticeAt.isEmpty() && !historyHasPrefix("cancellation notification acknowledged"); }
    String noteNoticeId() {
        if (noteNotice == null) return "";
        String id = noteNotice.optString("id", "").trim();
        if (!id.isEmpty()) return id;
        String at = noteNotice.optString("at", "").trim();
        if (!at.isEmpty()) return at;
        // Malformed legacy notices still need a stable, non-empty acknowledgement
        // key; otherwise "note acknowledged:" would suppress every later notice
        // that also omitted id/at.
        return AppState.noticeIdentity(raw, "note");
    }
    boolean hasPendingNoteNotice() {
        if (noteNotice == null) return false;
        // A note created as part of the same revision is represented in revision.snapshot.
        // The revision approval is the single branch action for that event; showing a second
        // note dialog after approval would ask staff to acknowledge the same change twice.
        if (isRevisionBackedNoteNotice()) return false;
        String id = noteNoticeId();
        return !historyHasPrefix("note acknowledged:" + id);
    }
    String noteNoticeText() { return noteNotice == null ? "" : noteNotice.optString("text", ""); }
    String branchNoteText(boolean arabic) {
        JSONObject previous = revisionAck && revision != null && revision.optString("materializedAt", "").isEmpty()
            ? revision.optJSONObject("snapshot") : null;
        return BranchNoteText.display(noteNoticeText(), (previous == null ? raw : previous).optString("generalNotes", ""), arabic);
    }
    private boolean isRevisionBackedNoteNotice() {
        return AppState.noteNoticeRepresentsRevision(raw);
    }
    private boolean historyHasPrefix(String prefix) {
        String p = prefix == null ? "" : prefix.toLowerCase(Locale.US);
        for (int i=0;i<statusHistory.length();i++) {
            JSONObject h=statusHistory.optJSONObject(i); if(h==null)continue;
            String st=h.optString("status","").toLowerCase(Locale.US);
            if(st.startsWith(p)) return true;
        }
        return false;
    }

    long createdMs() { return parseMs(createdAt); }
    long expectedDeliveryMs(long fallbackNow) {
        boolean scheduled = "later".equalsIgnoreCase(deliveryWhen);
        long booked = scheduled ? bookedDeliveryMs() : 0;
        if (booked > 0) return booked;
        long start = createdMs();
        if (!scheduled) {
            start = Math.max(start, Math.max(parseMs(branchReceivedAt), parseMs(deliveryEstimateStartedAt)));
        }
        return (start > 0 ? start : fallbackNow) + eta * 60_000L;
    }
    private long bookedDeliveryMs() {
        String booking = scheduledAt.replace(' ', 'T');
        if (booking.matches("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?:Z|[+-]\\d{2}:?\\d{2})?")) {
            booking = booking.substring(0, 16) + ":00" + booking.substring(16);
        }
        // Bookings without a timezone came from the Baghdad-local order form.
        if (booking.matches("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?")) {
            booking += "+03:00";
        }
        return parseMs(booking);
    }
    long receivedMs() {
        long r = parseMs(branchReceivedAt);
        if (r > 0) return r;
        if ("later".equalsIgnoreCase(deliveryWhen)) {
            long sched = bookedDeliveryMs();
            long created = createdMs();
            if (sched > 0) return Math.max(created, sched - (long)eta * 60_000L);
        }
        return createdMs();
    }
    long deliveredMs() { long x=parseMs(deliveredAt); return x>0?x:lastStatusTime("delivered"); }
    long cancelledMs() { return lastStatusTime("cancelled"); }

    boolean dueNow(long now) {
        if (!"later".equalsIgnoreCase(deliveryWhen)) return true;
        long scheduled = bookedDeliveryMs();
        if (scheduled <= 0) return true;
        return scheduled - now <= Math.max(15, eta) * 60_000L;
    }

    String elapsedText(Language lang, long now) {
        long start = receivedMs();
        if (start <= 0) start = createdMs();
        long diff = Math.max(0, now - start);
        long sec = diff / 1000L;
        long h = sec / 3600L; sec %= 3600L; long m=sec/60L; long s=sec%60L;
        String clock = h > 0 ? String.format(Locale.US, "%02d:%02d:%02d", h,m,s) : String.format(Locale.US, "%02d:%02d",m,s);
        return lang.isArabic() ? "منذ " + clock : clock + " elapsed";
    }

    String placedDate() {
        long ms=createdMs(); if(ms<=0)return "—";
        return new SimpleDateFormat("dd-MM-yyyy", Locale.US).format(new Date(ms));
    }
    String placedTime() {
        long ms=createdMs(); if(ms<=0)return "—";
        return new SimpleDateFormat("HH:mm", Locale.US).format(new Date(ms));
    }

    String addressText(Language lang) {
        ArrayList<String> p=new ArrayList<>();
        add(p, address.optString("area", ""), lang); add(p,address.optString("street", ""),lang); add(p,address.optString("details", ""),lang);
        if (p.isEmpty()) return "—";
        StringBuilder b=new StringBuilder(); for(String x:p){if(b.length()>0)b.append("، ");b.append(x);} return b.toString();
    }
    private static void add(List<String> list,String x,Language lang){if(x!=null&&!x.trim().isEmpty())list.add(lang.display(x.trim()));}

    String fingerprint() {
        StringBuilder b=new StringBuilder();
        b.append(id).append('|').append(status).append('|').append(revisionAck).append('|').append(revisionText()).append('|').append(needsCancellationAck()).append('|').append(hasPendingNoteNotice()).append('|').append(noteNoticeId()).append('|').append(noteNoticeText()).append('|').append(finalTotal);
        for(OrderItem i:items)b.append('|').append(i.fingerprint());
        return b.toString();
    }

    private long lastStatusTime(String prefix) {
        long best=0;
        for(int i=0;i<statusHistory.length();i++) {
            JSONObject h=statusHistory.optJSONObject(i); if(h==null)continue;
            String s=h.optString("status","").toLowerCase(Locale.US);
            if(s.startsWith(prefix))best=Math.max(best,parseMs(h.optString("at","")));
        }
        return best;
    }

    static String normalizeStatus(String s) {
        String x=s==null?"waiting":s.trim().toLowerCase(Locale.US);
        if("preparing".equals(x)||"ready".equals(x))return "accepted";
        if("failed_delivery".equals(x))return "failed";
        return x;
    }

    static long parseMs(String iso) {
        if (iso == null || iso.trim().isEmpty()) return 0;
        try {
            String x=iso.trim();
            String main=x.length()>=19?x.substring(0,19):x;
            long ms=UTC_TIMESTAMP_FORMAT.get().parse(main).getTime();
            int dot=x.indexOf('.',19);
            if(dot==19){int j=20;while(j<x.length()&&Character.isDigit(x.charAt(j)))j++;String frac=x.substring(20,j);if(!frac.isEmpty()){while(frac.length()<3)frac+="0";if(frac.length()>3)frac=frac.substring(0,3);ms+=Integer.parseInt(frac);}}
            if(x.endsWith("Z")||x.endsWith("z"))return ms;
            int signPos=-1;for(int i=Math.max(19,x.length()-6);i<x.length();i++){char ch=x.charAt(i);if((ch=='+'||ch=='-')&&i>18){signPos=i;break;}}
            if(signPos>0){int sign=x.charAt(signPos)=='+'?1:-1;String off=x.substring(signPos+1).replace(":","");if(off.length()>=4){int hh=Integer.parseInt(off.substring(0,2)),mm=Integer.parseInt(off.substring(2,4));ms-=sign*(hh*60L+mm)*60_000L;}}
            return ms;
        } catch(Exception ignored) { return 0; }
    }

    static String str(JSONObject o,String k){return o==null?"":o.optString(k,"").trim();}
    static String strOr(JSONObject o,String k,String d){String x=str(o,k);return x.isEmpty()?d:x;}
    static JSONObject deepCopy(JSONObject o){try{return o==null?new JSONObject():new JSONObject(o.toString());}catch(Exception e){return new JSONObject();}}
    static JSONArray deepCopy(JSONArray a){try{return a==null?new JSONArray():new JSONArray(a.toString());}catch(Exception e){return new JSONArray();}}

    static final class OrderItem {
        final JSONObject raw;
        final String sku;
        final String name;
        final String category;
        final int qty;
        final String note;
        final long basePrice;
        final long unitPrice;
        final List<Modifier> modifiers;
        OrderItem(JSONObject x) {
            raw=deepCopy(x); sku=str(x,"sku"); name=str(x,"name"); category=str(x,"category"); qty=Math.max(1,x.optInt("qty",1)); note=str(x,"note");
            basePrice=Math.round(x.optDouble("basePrice",0)); unitPrice=Math.round(x.optDouble("unitPrice",basePrice));
            ArrayList<Modifier> m=new ArrayList<>(); JSONArray a=x.optJSONArray("modifiers");
            if(a!=null)for(int i=0;i<a.length();i++){JSONObject z=a.optJSONObject(i);if(z!=null)m.add(new Modifier(z));}
            modifiers=Collections.unmodifiableList(m);
        }
        String fingerprint(){StringBuilder b=new StringBuilder(sku+":"+qty+":"+note+":"+unitPrice);for(Modifier m:modifiers)b.append(':').append(m.name).append('x').append(m.quantity);return b.toString();}
    }
    static final class Modifier {
        final String name;
        final long price;
        final int quantity;
        final boolean repeatable;

        Modifier(JSONObject x) {
            name = str(x, "name");
            price = Math.round(x.optDouble("price", 0));
            quantity = Math.max(1, x.optInt("quantity", x.optInt("qty", 1)));
            repeatable = x.optBoolean("repeatable", false);
        }

        String quantityLabel(String localizedName) {
            return repeatable || quantity > 1 ? quantity + " × " + localizedName : localizedName;
        }
    }
}
