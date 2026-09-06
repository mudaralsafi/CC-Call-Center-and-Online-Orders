package com.citycentercallcenter;
import org.json.JSONObject;
import org.junit.Test;
import static org.junit.Assert.*;

public class RiderReceiptDataTest {
    private static final String QR="ccr1:staging:11111111-2222-3333-4444-555555555555";
    @Test public void preservesLeadingZeroAndSnapshotQr() throws Exception {
        RiderReceiptData data=RiderReceiptData.from(new JSONObject().put("qr",QR).put("code","0012"));
        assertNotNull(data);assertEquals("0012",data.code);assertEquals(QR,data.qr);
    }
    @Test public void noCodePoolSpaceStillPrintsQr() throws Exception {
        RiderReceiptData data=RiderReceiptData.from(new JSONObject().put("qr",QR));
        assertNotNull(data);assertEquals("",data.code);
    }
    @Test public void oldReceiptsAndUntrustedQrDoNotGetRiderBlock() throws Exception {
        assertNull(RiderReceiptData.from(null));
        assertNull(RiderReceiptData.from(new JSONObject().put("qr","https://example.com")));
        assertNull(RiderReceiptData.from(new JSONObject().put("qr",QR.replace("staging","live"))));
    }
    @Test public void assignmentChangeInvalidatesBranchCardFingerprint() throws Exception {
        JSONObject raw=new JSONObject().put("id","synthetic-order").put("status","accepted");
        String before=new OrderModel(raw).fingerprint();
        raw.put("riderAssignment",new JSONObject().put("name","Synthetic Rider").put("version",1));
        assertNotEquals(before,new OrderModel(raw).fingerprint());
        String assigned=new OrderModel(raw).fingerprint();
        raw.getJSONObject("riderAssignment").put("name","Another rider").put("version",2);
        assertNotEquals(assigned,new OrderModel(raw).fingerprint());
    }
}
