package com.citycentercallcenter;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;

/** Runs with plain javac/java; intentionally has no Android or JUnit dependency. */
public final class RevisionIdentitySelfTest {
    public static void main(String[] args) {
        Map<String, Object> snapshotA = new LinkedHashMap<>();
        snapshotA.put("total", 12500.0d);
        snapshotA.put("items", Arrays.asList(item("burger", 2), item("cola", 1)));

        Map<String, Object> snapshotSameDifferentOrder = new LinkedHashMap<>();
        snapshotSameDifferentOrder.put("items", Arrays.asList(itemReordered("burger", 2), itemReordered("cola", 1)));
        snapshotSameDifferentOrder.put("total", 12500);

        Map<String, Object> revisionA = revision(snapshotA);
        Map<String, Object> revisionSame = new LinkedHashMap<>();
        revisionSame.put("snapshot", snapshotSameDifferentOrder);
        revisionSame.put("note", "Full order modification pending branch approval");
        revisionSame.put("at", "2026-08-24T10:20:30.123Z");

        String first = RevisionIdentity.strong("revision", "order-7", revisionA);
        String same = RevisionIdentity.strong("revision", "order-7", revisionSame);
        require(first.equals(same), "object key order and equivalent numeric forms must be canonical");
        require(first.startsWith("revision:v2:"), "strong revision identity must be versioned");
        require(first.length() == "revision:v2:".length() + 64, "SHA-256 identity must contain 64 hex characters");

        Map<String, Object> changedSnapshot = new LinkedHashMap<>(snapshotA);
        changedSnapshot.put("items", Arrays.asList(item("burger", 3), item("cola", 1)));
        require(!first.equals(RevisionIdentity.strong("revision", "order-7", revision(changedSnapshot))),
            "quantity changes must change revision identity");
        require(!first.equals(RevisionIdentity.strong("revision", "order-8", revisionA)),
            "order id is part of the identity domain");
        require(!first.equals(RevisionIdentity.strong("revision", " order-7 ", revisionA)),
            "opaque order ids must not be silently trimmed");
        require(!RevisionIdentity.strong("note", "order-7", revisionA).equals(first),
            "notice kinds must be domain-separated");
        require("order-7|2026-08-24T10:20:30.123Z|legacy".equals(
            RevisionIdentity.legacyRevision("order-7", "2026-08-24T10:20:30.123Z", "legacy")),
            "legacy persisted fingerprints must retain their exact historical format");
        require("order-7| 2026-08-24T10:20:30.123Z | legacy ".equals(
            RevisionIdentity.legacyRevision("order-7", " 2026-08-24T10:20:30.123Z ", " legacy ")),
            "legacy whitespace must remain byte-for-byte compatible with v5.41");
    }

    private static Map<String, Object> revision(Map<String, Object> snapshot) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("at", "2026-08-24T10:20:30.123Z");
        out.put("note", "Full order modification pending branch approval");
        out.put("snapshot", snapshot);
        return out;
    }

    private static Map<String, Object> item(String sku, int qty) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("sku", sku);
        out.put("qty", qty);
        return out;
    }

    private static Map<String, Object> itemReordered(String sku, int qty) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("qty", qty);
        out.put("sku", sku);
        return out;
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }
}
