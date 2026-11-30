package com.citycentercallcenter;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import static org.junit.Assert.*;

public final class OrderProjectionTest {
    @Test public void receiptUsesAssignmentOrRecoveryTimeAndKeepsTheScheduledTime() throws Exception {
        JSONObject order = new JSONObject().put("createdAt", "2026-11-27T12:00:00Z").put("eta", 40);
        assertEquals(OrderModel.parseMs("2026-11-27T12:40:00Z"), new OrderModel(order).expectedDeliveryMs(0));
        order.put("branchReceivedAt", "2026-11-27T12:15:00Z");
        assertEquals(OrderModel.parseMs("2026-11-27T12:55:00Z"), new OrderModel(order).expectedDeliveryMs(0));
        order.put("deliveryEstimateStartedAt", "2026-11-27T12:25:00Z");
        assertEquals(OrderModel.parseMs("2026-11-27T13:05:00Z"), new OrderModel(order).expectedDeliveryMs(0));
        assertEquals("16:05", DisplayFormat.baghdadTime(new OrderModel(order).expectedDeliveryMs(0)));
        assertEquals(OrderModel.parseMs("2026-11-27T12:15:00Z"), new OrderModel(order).receivedMs());
        order.put("branchReceivedAt", "2026-11-27T12:30:00Z");
        assertEquals(OrderModel.parseMs("2026-11-27T13:10:00Z"), new OrderModel(order).expectedDeliveryMs(0));
        order.put("deliveryWhen", "later").put("scheduledAt", "2026-11-27T17:00:00+03:00");
        assertEquals(OrderModel.parseMs("2026-11-27T14:00:00Z"), new OrderModel(order).expectedDeliveryMs(0));
        order.put("scheduledAt", "2026-11-27T17:00");
        assertEquals(OrderModel.parseMs("2026-11-27T14:00:00Z"), new OrderModel(order).expectedDeliveryMs(0));
        assertEquals("17:00", DisplayFormat.baghdadTime(new OrderModel(order).expectedDeliveryMs(0)));
    }

    @Test public void repeatableModifiersShowExactPortionsAndLegacyOptionsStillRender() throws Exception {
        OrderModel.Modifier salad = new OrderModel.Modifier(new JSONObject()
            .put("name", "سلطة لهانة").put("price", 250).put("quantity", 3).put("repeatable", true));
        OrderModel.Modifier hummus = new OrderModel.Modifier(new JSONObject()
            .put("name", "حمص").put("quantity", 1).put("repeatable", true));
        OrderModel.Modifier twoHummus = new OrderModel.Modifier(new JSONObject()
            .put("name", "حمص").put("quantity", 2).put("repeatable", true));
        OrderModel.Modifier legacy = new OrderModel.Modifier(new JSONObject().put("name", "حمص"));
        OrderModel.Modifier legacyRepeated = new OrderModel.Modifier(new JSONObject().put("name", "حمص").put("qty", 2));
        assertEquals("3 × سلطة لهانة", salad.quantityLabel(salad.name));
        assertEquals(750, salad.quantity * salad.price);
        assertEquals("1 × حمص", hummus.quantityLabel(hummus.name));
        assertEquals("2 × حمص", twoHummus.quantityLabel(twoHummus.name));
        assertEquals("حمص", legacy.quantityLabel(legacy.name));
        assertEquals("2 × حمص", legacyRepeated.quantityLabel(legacyRepeated.name));
    }

    private JSONObject order(String id,int version,String status,String at,String note) throws Exception {
        return new JSONObject().put("id",id).put("contentVersion",version).put("status",status).put("stateUpdatedAt",at).put("generalNotes",note);
    }
    private JSONObject list(String at,JSONObject... orders) throws Exception {
        return new JSONObject().put("rows",new JSONArray().put(new JSONObject().put("key","cc6_orders").put("updated_at",at).put("value",new JSONArray(orders))));
    }
    @Test public void directResponseDoesNotAdvanceCollectionAndOldListKeepsNewNote() throws Exception {
        AppState state=new AppState();String first="2026-09-05T10:00:00Z",newer="2026-09-05T10:00:03Z";
        state.applyChanges(list(first,order("1",1,"accepted",first,"old")));
        state.upsertOrder(order("1",2,"accepted",newer,"new"),newer);
        assertEquals(first,state.version("cc6_orders"));
        state.applyChanges(list(first,order("1",1,"accepted",first,"old")));
        assertEquals("new",state.array("cc6_orders").getJSONObject(0).getString("generalNotes"));
    }
    @Test public void lateCommittedRowIsAppliedEvenWithOlderCollectionTimestamp() throws Exception {
        AppState state=new AppState();String at="2026-09-05T10:00:03Z",earlier="2026-09-05T10:00:00Z";
        state.applyChanges(list(at,order("1",3,"dispatched",at,"new")));
        state.applyChanges(list(earlier,order("1",2,"accepted",earlier,"old"),order("late",1,"waiting",earlier,"late")));
        assertEquals(2,state.array("cc6_orders").length());
        assertEquals("dispatched",state.array("cc6_orders").getJSONObject(0).getString("status"));
    }
    @Test public void bootstrapCannotRegressNewerDirectResult() throws Exception {
        AppState state=new AppState();String at="2026-09-05T10:00:03Z",earlier="2026-09-05T10:00:00Z";
        state.upsertOrder(order("1",3,"dispatched",at,"new"),at);
        state.applyBootstrap(new JSONObject().put("state",new JSONObject().put("cc6_orders",new JSONArray().put(order("1",2,"accepted",earlier,"old")))).put("versions",new JSONObject().put("cc6_orders",earlier)));
        assertEquals("new",state.array("cc6_orders").getJSONObject(0).getString("generalNotes"));
    }
}
