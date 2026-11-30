package com.citycentercallcenter;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/** Shared display formatting: Arabic copy with Western/English digits. */
final class DisplayFormat {
    private static final TimeZone BAGHDAD = TimeZone.getTimeZone("Asia/Baghdad");

    private DisplayFormat() { }

    static String englishDigits(String value) {
        if (value == null || value.isEmpty()) return value == null ? "" : value;
        StringBuilder out = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c >= '\u0660' && c <= '\u0669') c = (char) ('0' + (c - '\u0660'));
            else if (c >= '\u06F0' && c <= '\u06F9') c = (char) ('0' + (c - '\u06F0'));
            out.append(c);
        }
        return out.toString();
    }

    static String baghdadDateTime(String iso, boolean arabic) {
        long ms = OrderModel.parseMs(iso);
        return baghdadDateTime(ms, arabic);
    }

    static String baghdadDateTime(long ms, boolean arabic) {
        if (ms <= 0L) return "—";
        SimpleDateFormat formatter = new SimpleDateFormat(arabic ? "dd/MM/yyyy، hh:mm a" : "dd/MM/yyyy, hh:mm a", Locale.US);
        formatter.setTimeZone(BAGHDAD);
        String text = formatter.format(new Date(ms));
        if (arabic) text = text.replace("AM", "ص").replace("PM", "م");
        return englishDigits(text);
    }

    static String orderMeta(String phone, long createdMs, boolean arabic) {
        String safePhone = phone == null || phone.trim().isEmpty() ? "—" : phone.trim();
        String separator = arabic ? "  •  " : "  •  ";
        return englishDigits(safePhone + separator + baghdadDateTime(createdMs, arabic));
    }

    static String minutes(int minutes, boolean arabic) {
        int safe = Math.max(0, minutes);
        return englishDigits(arabic ? safe + " دقيقة" : safe + " min");
    }

    static String lastSync(long ms, boolean arabic) {
        if (ms <= 0L) return arabic ? "لم تتم مزامنة ناجحة بعد" : "No successful sync yet";
        return (arabic ? "آخر مزامنة " : "Last sync ") + baghdadTime(ms);
    }

    static String baghdadTime(long ms) {
        if (ms <= 0L) return "—";
        SimpleDateFormat formatter = new SimpleDateFormat("HH:mm", Locale.US);
        formatter.setTimeZone(BAGHDAD);
        return formatter.format(new Date(ms));
    }
}
