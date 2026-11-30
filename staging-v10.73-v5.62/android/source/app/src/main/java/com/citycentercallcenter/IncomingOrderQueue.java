package com.citycentercallcenter;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Orders first seen while another branch page is open. The list is the source of truth. */
final class IncomingOrderQueue {
    private final Set<String> seen = new HashSet<>();
    private final LinkedHashSet<String> pending = new LinkedHashSet<>();
    private boolean deferred;

    void update(List<String> waitingInArrivalOrder, boolean showOutsideHome) {
        Set<String> waiting = new HashSet<>(waitingInArrivalOrder);
        pending.retainAll(waiting);
        if (!showOutsideHome) {
            pending.clear();
            deferred = false;
        } else {
            for (String id : waitingInArrivalOrder) {
                if (!seen.contains(id)) pending.add(id);
            }
        }
        seen.retainAll(waiting);
        seen.addAll(waiting);
        if (pending.isEmpty()) deferred = false;
    }

    List<String> pending() { return new ArrayList<>(pending); }
    boolean deferred() { return deferred; }
    void setDeferred(boolean value) { deferred = value && !pending.isEmpty(); }

    void clear() {
        seen.clear();
        pending.clear();
        deferred = false;
    }
}
