package com.citycentercallcenter;

import java.util.LinkedHashMap;
import java.util.Map;

/** Pure lifecycle-action semantics shared by the repository and plain-Java tests. */
final class OrderActionIntent {
    private OrderActionIntent() { }

    static String fromTransition(String observedStatus, String targetStatus) {
        String observed=normalizeStatus(observedStatus);
        String target=normalizeStatus(targetStatus);
        if("accepted".equals(target))return "accept";
        if("dispatched".equals(target))return "dispatch";
        if("delivered".equals(target))return "deliver";
        if("failed".equals(target))return "fail";
        if("cancelled".equals(target)&&"waiting".equals(observed))return "reject";
        return "";
    }

    static boolean requiresExactVersion(String action) {
        return "accept".equals(action)||"reject".equals(action)||"dispatch".equals(action)
            ||"deliver".equals(action)||"fail".equals(action);
    }

    static boolean retryableTransportStatus(int status) {
        return status==408||status==425||status==429||status>=500;
    }

    static String fingerprint(String actorUserId,String actorRole,String orderId,String action,String observedStatus,int contentVersion,String reasonId,String reason,String details) {
        Map<String,Object> semantic=new LinkedHashMap<>();
        semantic.put("actorUserId",actorUserId==null?"":actorUserId);
        semantic.put("actorRole",actorRole==null?"":actorRole);
        semantic.put("action",action==null?"":action);
        if(requiresExactVersion(action)){
            semantic.put("observedStatus",normalizeStatus(observedStatus));
            semantic.put("contentVersion",Math.max(1,contentVersion));
        }
        semantic.put("reasonId",reasonId==null?"":reasonId);
        semantic.put("reason",reason==null?"":reason);
        semantic.put("details",details==null?"":details);
        return RevisionIdentity.strong("order-action",orderId==null?"":orderId,semantic);
    }

    private static String normalizeStatus(String value) {
        String v=value==null?"":value.trim().toLowerCase(java.util.Locale.US);
        if("sent".equals(v)||"pending".equals(v)||"pending_branch".equals(v)||"pendingbranch".equals(v))return "waiting";
        if("preparing".equals(v)||"confirmed".equals(v))return "accepted";
        if("out_for_delivery".equals(v)||"outfordelivery".equals(v))return "dispatched";
        if("complete".equals(v)||"completed".equals(v))return "delivered";
        if("rejected".equals(v)||"canceled".equals(v))return "cancelled";
        return v;
    }
}
