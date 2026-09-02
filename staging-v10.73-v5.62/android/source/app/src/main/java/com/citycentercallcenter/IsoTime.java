package com.citycentercallcenter;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/** ISO-8601 UTC timestamps that work on every supported Android version. */
final class IsoTime {
    private static final String PATTERN = "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'";

    private IsoTime() { }

    static String now() {
        return format(System.currentTimeMillis());
    }

    static String format(long epochMs) {
        SimpleDateFormat formatter = new SimpleDateFormat(PATTERN, Locale.US);
        formatter.setTimeZone(TimeZone.getTimeZone("UTC"));
        return formatter.format(new Date(epochMs));
    }
}
