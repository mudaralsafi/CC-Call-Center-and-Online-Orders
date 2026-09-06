package com.citycentercallcenter;

import org.json.JSONObject;

/** Immutable receipt snapshot metadata. Never fetches current order state. */
final class RiderReceiptData {
    final String qr;
    final String code;
    private RiderReceiptData(String qr, String code) { this.qr = qr; this.code = code; }
    static RiderReceiptData from(JSONObject value) {
        if (value == null) return null;
        String qr = value.optString("qr", "");
        if (!qr.matches("ccr1:staging:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")) return null;
        String code = value.optString("code", "");
        if (!code.matches("[0-9]{4}")) code = "";
        return new RiderReceiptData(qr, code);
    }
}
