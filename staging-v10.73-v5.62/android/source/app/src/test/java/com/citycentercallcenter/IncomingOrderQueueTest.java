package com.citycentercallcenter;

import java.util.Arrays;
import java.util.Collections;
import org.junit.Test;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class IncomingOrderQueueTest {
    @Test public void homeOrdersStayInTheListWhileNewOrdersOnAnotherPageQueueInOrder() {
        IncomingOrderQueue queue = new IncomingOrderQueue();
        queue.update(Collections.singletonList("old"), false);
        queue.update(Arrays.asList("old", "A"), true);
        queue.update(Arrays.asList("old", "B", "A"), true);
        assertEquals(Arrays.asList("A", "B"), queue.pending());
        queue.update(Arrays.asList("old", "B"), true);
        assertEquals(Collections.singletonList("B"), queue.pending());
    }

    @Test public void deferringAnAlertKeepsOrdersAvailableUntilHomeOrTheQueueClears() {
        IncomingOrderQueue queue = new IncomingOrderQueue();
        queue.update(Collections.singletonList("A"), true);
        queue.setDeferred(true);
        queue.update(Arrays.asList("A", "B"), true);
        assertTrue(queue.deferred());
        assertEquals(Arrays.asList("A", "B"), queue.pending());
        queue.update(Arrays.asList("A", "B"), false);
        queue.update(Arrays.asList("A", "B"), true);
        assertFalse(queue.deferred());
        assertTrue(queue.pending().isEmpty());
    }
}
