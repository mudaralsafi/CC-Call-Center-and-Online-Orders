package com.citycentercallcenter;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/** Command acceptance is deliberately not a successful receipt result. */
final class PrintCompletion {
    private final CountDownLatch done = new CountDownLatch(1);
    private final AtomicInteger result = new AtomicInteger(-1);
    void onPrintResult(int code) { if (result.compareAndSet(-1, code == 0 ? 0 : 1)) done.countDown(); }
    boolean awaitSuccess(long timeoutMs) throws InterruptedException {
        return done.await(timeoutMs, TimeUnit.MILLISECONDS) && result.get() == 0;
    }
}
