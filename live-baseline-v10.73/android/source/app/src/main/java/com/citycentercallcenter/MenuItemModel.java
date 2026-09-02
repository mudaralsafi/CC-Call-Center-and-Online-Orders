package com.citycentercallcenter;

import org.json.JSONObject;

final class MenuItemModel {
    final String sku;
    final String name;
    final String category;
    final long price;
    final boolean available;
    MenuItemModel(JSONObject o, boolean available) {
        this.sku=o.optString("sku",""); this.name=o.optString("name",""); this.category=o.optString("category","");
        this.price=Math.round(o.optDouble("price",0)); this.available=available;
    }
    String fingerprint(){return sku+"|"+name+"|"+category+"|"+price+"|"+available;}
}
