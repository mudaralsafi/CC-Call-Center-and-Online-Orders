package com.citycentercallcenter;

/** Runs with plain javac/java; intentionally has no Android or JSON dependency. */
public final class OrderVersionMergeSelfTest {
    public static void main(String[] args) {
        String t0="2026-08-31T10:00:00.000Z";
        String t1="2026-08-31T10:01:00.000Z";
        String t2="2026-08-31T10:02:00.000Z";

        require(OrderVersionMerge.shouldReplaceOrder(t0,t1),
            "a newer authoritative response must replace that order");
        require(!OrderVersionMerge.shouldReplaceOrder(t2,t1),
            "a stale response must not regress the same order");
        require(t2.equals(OrderVersionMerge.preserveCollectionVersion(t2,t1)),
            "an older per-order timestamp must not regress the collection cursor");
        require(t2.equals(OrderVersionMerge.preserveCollectionVersion(t1,t2)),
            "a newer candidate advances the collection cursor");
        require(OrderVersionMerge.shouldReplaceOrder("",t1),
            "explicit authoritative responses remain compatible with legacy cached orders");
    }

    private static void require(boolean condition,String message){
        if(!condition)throw new AssertionError(message);
    }
}
