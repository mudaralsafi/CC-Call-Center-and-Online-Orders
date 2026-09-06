package com.citycentercallcenter;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

final class ApiClient {
    static final String BASE = "https://crtaidddnnybksaupidx.supabase.co/functions/v1";
    static final String LIVE = BASE + "/city-center-live-api-v3";
    // Read-only sync can go straight to the core live API. v3 proxies these routes through
    // another Edge Function hop; bypassing that hop cuts order-arrival latency on branch devices.
    // Android does not consume cc6_branches from /changes, so correctness is unchanged.
    static final String LIVE_SYNC = BASE + "/city-center-live-api";
    static final String ORDER = BASE + "/city-center-order-api";
    static final String BRANCH = BASE + "/city-center-branch-ops-api";
    static final String UI_CONFIG = BASE + "/city-center-android-ui-config";
    static final String SESSION_PERSIST = BASE + "/city-center-session-persistence";
    static final String DEVICE_HEALTH = BASE + "/city-center-device-health-api";

    static final class Result {
        final int status;
        final JSONObject body;
        final String raw;
        Result(int status, JSONObject body, String raw) {
            this.status = status; this.body = body == null ? new JSONObject() : body; this.raw = raw == null ? "" : raw;
        }
        boolean ok() { return status >= 200 && status < 300; }
        String error(String fallback) {
            String e = body.optString("error", "").trim();
            return e.isEmpty() ? fallback : e;
        }
    }

    Result login(String username, String password) throws Exception {
        JSONObject b = new JSONObject(); b.put("username", username); b.put("password", password);
        return request(LIVE + "/login", "POST", null, b);
    }

    Result extendSession(String token) throws Exception { return request(SESSION_PERSIST, "POST", token, new JSONObject()); }
    Result logout(String token) throws Exception { return request(LIVE + "/logout", "POST", token, new JSONObject()); }
    Result uiConfig() throws Exception { return request(UI_CONFIG, "GET", null, null); }
    private String checkpointToken = "", ordersCheckpoint = "";
    synchronized Result bootstrap(String token) throws Exception {
        Result result=request(LIVE_SYNC + "/bootstrap?ordersScope=working-v1", "GET", token, null);
        if(result.ok()&&(result.body.optJSONObject("state")==null||result.body.optJSONObject("versions")==null))throw new IllegalStateException("Invalid bootstrap response");
        return result;
    }
    synchronized Result changes(String token, String cursor) throws Exception {
        String c = cursor == null ? "" : cursor;
        String checkpoint=token.equals(checkpointToken)?ordersCheckpoint:"";
        Result result=request(LIVE_SYNC + "/changes?ordersScope=working-v1&since=" + URLEncoder.encode(c, "UTF-8") + "&ordersCheckpoint=" + URLEncoder.encode(checkpoint,"UTF-8"), "GET", token, null);
        if(result.ok()&&result.body.optJSONArray("rows")==null)throw new IllegalStateException("Invalid synchronization response");
        return result;
    }
    synchronized void acknowledgeOrdersCheckpoint(String token,Result result) {
        if(result.ok()){checkpointToken=token;ordersCheckpoint=result.body.optString("ordersCheckpoint","");}
    }

    Result orderHistory(String token,String kind,String query,String date,JSONObject cursor) throws Exception {
        String url=LIVE_SYNC+"/order-history?kind="+URLEncoder.encode(kind,"UTF-8")+"&query="+URLEncoder.encode(query,"UTF-8")+"&date="+URLEncoder.encode(date,"UTF-8");
        if(cursor!=null)url+="&cursor="+URLEncoder.encode(cursor.toString(),"UTF-8");
        Result result=request(url,"GET",token,null);
        if(result.ok()&&result.body.optJSONArray("rows")==null)throw new IllegalStateException("Invalid history response");
        return result;
    }

