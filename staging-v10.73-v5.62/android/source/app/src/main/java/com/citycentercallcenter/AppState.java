package com.citycentercallcenter;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

final class AppState {
    private static final long CHANGE_CURSOR_OVERLAP_MS = 3_000L;
    private JSONObject state = new JSONObject();
    private JSONObject versions = new JSONObject();
    private String cursor = "1970-01-01T00:00:00.000Z";
    // Local-only overlay used for instant UI feedback while the server transition is in flight.
    // It is deliberately excluded from cacheJson(), so an unconfirmed status can never survive an app restart.
    private final Map<String, JSONObject> optimisticOrders = new HashMap<>();
    private final Map<String, String> optimisticTargets = new HashMap<>();
    // Suppresses a just-approved revision locally until the server sync confirms revisionAck=true.
    // This protects the UI from briefly re-opening the same approval alert if a stale /changes
    // response arrives immediately after the successful write. The key includes the revision
    // identity, so a genuinely new revision is never hidden.
    private final Map<String, String> locallyAcknowledgedRevisions = new HashMap<>();
    // Durable identities survive logout/login, process death and stale server payloads. The
    // encrypted store originally held only legacy revision fingerprints; it now also holds
    // strong revision identities and versioned note/cancellation notice identities.
    private final Set<String> durableAcknowledgedRevisions = new HashSet<>();
    private final Map<String,List<OrderModel>> ordersByBranchCache = new HashMap<>();
    private final Map<String,List<MenuItemModel>> menuByBranchCache = new HashMap<>();
    private List<String> categoriesCache;

    synchronized void clear() {
        state = new JSONObject(); versions = new JSONObject(); cursor = "1970-01-01T00:00:00.000Z"; optimisticOrders.clear(); optimisticTargets.clear(); locallyAcknowledgedRevisions.clear(); ordersByBranchCache.clear(); menuByBranchCache.clear(); categoriesCache=null;
    }

    void restore(String raw) {
        if (raw == null || raw.trim().isEmpty()) return;
        try {
            JSONObject x = new JSONObject(raw);
            JSONObject restoredState = x.optJSONObject("state") == null ? new JSONObject() : new JSONObject(x.optJSONObject("state").toString());
            JSONObject restoredVersions = x.optJSONObject("versions") == null ? new JSONObject() : new JSONObject(x.optJSONObject("versions").toString());
            String restoredCursor = x.optString("cursor", "1970-01-01T00:00:00.000Z");
            // Parse and copy outside the state monitor. Readers only pause for the small atomic swap.
            synchronized(this){
                state=restoredState;versions=restoredVersions;cursor=restoredCursor;
                locallyAcknowledgedRevisions.clear();ordersByBranchCache.clear();menuByBranchCache.clear();categoriesCache=null;
            }
        } catch (Exception ignored) { clear(); }
    }

    synchronized String cacheJson() {
        try {
            JSONObject x = new JSONObject(); x.put("state", state); x.put("versions", versions); x.put("cursor", cursor); return x.toString();
        } catch (Exception e) { return ""; }
    }

    synchronized Set<String> applyBootstrap(JSONObject body) {
        Set<String> changed = new HashSet<>();
        JSONObject s = body.optJSONObject("state"); JSONObject v = body.optJSONObject("versions");
        if (s != null) {
            JSONArray names = s.names();
            if (names != null) for (int i=0;i<names.length();i++) {
                String key=names.optString(i);
                String candidate=v==null?"":v.optString(key,"");
                String current=versions.optString(key,"");
                // A full reconcile can overlap a successful user action on another worker. Never
                // let an older bootstrap response roll that newer confirmed version backwards.
                if(!"cc6_orders".equals(key)&&!current.isEmpty()&&!candidate.isEmpty()&&olderVersion(candidate,current))continue;
                Object value=preserveAreaAssignments(key,s.opt(key)); Object old=state.opt(key);
                if("cc6_orders".equals(key)){value=mergeOrderProjection(value,candidate);candidate=OrderVersionMerge.preserveCollectionVersion(current,candidate);}
                if (!stable(old).equals(stable(value))) changed.add(key);
                try { state.put(key, deep(value)); invalidateKey(key); } catch(Exception ignored){}
                if (!candidate.isEmpty()) try { versions.put(key, candidate); } catch(Exception ignored){}
            }
        }
        cursor = newerCursor(cursor, body.optString("cursor", cursor));
        reconcileOptimisticOrders();
        reconcileLocalRevisionAcknowledgements();
        return changed;
    }

