package com.citycentercallcenter;

import android.content.Context;
import android.os.RemoteException;

import com.sunmi.peripheral.printer.InnerPrinterCallback;
import com.sunmi.peripheral.printer.InnerPrinterException;
import com.sunmi.peripheral.printer.InnerPrinterManager;
import com.sunmi.peripheral.printer.SunmiPrinterService;
import com.sunmi.peripheral.printer.InnerResultCallback;

/**
 * SUNMI printer bridge.
 *
 * Hybrid receipt printing: stable header/customer/payment/time text uses SUNMI
 * native text, while Arabic-sensitive item and totals blocks arrive as 384 px
 * thermal bitmaps prepared by ReceiptRenderer. This avoids native multi-column
 * Arabic shaping/wrapping problems without rasterizing the entire receipt.
 */
final class SunmiPrinterController {
    private static final byte[] BOLD_ON = new byte[]{0x1B, 0x45, 0x01};
    private static final byte[] BOLD_OFF = new byte[]{0x1B, 0x45, 0x00};
    private static final Object PHYSICAL_PRINTER_LOCK = new Object();

    private volatile SunmiPrinterService service;
    private volatile boolean hasPrinter;
    private volatile boolean bound;

    private final InnerPrinterCallback callback = new InnerPrinterCallback() {
        @Override protected void onConnected(SunmiPrinterService p) {
            service = p;
            try { hasPrinter = InnerPrinterManager.getInstance().hasPrinter(p); }
            catch (InnerPrinterException e) { hasPrinter = false; }
        }
        @Override protected void onDisconnected() { service = null; hasPrinter = false; bound = false; }
    };

    void bind(Context c) {
        if (c == null || bound) return;
        try {
            bound = InnerPrinterManager.getInstance().bindService(c.getApplicationContext(), callback);
            if (!bound) { service = null; hasPrinter = false; }
        } catch (InnerPrinterException e) {
            bound = false; service = null; hasPrinter = false;
        }
    }

    void unbind(Context c) {
        if (c == null || !bound) return;
        try { InnerPrinterManager.getInstance().unBindService(c.getApplicationContext(), callback); }
        catch (InnerPrinterException ignored) {}
        finally { bound = false; service = null; hasPrinter = false; }
    }

    boolean isAvailable() { return service != null && hasPrinter; }
    String connectionLabel() { return isAvailable() ? "Ready" : bound ? "Connecting / no built-in printer detected" : "Not connected"; }

    String statusMessage() {
        SunmiPrinterService s = service;
        if (s == null || !hasPrinter) return "Built-in Sunmi printer is not available";
        try {
            int state = s.updatePrinterState();
            switch (state) {
                case 1: return "Ready";
                case 2: return "Printer is still initializing";
                case 3: return "Printer hardware interface is abnormal";
                case 4: return "Printer is out of paper";
                case 5: return "Printer is overheating";
                case 6: return "Printer cover is open";
                case 7: return "Printer cutter is abnormal";
                case 8: return "Printer cutter is normal";
                case 9: return "Black-mark paper not found";
                case 505: return "Printer does not exist";
                default: return "Printer status code " + state;
            }
        } catch (RemoteException e) {
            return "Printer service error";
        }
    }

    boolean isReady() {
        SunmiPrinterService s = service;
        if (s == null || !hasPrinter) return false;
        try { return s.updatePrinterState() == 1; }
        catch (RemoteException e) { return false; }
    }

    static final class OutputUncertainException extends RemoteException {
        OutputUncertainException() { super("PRINT_RESULT_UNKNOWN: Check the paper before requesting another copy."); }
    }

    void printDocument(ReceiptRenderer.ReceiptDocument document) throws RemoteException {
        synchronized (PHYSICAL_PRINTER_LOCK) {
            SunmiPrinterService s = service;
            if (s == null || !hasPrinter) throw new RemoteException("Sunmi printer service is not connected");
            if (s.updatePrinterState() != 1) throw new RemoteException(statusMessage());
            if (document == null || document.parts.isEmpty()) throw new RemoteException("Receipt is empty");

            boolean submitted = false;
            try {
            s.enterPrinterBuffer(true);
            s.printerInit(null);
            boolean currentBold = false;

            for (ReceiptRenderer.Part part : document.parts) {
                if (part.kind == ReceiptRenderer.ReceiptDocument.KIND_BITMAP) {
                    if (part.bitmap == null || part.bitmap.isRecycled()) throw new RemoteException("Receipt image is unavailable");
                    if (currentBold) { s.sendRAWData(BOLD_OFF, null); currentBold = false; }
                    s.setAlignment(1, null);
                    s.printBitmap(part.bitmap, null);
                    s.lineWrap(1, null);
                } else if (part.kind == ReceiptRenderer.ReceiptDocument.KIND_QR) {
                    if (currentBold) { s.sendRAWData(BOLD_OFF, null); currentBold = false; }
                    s.setAlignment(1, null);
                    // Existing SDK's QR output remains inside the same completion-tracked buffer.
                    s.printQRCode(part.text, 5, 2, null);
                    s.lineWrap(1, null);
                } else if (part.kind == ReceiptRenderer.ReceiptDocument.KIND_NATIVE_TEXT) {
                    s.setAlignment(part.alignment, null);
                    if (part.bold != currentBold) {
                        s.sendRAWData(part.bold ? BOLD_ON : BOLD_OFF, null);
                        currentBold = part.bold;
                    }
                    String text = part.text == null ? "" : part.text;
                    if (!text.endsWith("\n")) text += "\n";
                    // SUNMI's own demo uses printTextWithFont for native vector text and
                    // supports passing null for the built-in typeface.
                    s.printTextWithFont(text, null, part.fontSize, null);
                } else if (part.kind == ReceiptRenderer.ReceiptDocument.KIND_COLUMNS) {
                    s.setAlignment(0, null);
                    if (part.bold != currentBold) {
                        s.sendRAWData(part.bold ? BOLD_ON : BOLD_OFF, null);
                        currentBold = part.bold;
                    }
                    s.setFontSize(part.fontSize, null);
                    s.printColumnsText(part.columnTexts, part.columnWidths, part.columnAligns, null);
                } else if (part.kind == ReceiptRenderer.ReceiptDocument.KIND_FEED) {
                    s.lineWrap(Math.max(1, part.feedLines), null);
                }
            }

            if (currentBold) s.sendRAWData(BOLD_OFF, null);
            s.setAlignment(0, null);
            try { s.autoOutPaper(null); }
            catch (RemoteException e) { s.lineWrap(3, null); }
            PrintCompletion completion = new PrintCompletion();
            submitted = true; // A lost Binder reply after this point is ambiguous.
            s.exitPrinterBufferWithCallback(true, new InnerResultCallback() {
                @Override public void onRunResult(boolean success) { /* command accepted, not printed */ }
                @Override public void onReturnString(String value) { }
                @Override public void onRaiseException(int code, String message) { /* await the transaction result */ }
                @Override public void onPrintResult(int code, String message) { completion.onPrintResult(code); }
            });
            if (!completion.awaitSuccess(60000L)) throw new OutputUncertainException();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new OutputUncertainException();
            } catch (RemoteException e) {
                if (submitted) throw new OutputUncertainException();
                throw e;
            } finally {
                // Discard only unsubmitted buffered commands; never resubmit on failure.
                if (!submitted) { try { s.enterPrinterBuffer(true); s.exitPrinterBuffer(false); } catch (Exception ignored) { } }
            }
        }
    }
}
