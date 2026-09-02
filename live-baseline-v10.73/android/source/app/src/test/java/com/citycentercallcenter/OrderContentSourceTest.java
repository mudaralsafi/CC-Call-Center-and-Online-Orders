package com.citycentercallcenter;

/** Runnable with plain javac/java so the receipt content rule is regression tested. */
public final class OrderContentSourceTest {
    public static void main(String[] args) {
        require(OrderContentSource.useApprovedSnapshot(true, ""),
            "legacy unmaterialized approvals still need their snapshot");
        require(!OrderContentSource.useApprovedSnapshot(true, "2026-08-30T01:00:00Z"),
            "materialized history must not replace newer order notes");
        require(!OrderContentSource.useApprovedSnapshot(false, ""),
            "a pending revision snapshot is not approved current content");
        System.out.println("OrderContentSourceTest: PASS");
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }
}
