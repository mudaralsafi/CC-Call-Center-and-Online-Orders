package com.citycentercallcenter;

/** Selects whether a legacy approved revision snapshot is still the content source. */
final class OrderContentSource {
    private OrderContentSource() {}

    static boolean useApprovedSnapshot(boolean revisionAcknowledged, String materializedAt) {
        return revisionAcknowledged && (materializedAt == null || materializedAt.trim().isEmpty());
    }
}