    synchronized Set<String> applyChanges(JSONObject body) {
        Set<String> changed = new HashSet<>();
        JSONArray rows = body.optJSONArray("rows");
        if (rows != null) for (int i=0;i<rows.length();i++) {
            JSONObject r=rows.optJSONObject(i); if(r==null)continue;
            String key=r.optString("key",""); if(key.isEmpty())continue;
            String updated=r.optString("updated_at","");
            String current=versions.optString(key,"");
            if(!"cc6_orders".equals(key)&&!current.isEmpty()&&!updated.isEmpty()&&olderVersion(updated,current))continue;
            Object value=preserveAreaAssignments(key,r.opt("value")); Object old=state.opt(key);
            if("cc6_orders".equals(key)){value=mergeOrderProjection(value,updated);updated=OrderVersionMerge.preserveCollectionVersion(current,updated);}
            if(updated.equals(current)&&stable(old).equals(stable(value)))continue;
            if(!stable(old).equals(stable(value))) changed.add(key);
            try { state.put(key, deep(value)); versions.put(key, updated); invalidateKey(key); } catch(Exception ignored){}
        }
        cursor = newerCursor(cursor, body.optString("cursor", cursor));
        reconcileOptimisticOrders();
        reconcileLocalRevisionAcknowledgements();
        return changed;
    }

    synchronized String cursor(){ return cursor; }
    synchronized String changesSince(){
        long ms=OrderModel.parseMs(cursor);
        if(ms<=0L)return "1970-01-01T00:00:00.000Z";
        long safe=Math.max(0L,ms-CHANGE_CURSOR_OVERLAP_MS);
        return IsoTime.format(safe);
    }
    synchronized String version(String key){ return versions.optString(key,""); }

    synchronized JSONArray array(String key) {
        JSONArray a=state.optJSONArray(key); return a==null?new JSONArray():OrderModel.deepCopy(a);
    }
    synchronized JSONObject object(String key) {
        JSONObject o=state.optJSONObject(key); return o==null?new JSONObject():OrderModel.deepCopy(o);
    }

    synchronized void replaceKey(String key, Object value, String updatedAt) {
        String candidate=updatedAt==null?"":updatedAt;
        String current=versions.optString(key,"");
        if(!candidate.isEmpty()&&!current.isEmpty()&&olderVersion(candidate,current))return;
        try { state.put(key, deep(preserveAreaAssignments(key,value))); if(!candidate.isEmpty())versions.put(key,candidate); invalidateKey(key); } catch(Exception ignored){}
    }

    private Object preserveAreaAssignments(String key, Object incoming) {
        if (!"cc6_branch_load".equals(key) || !(incoming instanceof JSONObject)) return incoming;
        JSONObject current = state.optJSONObject("cc6_branch_load");
        if (current == null) return incoming;
        try {
            JSONObject merged = new JSONObject(((JSONObject) incoming).toString());
            JSONArray branchNames = merged.names();
            if (branchNames == null) return merged;
            for (int i=0;i<branchNames.length();i++) {
                String branch=branchNames.optString(i,"");
                JSONObject next=merged.optJSONObject(branch), previous=current.optJSONObject(branch);
                if(next==null||previous==null||next.has("areaAssignments"))continue;
                JSONArray saved=previous.optJSONArray("areaAssignments");
                if(saved!=null)next.put("areaAssignments",new JSONArray(saved.toString()));
            }
            return merged;
        } catch (Exception ignored) { return incoming; }
    }

    synchronized JSONArray branchAreaAssignments(String branch) {
        JSONObject all=state.optJSONObject("cc6_branch_load");
        JSONObject settings=all==null?null:all.optJSONObject(branch==null?"":branch);
        JSONArray assignments=settings==null?null:settings.optJSONArray("areaAssignments");
        return assignments==null?null:OrderModel.deepCopy(assignments);
    }

