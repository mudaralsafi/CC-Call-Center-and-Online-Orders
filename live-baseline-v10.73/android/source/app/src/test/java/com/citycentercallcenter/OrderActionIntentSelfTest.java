package com.citycentercallcenter;

/** Runs with plain javac/java; intentionally has no Android or JUnit dependency. */
public final class OrderActionIntentSelfTest {
    public static void main(String[] args) {
        require("accept".equals(OrderActionIntent.fromTransition("waiting", "accepted")), "accept mapping");
        require("dispatch".equals(OrderActionIntent.fromTransition("confirmed", "out_for_delivery")), "dispatch aliases");
        require("deliver".equals(OrderActionIntent.fromTransition("dispatched", "completed")), "deliver aliases");
        require("fail".equals(OrderActionIntent.fromTransition("dispatched", "failed")), "fail mapping");
        require("reject".equals(OrderActionIntent.fromTransition("pending", "cancelled")), "reject mapping");
        require(OrderActionIntent.fromTransition("accepted", "cancelled").isEmpty(), "branch cannot cancel accepted");

        String strictV1=fingerprint("user-a", "accepted", 1, "dispatch", "");
        String strictV2=fingerprint("user-a", "accepted", 2, "dispatch", "");
        String strictDifferentState=fingerprint("user-a", "waiting", 1, "dispatch", "");
        require(!strictV1.equals(strictV2), "strict actions include content version");
        require(!strictV1.equals(strictDifferentState), "strict actions include observed state");

        String rejectV1=fingerprint("user-a", "waiting", 1, "reject", "reason-1");
        String rejectV2=fingerprint("user-a", "waiting", 2, "reject", "reason-1");
        require(!rejectV1.equals(rejectV2), "branch rejection reviews an exact version");
        require(!rejectV1.equals(fingerprint("user-b", "waiting", 1, "reject", "reason-1")), "actor scopes command IDs");
        require(!rejectV1.equals(fingerprint("user-a", "waiting", 1, "reject", "reason-2")), "reason scopes command IDs");

        require(OrderActionIntent.retryableTransportStatus(408), "408 retry");
        require(OrderActionIntent.retryableTransportStatus(425), "425 retry");
        require(OrderActionIntent.retryableTransportStatus(429), "429 retry");
        require(OrderActionIntent.retryableTransportStatus(500), "500 retry");
        require(OrderActionIntent.retryableTransportStatus(504), "504 retry");
        require(!OrderActionIntent.retryableTransportStatus(409), "conflicts are never blindly retried");
        require(!OrderActionIntent.retryableTransportStatus(404), "definitive errors are not retried");
    }

    private static String fingerprint(String actor, String status, int version, String action, String reasonId) {
        return OrderActionIntent.fingerprint(
            actor, "Branch Manager", "order-1", action, status, version,
            reasonId, reasonId.isEmpty() ? "" : "Reason", ""
        );
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }
}
