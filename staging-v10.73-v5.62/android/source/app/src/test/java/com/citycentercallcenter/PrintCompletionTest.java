package com.citycentercallcenter;
import org.junit.Test;
import static org.junit.Assert.*;
public class PrintCompletionTest {
    @Test public void acceptedCommandsAreNotCompletedReceipts() throws Exception { assertFalse(new PrintCompletion().awaitSuccess(5)); }
    @Test public void successfulTransactionIsCompleted() throws Exception {
        PrintCompletion result=new PrintCompletion();result.onPrintResult(0);assertTrue(result.awaitSuccess(5));
    }
    @Test public void paperFailureIsNotSuccess() throws Exception {
        PrintCompletion result=new PrintCompletion();result.onPrintResult(1);assertFalse(result.awaitSuccess(5));
    }
    @Test public void lateContradictoryCallbackCannotRewriteFirstResult() throws Exception {
        PrintCompletion result=new PrintCompletion();result.onPrintResult(1);result.onPrintResult(0);assertFalse(result.awaitSuccess(5));
    }
    @Test public void interruptedWorkerDoesNotAcknowledgePrint() throws Exception {
        Thread.currentThread().interrupt();
        try { new PrintCompletion().awaitSuccess(100);fail("Expected interruption"); }
        catch(InterruptedException expected) { }
        finally { Thread.interrupted(); }
    }
}