    synchronized boolean restoreBranchAreaAssignments(String branch, JSONArray assignments) {
        if(branch==null||branch.trim().isEmpty()||assignments==null)return false;
        JSONObject all=state.optJSONObject("cc6_branch_load");if(all==null)all=new JSONObject();
        JSONObject settings=all.optJSONObject(branch);if(settings==null)settings=new JSONObject();
        if(settings.has("areaAssignments"))return false;
        try{
            settings.put("areaAssignments",OrderModel.deepCopy(assignments));all.put(branch,settings);
            state.put("cc6_branch_load",all);invalidateKey("cc6_branch_load");return true;
        }catch(Exception ignored){return false;}
    }

    static final class VersionedArray {
        final JSONArray value; final String version;
        VersionedArray(JSONArray value,String version){this.value=value;this.version=version;}
    }

    static final class VersionedObject {
        final JSONObject value; final String version;
        VersionedObject(JSONObject value,String version){this.value=value;this.version=version;}
    }

    synchronized VersionedArray versionedArray(String key) {
        JSONArray value=state.optJSONArray(key);
        return new VersionedArray(value==null?new JSONArray():OrderModel.deepCopy(value),versions.optString(key,""));
    }

    synchronized VersionedObject versionedObject(String key) {
        JSONObject value=state.optJSONObject(key);
        return new VersionedObject(value==null?new JSONObject():OrderModel.deepCopy(value),versions.optString(key,""));
    }

    synchronized void upsertOrder(JSONObject updated, String updatedAt) {
        JSONArray arr=state.optJSONArray("cc6_orders"); if(arr==null)arr=new JSONArray();
        JSONArray next=new JSONArray(); String id=updated.optString("id",""); boolean found=false;
        for(int i=0;i<arr.length();i++){
            JSONObject o=arr.optJSONObject(i); if(o==null)continue;
            if(String.valueOf(o.opt("id")).equals(String.valueOf(updated.opt("id")))){
                boolean replace=incomingOrderWins(o,updated);
                next.put(OrderModel.deepCopy(replace?updated:o));found=true;
            }else next.put(OrderModel.deepCopy(o));
        }
        if(!found)next.put(OrderModel.deepCopy(updated));
        try {
            state.put("cc6_orders",next);
            // A single order is not a collection checkpoint.
            invalidateKey("cc6_orders");
        } catch(Exception ignored) { }
        optimisticOrders.remove(id); optimisticTargets.remove(id); ordersByBranchCache.clear();
    }

    private static boolean incomingOrderWins(JSONObject current,JSONObject incoming) {
        if(current==null)return true;
        if(incoming.optInt("contentVersion",1)<current.optInt("contentVersion",1))return false;
        if(!OrderVersionMerge.shouldReplaceOrder(current.optString("stateUpdatedAt",""),incoming.optString("stateUpdatedAt","")))return false;
        return statusLevel(incoming.optString("status"))>=statusLevel(current.optString("status"));
    }
    private static int statusLevel(String status) {
        String s=OrderModel.normalizeStatus(status);
        if("waiting".equals(s))return 0;if("accepted".equals(s))return 1;if("dispatched".equals(s))return 2;
        return 3;
    }
    private JSONArray mergeOrderProjection(Object value,String snapshotAt) {
        if(!(value instanceof JSONArray))throw new IllegalArgumentException("Invalid order projection");
        JSONArray incoming=(JSONArray)value,previous=state.optJSONArray("cc6_orders"),merged=new JSONArray();
        Map<String,JSONObject> old=new LinkedHashMap<>();
        if(previous!=null)for(int i=0;i<previous.length();i++){JSONObject o=previous.optJSONObject(i);if(o!=null)old.put(o.optString("id"),o);}
        for(int i=0;i<incoming.length();i++){
            JSONObject o=incoming.optJSONObject(i);if(o==null)throw new IllegalArgumentException("Invalid order row");
            JSONObject prior=old.remove(o.optString("id"));merged.put(incomingOrderWins(prior,o)?o:prior);
        }
        // A snapshot started before a successful direct create must not erase it.
        long cutoff=OrderModel.parseMs(snapshotAt);
        for(JSONObject o:old.values())if(OrderModel.parseMs(o.optString("stateUpdatedAt"))>cutoff)merged.put(o);
        return merged;
    }

