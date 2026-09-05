package com.citycentercallcenter;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import org.json.JSONObject;
import org.json.JSONArray;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.UUID;
import java.util.LinkedHashSet;
import java.util.Set;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

final class SecureStore {
    private static final String STORE = "cc_native_secure";
    private static final String ALIAS = "city_center_native_session_v1";
    private final SharedPreferences prefs;
    private volatile SecretKey cachedKey;

    SecureStore(Context context) {
        prefs = context.getSharedPreferences(STORE, Context.MODE_PRIVATE);
    }

    private SecretKey key() throws Exception {
        SecretKey ready=cachedKey;if(ready!=null)return ready;
        synchronized(this){ready=cachedKey;if(ready!=null)return ready;
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        java.security.Key existing = ks.getKey(ALIAS, null);
        if (existing instanceof SecretKey){cachedKey=(SecretKey)existing;return cachedKey;}
        KeyGenerator gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
            ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setRandomizedEncryptionRequired(true)
            .build();
        gen.init(spec);
        cachedKey=gen.generateKey();return cachedKey;
        }
    }

    private String encrypt(String plain) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key());
        byte[] iv = cipher.getIV();
        byte[] enc = cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8));
        return Base64.encodeToString(iv, Base64.NO_WRAP) + "." + Base64.encodeToString(enc, Base64.NO_WRAP);
    }

    private String decrypt(String packed) throws Exception {
        int dot = packed == null ? -1 : packed.indexOf('.');
        if (dot <= 0) return null;
        byte[] iv = Base64.decode(packed.substring(0, dot), Base64.NO_WRAP);
        byte[] enc = Base64.decode(packed.substring(dot + 1), Base64.NO_WRAP);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, iv));
        return new String(cipher.doFinal(enc), StandardCharsets.UTF_8);
    }

    synchronized void putEncrypted(String name, String value) {
        try {
            if (value == null) prefs.edit().remove(name).apply();
            else prefs.edit().putString(name, encrypt(value)).apply();
        } catch (Exception e) {
            prefs.edit().remove(name).apply();
        }
    }

    synchronized String getEncrypted(String name) {
        String packed = prefs.getString(name, null);
        if (packed == null) return null;
        try { return decrypt(packed); }
        catch (Exception e) {
            prefs.edit().remove(name).apply();
            return null;
        }
    }

    private synchronized boolean putEncryptedCommitted(String name,String value) {
        try {
            if(value==null)return prefs.edit().remove(name).commit();
            return prefs.edit().putString(name,encrypt(value)).commit();
        } catch(Exception e) {
            return false;
        }
    }

    void saveSession(String token, JSONObject user, String expiresAt) {
        JSONObject x = new JSONObject();
        try {
            x.put("token", token == null ? "" : token);
            x.put("user", user == null ? JSONObject.NULL : user);
            x.put("expiresAt", expiresAt == null ? "" : expiresAt);
            putEncrypted("session", x.toString());
        } catch (Exception ignored) { }
    }

    Session loadSession() {
        String raw = getEncrypted("session");
        if (raw == null) return null;
        try {
            JSONObject x = new JSONObject(raw);
            String token = x.optString("token", "");
            JSONObject user = x.optJSONObject("user");
            String expires = x.optString("expiresAt", "");
            if (token.isEmpty() || user == null) return null;
            return new Session(token, user, expires);
        } catch (Exception e) {
            return null;
        }
    }

    synchronized String deviceId() {
        String id = prefs.getString("device_id", "");
        if (id == null || id.trim().isEmpty()) {
            id = UUID.randomUUID().toString();
            prefs.edit().putString("device_id", id).apply();
        }
        return id;
    }

    synchronized String orderActionId(String fingerprint) {
        String fp=fingerprint==null?"":fingerprint.trim();
        if(fp.isEmpty())return UUID.randomUUID().toString();
        JSONObject all=loadPendingOrderActions();
        JSONObject existing=all.optJSONObject(fp);
        String id=existing==null?"":existing.optString("id","").trim();
        if(!id.isEmpty())return id;
        id=UUID.randomUUID().toString();
        try {
            JSONObject entry=new JSONObject();entry.put("id",id);entry.put("createdAtMs",System.currentTimeMillis());all.put(fp,entry);
            trimPendingOrderActions(all,200);
            // The command ID must be durable before the network request starts.
            if(!putEncryptedCommitted("pending_order_actions_v1",all.toString()))return "";
            return id;
        } catch(Exception ignored) { return ""; }
    }

    synchronized void clearOrderAction(String fingerprint,String requestId) {
        String fp=fingerprint==null?"":fingerprint.trim(),id=requestId==null?"":requestId.trim();
        if(fp.isEmpty()||id.isEmpty())return;
        JSONObject all=loadPendingOrderActions();JSONObject existing=all.optJSONObject(fp);
        if(existing==null||!id.equals(existing.optString("id","")))return;
        all.remove(fp);putEncryptedCommitted("pending_order_actions_v1",all.toString());
    }

    private JSONObject loadPendingOrderActions() {
        String raw=getEncrypted("pending_order_actions_v1");
        if(raw==null||raw.trim().isEmpty())return new JSONObject();
        try{return new JSONObject(raw);}catch(Exception ignored){return new JSONObject();}
    }

    private static void trimPendingOrderActions(JSONObject all,int limit) {
        while(all!=null&&all.length()>Math.max(1,limit)){
            JSONArray names=all.names();if(names==null||names.length()==0)return;
            String oldest=names.optString(0,"");long oldestAt=Long.MAX_VALUE;
            for(int i=0;i<names.length();i++){
                String key=names.optString(i,"");JSONObject entry=all.optJSONObject(key);
                long at=entry==null?0L:entry.optLong("createdAtMs",0L);
                if(at<oldestAt){oldestAt=at;oldest=key;}
            }
            if(oldest.isEmpty())return;all.remove(oldest);
        }
    }

    void clearSession() { prefs.edit().remove("session").apply(); }

    void saveCache(String raw) { putEncrypted("state_cache", raw); }
    String loadCache() { return getEncrypted("state_cache"); }
    void clearCache() { prefs.edit().remove("state_cache").apply(); }

    void saveUiConfig(String raw) { putEncrypted("ui_config", raw); }
    String loadUiConfig() { return getEncrypted("ui_config"); }

    synchronized JSONArray loadAreaAssignments(String branch) {
        String key = branch == null ? "" : branch.trim();
        if (key.isEmpty()) return null;
        String raw = getEncrypted("area_assignments_v1");
        if (raw == null || raw.trim().isEmpty()) return null;
        try {
            JSONObject all = new JSONObject(raw);
            JSONArray assignments = all.optJSONArray(key);
            return assignments == null ? null : new JSONArray(assignments.toString());
        } catch (Exception ignored) { return null; }
    }

    synchronized void saveAreaAssignments(String branch, JSONArray assignments) {
        String key = branch == null ? "" : branch.trim();
        if (key.isEmpty() || assignments == null) return;
        try {
            String raw = getEncrypted("area_assignments_v1");
            JSONObject all = raw == null || raw.trim().isEmpty() ? new JSONObject() : new JSONObject(raw);
            JSONArray existing = all.optJSONArray(key);
            if (existing != null && existing.toString().equals(assignments.toString())) return;
            all.put(key, new JSONArray(assignments.toString()));
            putEncrypted("area_assignments_v1", all.toString());
        } catch (Exception ignored) { }
    }

    synchronized Set<String> loadRevisionAcknowledgements() {
        LinkedHashSet<String> out = new LinkedHashSet<>();
        String raw = getEncrypted("revision_ack_fingerprints_v1");
        if (raw == null || raw.trim().isEmpty()) return out;
        try {
            JSONArray a = new JSONArray(raw);
            for (int i = 0; i < a.length(); i++) {
                String v = a.optString(i, "").trim();
                if (!v.isEmpty()) out.add(v);
            }
        } catch (Exception ignored) { }
        return out;
    }

    synchronized void rememberRevisionAcknowledgement(String fingerprint) {
        String fp = fingerprint == null ? "" : fingerprint.trim();
        if (fp.isEmpty()) return;
        LinkedHashSet<String> all = new LinkedHashSet<>(loadRevisionAcknowledgements());
        all.remove(fp);
        all.add(fp);
        // Bound persistent history so this never grows without limit.
        while (all.size() > 500) {
            String first = all.iterator().next();
            all.remove(first);
        }
        JSONArray a = new JSONArray();
        for (String v : all) a.put(v);
        putEncrypted("revision_ack_fingerprints_v1", a.toString());
    }

    synchronized int successfulPrintCount(String orderKey) {
        String key = orderKey == null ? "" : orderKey.trim();
        if (key.isEmpty()) return 0;
        JSONObject ledger = loadPrintLedger();
        JSONObject record = ledger.optJSONObject(key);
        return record == null ? 0 : Math.max(0, record.optInt("count", 0));
    }

    synchronized int rememberSuccessfulPrint(String orderKey) {
        String key = orderKey == null ? "" : orderKey.trim();
        if (key.isEmpty()) return 0;
        JSONObject ledger = loadPrintLedger();
        JSONObject record = ledger.optJSONObject(key);
        if (record == null) record = new JSONObject();
        int next = Math.max(0, record.optInt("count", 0)) + 1;
        try {
            record.put("count", next);
            record.put("updatedAtMs", System.currentTimeMillis());
            ledger.put(key, record);
            trimPrintLedger(ledger, 1200);
            putEncrypted("receipt_print_ledger_v1", ledger.toString());
        } catch (Exception ignored) { }
        return next;
    }

    synchronized boolean hasPrintedJob(String jobId) {
        String id = jobId == null ? "" : jobId.trim();
        if (id.isEmpty()) return false;
        String raw = getEncrypted("durable_print_jobs_v1");
        if (raw == null || raw.trim().isEmpty()) return false;
        try {
            JSONArray ids = new JSONArray(raw);
            for (int i = 0; i < ids.length(); i++) if (id.equals(ids.optString(i, ""))) return true;
        } catch (Exception ignored) { }
        return false;
    }

    synchronized void rememberPrintedJob(String jobId) {
        String id = jobId == null ? "" : jobId.trim();
        if (id.isEmpty()) return;
        LinkedHashSet<String> ids = new LinkedHashSet<>();
        String raw = getEncrypted("durable_print_jobs_v1");
        try {
            if (raw != null && !raw.trim().isEmpty()) {
                JSONArray stored = new JSONArray(raw);
                for (int i = 0; i < stored.length(); i++) {
                    String value = stored.optString(i, "").trim();
                    if (!value.isEmpty()) ids.add(value);
                }
            }
            ids.remove(id);
            ids.add(id);
            while (ids.size() > 2000) ids.remove(ids.iterator().next());
            JSONArray next = new JSONArray();
            for (String value : ids) next.put(value);
            // A successful physical print must be durable before the server is
            // told it completed, otherwise a process death could reprint it.
            if (!prefs.edit().putString("durable_print_jobs_v1", encrypt(next.toString())).commit())
                throw new IllegalStateException("Print completion could not be saved");
        } catch (Exception e) { throw new IllegalStateException("PRINT_RESULT_UNKNOWN: Print completion could not be saved", e); }
    }

    synchronized JSONObject branchCommand(String scope,JSONObject intent) throws Exception {
        String key="branch_command:"+scope,raw=getEncrypted(key);
        if(raw==null&&prefs.contains(key))throw new IllegalStateException("Saved command is unreadable; operator review required");
        if(raw!=null){JSONObject old=new JSONObject(raw);if(!old.getJSONObject("intent").toString().equals(intent.toString()))throw new IllegalStateException("Retry the previous command first");return old;}
        JSONObject next=new JSONObject();next.put("intent",intent);next.put("requestId",java.util.UUID.randomUUID().toString());
        if(!prefs.edit().putString(key,encrypt(next.toString())).commit())throw new IllegalStateException("Command could not be saved; nothing sent");
        return next;
    }
    synchronized void finishBranchCommand(String scope){
        if(!prefs.edit().remove("branch_command:"+scope).commit())throw new IllegalStateException("Command result could not be saved; retry the same command");
    }
    synchronized boolean hasUnconfirmedPrint(String jobId, int attempt) {
        return prefs.getBoolean("print_attempt:" + jobId + ":" + attempt, false);
    }
    synchronized void beginPrintAttempt(String jobId, int attempt) {
        if (!prefs.edit().putBoolean("print_attempt:" + jobId + ":" + attempt, true).commit())
            throw new IllegalStateException("Cannot safely persist the print attempt");
    }
    synchronized void clearPrintAttempt(String jobId, int attempt) {
        if (!prefs.edit().remove("print_attempt:" + jobId + ":" + attempt).commit())
            throw new IllegalStateException("Cannot save the print attempt result");
    }

    private JSONObject loadPrintLedger() {
        String raw = getEncrypted("receipt_print_ledger_v1");
        if (raw == null || raw.trim().isEmpty()) return new JSONObject();
        try { return new JSONObject(raw); }
        catch (Exception ignored) { return new JSONObject(); }
    }

    private static void trimPrintLedger(JSONObject ledger, int limit) {
        if (ledger == null) return;
        while (ledger.length() > Math.max(1, limit)) {
            JSONArray names = ledger.names();
            if (names == null || names.length() == 0) return;
            String oldestKey = names.optString(0, "");
            long oldestAt = Long.MAX_VALUE;
            for (int i = 0; i < names.length(); i++) {
                String key = names.optString(i, "");
                JSONObject value = ledger.optJSONObject(key);
                long at = value == null ? 0L : value.optLong("updatedAtMs", 0L);
                if (at < oldestAt) { oldestAt = at; oldestKey = key; }
            }
            if (oldestKey.isEmpty()) return;
            ledger.remove(oldestKey);
        }
    }

    void saveUiConfigVersion(long version) { prefs.edit().putLong("ui_config_version", Math.max(0L, version)).apply(); }
    long loadUiConfigVersion() { return prefs.getLong("ui_config_version", 0L); }

    void clearCacheOnce(String migrationKey) {
        String key="migration_"+(migrationKey==null?"":migrationKey);
        if(prefs.getBoolean(key,false))return;
        prefs.edit().remove("state_cache").putBoolean(key,true).apply();
    }

    static final class Session {
        final String token;
        final JSONObject user;
        final String expiresAt;
        Session(String token, JSONObject user, String expiresAt) {
            this.token = token; this.user = user; this.expiresAt = expiresAt;
        }
        String branch() { return user.optString("branch", ""); }
        String role() { return user.optString("role", ""); }
        String name() {
            String n = user.optString("fullName", "").trim();
            return n.isEmpty() ? user.optString("username", "") : n;
        }
    }
}