    Result updateState(String token, String key, JSONObject value, String expectedUpdatedAt) throws Exception {
        JSONObject b = new JSONObject(); b.put("key", key); b.put("value", value);
        if (expectedUpdatedAt != null && !expectedUpdatedAt.isEmpty()) b.put("expectedUpdatedAt", expectedUpdatedAt);
        return request(LIVE + "/state", "PUT", token, b);
    }

    Result transition(String token, String orderId, String expectedStatus, int expectedContentVersion, String newStatus, String reasonId, String cancelReason, String cancelDetails) throws Exception {
        JSONObject b = new JSONObject();
        b.put("orderId", orderId); b.put("expectedStatus", expectedStatus); b.put("newStatus", newStatus);
        b.put("expectedContentVersion", Math.max(1, expectedContentVersion));
        if (reasonId != null && !reasonId.isEmpty()) b.put("reasonId", reasonId);
        if (cancelReason != null) b.put("cancelReason", cancelReason);
        if (cancelDetails != null) b.put("cancelDetails", cancelDetails);
        return request(ORDER + "/status", "POST", token, b);
    }

    Result orderAction(String token, String commandId, String orderId, String action, String observedStatus,
                       int expectedContentVersion, String reasonId, String reason, String details) throws Exception {
        JSONObject b = new JSONObject();
        b.put("commandId", commandId);
        b.put("orderId", orderId);
        b.put("action", action);
        b.put("observedStatus", observedStatus == null ? "" : observedStatus);
        b.put("expectedContentVersion", Math.max(1, expectedContentVersion));
        if (reasonId != null && !reasonId.isEmpty()) b.put("reasonId", reasonId);
        if (reason != null) b.put("reason", reason);
        if (details != null) b.put("details", details);
        return request(ORDER + "/action", "POST", token, b);
    }

    Result deviceHeartbeat(String token, String branch, String deviceId, String appVersion, boolean offline) throws Exception {
        JSONObject b = new JSONObject();
        b.put("branch", branch);
        b.put("deviceId", deviceId);
        b.put("appVersion", appVersion);
        if (offline) b.put("offline", true);
        return request(DEVICE_HEALTH, "POST", token, b);
    }

    Result branchOps(String token, String branch, Boolean manualBusy, Integer delayMinutes) throws Exception {
        JSONObject b = new JSONObject(); b.put("branch", branch);
        if (manualBusy != null) b.put("manualBusy", manualBusy.booleanValue());
        if (delayMinutes != null) b.put("delayMinutes", delayMinutes.intValue());
        return request(BRANCH, "POST", token, b);
    }

    Result setAvailability(String token, String branch, String sku, boolean available) throws Exception {
        JSONObject b = new JSONObject();
        b.put("action", "availability");
        b.put("branch", branch);
        b.put("sku", sku);
        b.put("available", available);
        return request(BRANCH, "POST", token, b);
    }

    Result setModifierAvailability(String token, String branch, String sku, String option, boolean available) throws Exception {
        JSONObject b = new JSONObject();
        b.put("action", "modifierAvailability");
        b.put("branch", branch);
        b.put("sku", sku);
        b.put("option", option);
        b.put("available", available);
        return request(BRANCH, "POST", token, b);
    }

    Result resetBranchOperations(String token, String branch, String target) throws Exception {
        JSONObject b = new JSONObject();
        b.put("action", "bulkReset");
        b.put("branch", branch);
        b.put("target", target);
        return request(BRANCH, "POST", token, b);
    }

    Result updateAreaOverride(String token, String branch, String areaKey, boolean closed, int extraMinutes) throws Exception {
        JSONObject b = new JSONObject();
        b.put("action", "areaOverride");
        b.put("branch", branch);
        b.put("areaKey", areaKey);
        b.put("closed", closed);
        b.put("extraMinutes", Math.max(0, Math.min(180, extraMinutes)));
        return request(BRANCH, "POST", token, b);
    }

    Result acknowledgeOrderEvent(String token, String orderId, String eventKind, String eventId, String branch) throws Exception {
        return resolveOrderEvent(token,orderId,eventKind,eventId,"approve",null,null,branch);
    }