    synchronized OrderModel beginOptimisticTransition(String orderId, String expectedStatus, String newStatus) {
        JSONObject current = optimisticOrders.get(orderId);
        if(current==null)current=baseOrder(orderId);
        if(current==null)return null;
        String actual=OrderModel.normalizeStatus(current.optString("status","waiting"));
        String expected=OrderModel.normalizeStatus(expectedStatus);
        String target=OrderModel.normalizeStatus(newStatus);
        if(actual.equals(target))return new OrderModel(current);
        if(!actual.equals(expected))return null;
        JSONObject next=OrderModel.deepCopy(current);
        try{
            next.put("status",target);
            String stamp=IsoTime.now();
            if("accepted".equals(target))next.put("acceptedAt",stamp);
            else if("dispatched".equals(target))next.put("dispatchedAt",stamp);
            else if("delivered".equals(target))next.put("deliveredAt",stamp);
            else if("cancelled".equals(target))next.put("cancelledAt",stamp);
        }catch(Exception ignored){}
        optimisticOrders.put(orderId,next); optimisticTargets.put(orderId,target); ordersByBranchCache.clear();
        return new OrderModel(next);
    }

    synchronized void rollbackOptimisticTransition(String orderId) {
        optimisticOrders.remove(orderId); optimisticTargets.remove(orderId); ordersByBranchCache.clear();
    }

    synchronized boolean hasOptimisticTransition(String orderId) { return optimisticOrders.containsKey(orderId); }

    synchronized void loadDurableRevisionAcknowledgements(Set<String> fingerprints) {
        durableAcknowledgedRevisions.clear();
        if (fingerprints != null) durableAcknowledgedRevisions.addAll(fingerprints);
        ordersByBranchCache.clear();
    }

    synchronized void markRevisionAcknowledgedLocally(OrderModel order) {
        if(order==null||order.id==null||order.id.isEmpty()||order.revision==null)return;
        String fp = revisionIdentity(order.raw);
        if(fp.isEmpty())return;
        locallyAcknowledgedRevisions.put(order.id, fp);
        durableAcknowledgedRevisions.add(fp);
        ordersByBranchCache.clear();
    }

    synchronized boolean isRevisionAcknowledgedLocally(OrderModel order) {
        if(order==null||order.id==null||order.revision==null)return false;
        String expected=locallyAcknowledgedRevisions.get(order.id);
        String fp = revisionIdentity(order.raw);
        return durableRevisionAcknowledged(order.raw) || (expected!=null&&expected.equals(fp));
    }

    synchronized void markNoticeAcknowledgedLocally(OrderModel order,String kind) {
        if(order==null)return;
        String identity=noticeIdentity(order.raw,kind);
        if(identity.isEmpty())return;
        durableAcknowledgedRevisions.add(identity);
        ordersByBranchCache.clear();
    }

    private JSONObject baseOrder(String orderId){
        JSONArray arr=state.optJSONArray("cc6_orders");if(arr==null)return null;
        for(int i=0;i<arr.length();i++){JSONObject o=arr.optJSONObject(i);if(o!=null&&String.valueOf(o.opt("id")).equals(String.valueOf(orderId)))return o;}
        return null;
    }

    private void reconcileOptimisticOrders(){
        if(optimisticOrders.isEmpty())return;
        ArrayList<String> done=new ArrayList<>();
        for(Map.Entry<String,String> e:optimisticTargets.entrySet()){
            JSONObject base=baseOrder(e.getKey());if(base==null)continue;
            String server=OrderModel.normalizeStatus(base.optString("status","waiting"));
            String target=e.getValue();
            if(server.equals(target)||statusRank(server)>statusRank(target)||"cancelled".equals(server))done.add(e.getKey());
        }
        for(String id:done){optimisticOrders.remove(id);optimisticTargets.remove(id);}if(!done.isEmpty())ordersByBranchCache.clear();
    }

    private void reconcileLocalRevisionAcknowledgements(){
        if(locallyAcknowledgedRevisions.isEmpty())return;
        ArrayList<String> remove=new ArrayList<>();
        for(Map.Entry<String,String> e:locallyAcknowledgedRevisions.entrySet()){
            JSONObject base=baseOrder(e.getKey());
            if(base==null){remove.add(e.getKey());continue;}
            JSONObject rev=base.optJSONObject("revision");
            if(rev==null||base.optBoolean("revisionAck",false)||!e.getValue().equals(revisionIdentity(base)))remove.add(e.getKey());
        }
        for(String id:remove)locallyAcknowledgedRevisions.remove(id);
        if(!remove.isEmpty())ordersByBranchCache.clear();
    }

