package com.citycentercallcenter;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Map;
import java.util.TreeMap;

/** Pure-Java canonical hashing for revisions and operational notices. */
final class RevisionIdentity {
    private static final char[] HEX = "0123456789abcdef".toCharArray();

    private RevisionIdentity() { }

    static String strong(String kind, String orderId, Object immutablePayload) {
        String domain = clean(kind);
        // Order ids are opaque server values. Do not trim or otherwise normalize them: exact
        // identity is more important than making a malformed id look tidy.
        String id = orderId == null ? "" : orderId;
        return domain + ":v2:" + sha256(id + "\n" + canonical(immutablePayload));
    }

    static String legacyRevision(String orderId, String at, String note) {
        // This intentionally reproduces the v5.41 fingerprint byte-for-byte. In particular,
        // whitespace in a legacy revision note must remain significant or existing durable
        // acknowledgements would stop matching after the upgrade.
        return String.valueOf(orderId) + "|" + (at == null ? "" : at) + "|" + (note == null ? "" : note);
    }

    static String canonical(Object value) {
        StringBuilder out = new StringBuilder();
        appendCanonical(out, value);
        return out.toString();
    }

    private static void appendCanonical(StringBuilder out, Object value) {
        if (value == null) {
            out.append("null");
        } else if (value instanceof String || value instanceof Character) {
            appendQuoted(out, String.valueOf(value));
        } else if (value instanceof Boolean) {
            out.append(Boolean.TRUE.equals(value) ? "true" : "false");
        } else if (value instanceof Number) {
            out.append(canonicalNumber((Number) value));
        } else if (value instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<Object, Object> map = (Map<Object, Object>) value;
            TreeMap<String,Object> sorted = new TreeMap<>();
            for (Map.Entry<Object,Object> entry : map.entrySet()) {
                sorted.put(String.valueOf(entry.getKey()), entry.getValue());
            }
            out.append('{');
            boolean first = true;
            for (Map.Entry<String,Object> entry : sorted.entrySet()) {
                if (!first) out.append(',');
                first = false;
                appendQuoted(out, entry.getKey());
                out.append(':');
                appendCanonical(out, entry.getValue());
            }
            out.append('}');
        } else if (value instanceof Iterable) {
            out.append('[');
            boolean first = true;
            for (Object item : (Iterable<?>) value) {
                if (!first) out.append(',');
                first = false;
                appendCanonical(out, item);
            }
            out.append(']');
        } else if (value.getClass().isArray()) {
            out.append('[');
            int length = java.lang.reflect.Array.getLength(value);
            for (int i = 0; i < length; i++) {
                if (i > 0) out.append(',');
                appendCanonical(out, java.lang.reflect.Array.get(value, i));
            }
            out.append(']');
        } else {
            // Callers convert JSON containers to Map/List first. Quoting an unknown scalar is
            // deterministic and safer than relying on an implementation-specific toString shape.
            appendQuoted(out, String.valueOf(value));
        }
    }

    private static String canonicalNumber(Number value) {
        try {
            BigDecimal n = new BigDecimal(value.toString()).stripTrailingZeros();
            if (n.compareTo(BigDecimal.ZERO) == 0) return "0";
            return n.toPlainString();
        } catch (RuntimeException ignored) {
            return value.toString();
        }
    }

    private static void appendQuoted(StringBuilder out, String value) {
        out.append('"');
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '"': out.append("\\\""); break;
                case '\\': out.append("\\\\"); break;
                case '\b': out.append("\\b"); break;
                case '\f': out.append("\\f"); break;
                case '\n': out.append("\\n"); break;
                case '\r': out.append("\\r"); break;
                case '\t': out.append("\\t"); break;
                default:
                    if (c < 0x20) {
                        out.append("\\u");
                        out.append(HEX[(c >>> 12) & 0xf]);
                        out.append(HEX[(c >>> 8) & 0xf]);
                        out.append(HEX[(c >>> 4) & 0xf]);
                        out.append(HEX[c & 0xf]);
                    } else {
                        out.append(c);
                    }
            }
        }
        out.append('"');
    }

    private static String sha256(String value) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            char[] encoded = new char[hash.length * 2];
            for (int i = 0; i < hash.length; i++) {
                int b = hash[i] & 0xff;
                encoded[i * 2] = HEX[b >>> 4];
                encoded[i * 2 + 1] = HEX[b & 0xf];
            }
            return new String(encoded);
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException("SHA-256 is unavailable", impossible);
        }
    }

    private static String clean(String value) { return value == null ? "" : value.trim(); }
}