    Result resolveOrderEvent(String token, String orderId, String eventKind, String eventId, String decision, String reasonId, String reason, String branch) throws Exception {
        JSONObject b = new JSONObject();
        b.put("orderId", orderId);
        b.put("eventKind", eventKind);
        b.put("eventId", eventId);
        b.put("decision", decision == null ? "approve" : decision);
        if(reasonId != null)b.put("reasonId", reasonId);
        if(reason != null)b.put("reason", reason);
        b.put("branch", branch);
        return request(ORDER + "/acknowledge", "POST", token, b);
    }

    Result claimPrintJobs(String token, String branch, String deviceId, int limit) throws Exception {
        JSONObject b = new JSONObject();
        b.put("branch", branch);
        b.put("deviceId", deviceId);
        b.put("limit", Math.max(1, Math.min(10, limit)));
        return request(ORDER + "/claim-print-jobs", "POST", token, b);
    }

    Result completePrintJob(String token, String branch, String deviceId, String jobId, int attempt, boolean success, String error) throws Exception {
        JSONObject b = new JSONObject();
        b.put("branch", branch);
        b.put("deviceId", deviceId);
        b.put("jobId", jobId);
        b.put("success", success);
        b.put("attempt", attempt);
        b.put("outcome",success?"printed":error!=null&&error.startsWith("PRINT_RESULT_UNKNOWN")?"uncertain":"retry");
        if (!success) b.put("error", error == null || error.trim().isEmpty() ? "Print failed" : error.trim());
        return request(ORDER + "/complete-print-job-v2", "POST", token, b);
    }

    Result durableBranchCommand(String token,boolean manual,JSONObject payload) throws Exception {
        return request(manual?ORDER+"/request-manual-print":BRANCH,"POST",token,payload);
    }
    Result reviewPrintJob(String token,String branch,String id,int attempt,String decision) throws Exception {
        JSONObject b=new JSONObject();b.put("branch",branch);b.put("jobId",id);b.put("attempt",attempt);b.put("decision",decision);
        return request(ORDER+"/review-print-job","POST",token,b);
    }

    private Result request(String url, String method, String token, JSONObject body) throws Exception {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setRequestMethod(method);
            c.setConnectTimeout(8000);
            c.setReadTimeout(12000);
            c.setUseCaches(false);
            c.setRequestProperty("Accept", "application/json");
            c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            c.setRequestProperty("User-Agent", "CityCenterBranchNative/" + BuildConfig.VERSION_NAME);
            // /changes often repeats the same URL while idle. These headers prevent an
            // intermediary from replaying a cached empty response after an order mutation.
            c.setRequestProperty("Cache-Control", "no-cache, no-store, max-age=0");
            c.setRequestProperty("Pragma", "no-cache");
            if (token != null && !token.isEmpty()) c.setRequestProperty("Authorization", "Bearer " + token);
            if (body != null && !"GET".equals(method)) {
                c.setDoOutput(true);
                byte[] data = body.toString().getBytes(StandardCharsets.UTF_8);
                c.setFixedLengthStreamingMode(data.length);
                try (OutputStream out = c.getOutputStream()) { out.write(data); }
            }
            int status = c.getResponseCode();
            InputStream in = status >= 200 && status < 400 ? c.getInputStream() : c.getErrorStream();
            String raw = read(in);
            JSONObject parsed;
            try { parsed = raw == null || raw.trim().isEmpty() ? new JSONObject() : new JSONObject(raw); }
            catch (Exception e) { parsed = new JSONObject(); parsed.put("error", raw == null ? "Invalid server response" : raw); }
            return new Result(status, parsed, raw);
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private String read(InputStream in) throws Exception {
        if (in == null) return "";
        StringBuilder s = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            char[] b = new char[8192]; int n;
            while ((n = r.read(b)) >= 0) s.append(b, 0, n);
        }
        return s.toString();
    }
}