    static String revisionIdentity(JSONObject order){
        if(order==null)return "";
        JSONObject rev=order.optJSONObject("revision");if(rev==null)return "";
        Map<String,Object> immutable=new LinkedHashMap<>();
        JSONArray names=rev.names();
        if(names!=null)for(int i=0;i<names.length();i++){
            String key=names.optString(i,"");
            // Desktop adds these after approval; they do not describe the revision that the
            // branch reviewed. Every other present field is hashed so future schema fields
            // cannot accidentally collapse two different modifications into one identity.
            if(key.isEmpty()||"materializedAt".equals(key)||"materializedBy".equals(key))continue;
            immutable.put(key,jsonValue(rev.opt(key)));
        }
        return RevisionIdentity.strong("revision",String.valueOf(order.opt("id")),immutable);
    }

    static String legacyRevisionIdentity(JSONObject order){
        if(order==null)return "";
        JSONObject rev=order.optJSONObject("revision");if(rev==null)return "";
        return RevisionIdentity.legacyRevision(String.valueOf(order.opt("id")),rev.optString("at",""),rev.optString("note",""));
    }

    static String noticeIdentity(JSONObject order,String kind){
        if(order==null||kind==null)return "";
        if("note".equals(kind)){
            JSONObject notice=order.optJSONObject("noteNotice");
            if(notice==null)return "";
            return RevisionIdentity.strong("note",String.valueOf(order.opt("id")),jsonValue(notice));
        }
        if("cancel".equals(kind)){
            String at=order.optString("cancelNoticeAt","");
            if(at.trim().isEmpty())return "";
            Map<String,Object> payload=new LinkedHashMap<>();
            payload.put("at",at);
            payload.put("reason",order.optString("cancelReason",""));
            payload.put("details",order.optString("cancelDetails",""));
            return RevisionIdentity.strong("cancel",String.valueOf(order.opt("id")),payload);
        }
        return "";
    }

    static boolean noteNoticeRepresentsRevision(JSONObject order){
        if(order==null)return false;
        JSONObject revision=order.optJSONObject("revision"),notice=order.optJSONObject("noteNotice");
        if(revision==null||notice==null)return false;
        String revisionAt=revision.optString("at","").trim();
        String noticeAt=notice.optString("at","").trim();
        if(!revisionAt.isEmpty()&&revisionAt.equals(noticeAt))return true;
        String noticeId=notice.optString("id","").trim();
        if(!revisionAt.isEmpty()&&noticeId.equals("note-"+revisionAt))return true;
        String revisionId=revision.optString("id",revision.optString("revisionId","")).trim();
        String linkedRevision=notice.optString("revisionId","").trim();
        return !revisionId.isEmpty()&&revisionId.equals(linkedRevision);
    }

