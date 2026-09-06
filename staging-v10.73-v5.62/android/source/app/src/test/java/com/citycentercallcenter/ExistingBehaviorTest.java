package com.citycentercallcenter;

import org.junit.Test;

/** Keep the standalone regression suites in the standard Gradle/CI test task. */
public final class ExistingBehaviorTest {
    @Test public void receiptText() { ReceiptTextTest.main(new String[0]); }
    @Test public void approvedContentSource() { OrderContentSourceTest.main(new String[0]); }
    @Test public void revisionIdentity() { RevisionIdentitySelfTest.main(new String[0]); }
    @Test public void orderVersionMerge() { OrderVersionMergeSelfTest.main(new String[0]); }
    @Test public void orderActionIntent() { OrderActionIntentSelfTest.main(new String[0]); }
}