    synchronized List<OrderModel> ordersForBranch(String branch) {
        String cacheKey=branch==null||branch.isEmpty()?"*":branch;
        List<OrderModel> cached=ordersByBranchCache.get(cacheKey);
        if(cached!=null)return new ArrayList<>(cached);
        JSONArray a=state.optJSONArray("cc6_orders"); ArrayList<OrderModel> out=new ArrayList<>();
        if(a!=null)for(int i=0;i<a.length();i++){
            JSONObject o=a.optJSONObject(i);if(o==null)continue;
            try{
                String id=String.valueOf(o.opt("id"));JSONObject visible=optimisticOrders.get(id);JSONObject source=visible==null?o:visible;
                JSONObject display=source;String fp=revisionIdentity(source);String localRevision=locallyAcknowledgedRevisions.get(id);
                boolean locallyAcked = durableRevisionAcknowledged(source) || (localRevision!=null&&localRevision.equals(fp));
                if(locallyAcked&&!source.optBoolean("revisionAck",false)){
                    display=OrderModel.deepCopy(source);display.put("revisionAck",true);
                }
                boolean suppressRevisionNote=noteNoticeRepresentsRevision(source);
                String noteIdentity=noticeIdentity(source,"note"),cancelIdentity=noticeIdentity(source,"cancel");
                boolean suppressNote=suppressRevisionNote||(!noteIdentity.isEmpty()&&durableAcknowledgedRevisions.contains(noteIdentity));
                boolean suppressCancel=!cancelIdentity.isEmpty()&&durableAcknowledgedRevisions.contains(cancelIdentity);
                if(suppressNote||suppressCancel){
                    if(display==source)display=OrderModel.deepCopy(source);
                    JSONArray history=display.optJSONArray("statusHistory");
                    if(history==null){history=new JSONArray();display.put("statusHistory",history);}
                    if(suppressNote){
                        JSONObject notice=source.optJSONObject("noteNotice");
                        String noticeId="";
                        if(notice!=null){noticeId=notice.optString("id","").trim();if(noticeId.isEmpty())noticeId=notice.optString("at","").trim();}
                        JSONObject event=new JSONObject();event.put("status","note acknowledged:"+noticeId);history.put(event);
                    }
                    if(suppressCancel){JSONObject event=new JSONObject();event.put("status","cancellation notification acknowledged");history.put(event);}
                }
                OrderModel m=new OrderModel(display);if(branch==null||branch.isEmpty()||branch.equals(m.branch))out.add(m);
            }catch(Throwable ignored){}
        }
        try{Collections.sort(out,(x,y)->Long.compare(y.createdMs(),x.createdMs()));}catch(Throwable ignored){}
        ordersByBranchCache.put(cacheKey,Collections.unmodifiableList(new ArrayList<>(out)));
        return out;
    }

    synchronized List<OrderModel> activeOrders(String branch, boolean upcoming, long now) {
        ArrayList<OrderModel> out=new ArrayList<>();
        for(OrderModel o:ordersForBranch(branch)){
            if(!o.isActive())continue; boolean due=o.dueNow(now); if(upcoming? !due: true)out.add(o);
        }
        Collections.sort(out,(a,b)->{
            int sa=statusRank(a.status),sb=statusRank(b.status); if(sa!=sb)return Integer.compare(sa,sb);
            return Long.compare(a.receivedMs(),b.receivedMs());
        }); return out;
    }

    synchronized List<OrderModel> history(String branch, String kind, String query) {
        String q=query==null?"":query.trim().toLowerCase(); ArrayList<OrderModel> out=new ArrayList<>();
        for(OrderModel o:ordersForBranch(branch)){
            boolean match="delivered".equals(kind)?o.isDelivered():"cancelled".equals(kind)?o.isCancelled():"failed".equals(kind)?o.isFailedDelivery():(o.isDelivered()||o.isCancelled()||o.isFailedDelivery());
            if(!match)continue;
            if(!q.isEmpty()){
                String hay=(o.orderNo+" "+o.customerName()+" "+o.phone+" "+o.address.optString("area","")+" "+o.address.optString("street","")+" "+o.address.optString("details","")).toLowerCase(); if(!hay.contains(q))continue;
            }
            out.add(o); if(out.size()>=150)break;
        }
        return out;
    }

    synchronized List<String> categories() {
        if(categoriesCache!=null)return new ArrayList<>(categoriesCache);
        JSONArray a=state.optJSONArray("cc76_categories"); ArrayList<String> out=new ArrayList<>();
        if(a!=null)for(int i=0;i<a.length();i++){String x=a.optString(i,"").trim();if(!x.isEmpty())out.add(x);}
        categoriesCache=Collections.unmodifiableList(new ArrayList<>(out));return out;
    }

    synchronized List<MenuItemModel> menu(String branch) {
        String cacheKey=branch==null?"":branch;List<MenuItemModel> cached=menuByBranchCache.get(cacheKey);
        if(cached!=null)return new ArrayList<>(cached);
        JSONArray m=state.optJSONArray("cc74_menu"); JSONObject av=state.optJSONObject("cc6_avail"); JSONObject bav=av==null?null:av.optJSONObject(branch);
        ArrayList<MenuItemModel> out=new ArrayList<>(); if(m!=null)for(int i=0;i<m.length();i++){JSONObject x=m.optJSONObject(i);if(x==null)continue;boolean available=bav==null||bav.optBoolean(x.optString("sku",""),true);out.add(new MenuItemModel(x,available));}
        Collections.sort(out,(a,b)->{
            int category=a.category.compareToIgnoreCase(b.category);
            return category!=0?category:a.name.compareToIgnoreCase(b.name);
        });
        menuByBranchCache.put(cacheKey,Collections.unmodifiableList(new ArrayList<>(out)));return out;
    }

    synchronized JSONObject availabilityAll() { return object("cc6_avail"); }
    synchronized JSONObject modifierAvailabilityAll() { return object("cc6_modifier_avail"); }
    synchronized JSONObject itemModifiersAll() { return object("cc74_item_mods"); }
    synchronized JSONArray areaRoutes() { return array("cc6_area_routes"); }
    synchronized JSONObject areaOverrides() { return object("cc6_area_overrides"); }
    synchronized JSONObject branchLoadAll() { return object("cc6_branch_load"); }
    synchronized JSONObject branchSettings(String branch){JSONObject all=state.optJSONObject("cc6_branch_load");JSONObject x=all==null?null:all.optJSONObject(branch);return x==null?new JSONObject():OrderModel.deepCopy(x);}

    synchronized int activeCount(String branch,long now){int n=0;for(OrderModel o:ordersForBranch(branch))if(("waiting".equals(o.status)||"accepted".equals(o.status))&&o.dueNow(now))n++;return n;}
    synchronized int unavailableCount(String branch){int n=0;for(MenuItemModel m:menu(branch))if(!m.available)n++;return n;}

    synchronized boolean hasWaitingDue(String branch,long now){for(OrderModel o:ordersForBranch(branch))if("waiting".equals(o.status)&&o.dueNow(now))return true;return false;}

    private void invalidateKey(String key){if("cc6_orders".equals(key))ordersByBranchCache.clear();if("cc74_menu".equals(key)||"cc6_avail".equals(key))menuByBranchCache.clear();if("cc76_categories".equals(key))categoriesCache=null;}

    private static int statusRank(String s){if("waiting".equals(s))return 0;if("accepted".equals(s))return 1;if("dispatched".equals(s))return 2;if("failed".equals(s))return 3;return 4;}
    private static Object deep(Object value){try{if(value instanceof JSONObject)return new JSONObject(value.toString());if(value instanceof JSONArray)return new JSONArray(value.toString());return value;}catch(Exception e){return value;}}
    private static String stable(Object x){return x==null||x==JSONObject.NULL?"null":x.toString();}
    private static boolean olderVersion(String candidate,String current){
        if(candidate.equals(current))return false;
        long a=OrderModel.parseMs(candidate),b=OrderModel.parseMs(current);
        if(a>0L&&b>0L)return a<b;
        return candidate.compareTo(current)<0;
    }
    private static String newerCursor(String current,String candidate){
        String c=candidate==null?"":candidate.trim();
        if(c.isEmpty())return current;
        long a=OrderModel.parseMs(current),b=OrderModel.parseMs(c);
        if(a>0L&&b>0L)return b>a?c:current;
        return c.compareTo(current)>0?c:current;
    }

    private boolean durableRevisionAcknowledged(JSONObject order){
        String strong=revisionIdentity(order);
        if(!strong.isEmpty()&&durableAcknowledgedRevisions.contains(strong))return true;
        String legacy=legacyRevisionIdentity(order);
        return !legacy.isEmpty()&&durableAcknowledgedRevisions.contains(legacy);
    }

    private static Object jsonValue(Object value){
        if(value==null||value==JSONObject.NULL)return null;
        if(value instanceof JSONObject){
            JSONObject object=(JSONObject)value;Map<String,Object> out=new LinkedHashMap<>();JSONArray names=object.names();
            if(names!=null)for(int i=0;i<names.length();i++){String key=names.optString(i,"");if(!key.isEmpty())out.put(key,jsonValue(object.opt(key)));}
            return out;
        }
        if(value instanceof JSONArray){
            JSONArray array=(JSONArray)value;ArrayList<Object> out=new ArrayList<>();
            for(int i=0;i<array.length();i++)out.add(jsonValue(array.opt(i)));
            return out;
        }
        return value;
    }

}
