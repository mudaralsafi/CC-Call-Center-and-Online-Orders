package com.citycentercallcenter;

import android.content.Context;
import android.content.SharedPreferences;
import android.text.TextUtils;
import android.view.View;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

final class Language {
    private static final String PREFS = "cc_native_ui";
    private static final String KEY = "language";
    private static final String DEFAULT_AR_MIGRATION = "default_ar_v39";
    private final SharedPreferences prefs;
    private String code;

    private static final Map<String,String> AR = new HashMap<>();
    static {
        AR.put("Harithiya","الحارثية"); AR.put("Saydia","السيدية"); AR.put("Naseem","النسيم");
        AR.put("Baghdad Mall","بغداد مول"); AR.put("Babylon Mall","بابلون مول"); AR.put("Jadriya Mall","مول الجادرية");
        AR.put("Mansour Mall","مول المنصور"); AR.put("Mansour","المنصور"); AR.put("Karrada","الكرادة"); AR.put("Baghdad","بغداد");
        AR.put("Chicken Shawarma","شاورما دجاج"); AR.put("Beef Shawarma","شاورما لحم"); AR.put("Arabic Shawarma","شاورما عربي");
        AR.put("Shawarma Saj","شاورما صاج"); AR.put("Double Shawarma","شاورما دبل"); AR.put("Shawarma Meal","وجبة شاورما"); AR.put("Shawarma Box","بوكس شاورما");
        AR.put("Chicken Burger","بركر دجاج"); AR.put("Beef Burger","بركر لحم"); AR.put("Cheese Burger","بركر جبن");
        AR.put("Double Beef Burger","دبل بركر لحم"); AR.put("Double Chicken Burger","دبل بركر دجاج");
        AR.put("Zinger","زنجر"); AR.put("Escalope","اسكالوب"); AR.put("Chicken Fillet","فيلية دجاج");
        AR.put("Family Meal 1","وجبة عائلية 1"); AR.put("Family Meal 2","وجبة عائلية 2"); AR.put("Combo Meal","وجبة كومبو"); AR.put("City Center Meal","وجبة سيتي سنتر");
        AR.put("Small Fries","فنكر صغير"); AR.put("Medium Fries","فنكر وسط"); AR.put("Large Fries","فنكر كبير");
        AR.put("Chicken Strips","ستربس دجاج"); AR.put("Chicken Wings","أجنحة دجاج");
        AR.put("Pepsi","بيبسي"); AR.put("Diet Pepsi","بيبسي دايت"); AR.put("7UP","سفن أب"); AR.put("Mirinda","ميرندا"); AR.put("Water","ماء"); AR.put("Ayran","لبن");
        AR.put("No Pickles","بدون مخلل"); AR.put("No Onion","بدون بصل"); AR.put("No Sauce","بدون صوص");
        AR.put("Extra Cheese","جبن إضافي"); AR.put("Extra Sauce","صوص إضافي"); AR.put("Extra Chicken","دجاج إضافي"); AR.put("Extra Beef","لحم إضافي");
        AR.put("Extra Bread","خبز إضافي"); AR.put("Extra Pickles","مخلل إضافي"); AR.put("Extra Jalapeno","هالبينو إضافي");
        AR.put("Cash","نقداً");
        AR.put("Shawarma","شاورما"); AR.put("Burgers","بركر"); AR.put("Fried Chicken","دجاج مقلي"); AR.put("Pizza","بيتزا");
        AR.put("Sandwiches","ساندويشات"); AR.put("Meals","وجبات"); AR.put("Fries & Sides","فنكر وإضافات"); AR.put("Appetizers","مقبلات");
        AR.put("Salads","سلطات"); AR.put("Sauces","صوصات"); AR.put("Drinks","مشروبات"); AR.put("Kids","أطفال"); AR.put("Desserts","حلويات");
    }

    Language(Context c) {
        prefs = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(DEFAULT_AR_MIGRATION, false)) {
            code = "ar";
            prefs.edit().putString(KEY, "ar").putBoolean(DEFAULT_AR_MIGRATION, true).apply();
        } else {
            code = prefs.getString(KEY, "ar");
            if (!"ar".equals(code) && !"en".equals(code)) code = "ar";
        }
    }

    boolean isArabic() { return "ar".equals(code); }
    String code() { return code; }
    int direction() { return isArabic() ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR; }
    Locale locale() { return isArabic() ? new Locale("ar", "IQ") : Locale.ENGLISH; }

    void set(String next) {
        code = "en".equals(next) ? "en" : "ar";
        prefs.edit().putString(KEY, code).apply();
    }

    String t(String en, String ar) { return Ui.phrase(isArabic(), en, ar); }

    String ar(String value) {
        if (value == null) return "";
        String x = AR.get(value);
        return x == null ? value : x;
    }

    String display(String value) { return isArabic() ? ar(value) : (value == null ? "" : value); }

    String status(String value) {
        String s = value == null ? "waiting" : value.toLowerCase(Locale.US);
        String en, ar;
        if ("waiting".equals(s)) { en="Waiting"; ar="بانتظار القبول"; }
        else if ("accepted".equals(s)) { en="Preparing"; ar="قيد التحضير"; }
        else if ("dispatched".equals(s)) { en="Dispatched"; ar="خرج للتوصيل"; }
        else if ("delivered".equals(s)) { en="Delivered"; ar="تم التوصيل"; }
        else if ("cancelled".equals(s)) { en="Cancelled"; ar="ملغى"; }
        else if ("failed".equals(s) || "failed_delivery".equals(s)) { en="Failed Delivery"; ar="تعذر التوصيل"; }
        else return value == null ? "" : value;
        return Ui.phrase(isArabic(), en, ar);
    }


    String systemMessage(String value) {
        if (value == null) return "";
        String raw = value.trim();
        if (!isArabic() || raw.isEmpty() || hasArabic(raw)) return raw;
        String x = raw.toLowerCase(Locale.US);
        if (x.contains("no internet connection") || x.contains("network connection failed") || x.contains("unable to resolve") || x.contains("failed to connect")) return "لا يوجد اتصال بالإنترنت.";
        if (x.contains("could not sign in") || x.contains("invalid username or password")) return "اسم المستخدم أو كلمة المرور غير صحيحة.";
        if (x.contains("invalid login response")) return "تعذر إكمال تسجيل الدخول.";
        if (x.contains("branch manager accounts")) return "هذا التطبيق مخصص لحسابات مدير الفرع.";
        if (x.contains("keep me signed in")) return "تعذر تفعيل إبقائي مسجلاً. حاول مرة أخرى.";
        if (x.contains("session expired") || x.contains("unauthorized")) return "انتهت الجلسة. سجل الدخول مرة أخرى.";
        if (x.contains("could not refresh branch data") || x.contains("sync delayed")) return "تعذر تحديث بيانات الفرع مؤقتاً.";
        if (x.contains("invalid order")) return "الطلب غير صالح.";
        if (x.contains("already updating")) return "يجري تحديث هذا الطلب بالفعل.";
        if (x.contains("refreshing. press the action again")) return "تغيّر الطلب للتو. تم تحديثه؛ اضغط الإجراء مرة أخرى.";
        if (x.contains("order changed on another device")) return "تم تغيير الطلب من جهاز آخر. تم تحديث البيانات.";
        if (x.contains("pending order modification") || x.contains("pending order change before dispatch")) return "يوجد تعديل بانتظار اعتماد الفرع. راجع التعديل أولاً.";
        if (x.contains("pending order note before dispatch")) return "توجد ملاحظة جديدة. اقرأها وأكّد الاطلاع عليها قبل إخراج الطلب للتوصيل.";
        if (x.contains("pending order modification requires branch approval")) return "يوجد تعديل بانتظار اعتماد الفرع قبل تنفيذ هذا الإجراء.";
        if (x.contains("pending order note must be acknowledged before dispatch")) return "توجد ملاحظة جديدة. اقرأها وأكّد الاطلاع عليها قبل إخراج الطلب للتوصيل.";
        if (x.contains("order status is now waiting")) return "حالة الطلب الآن: بانتظار القبول.";
        if (x.contains("order status is now accepted")) return "حالة الطلب الآن: قيد التحضير.";
        if (x.contains("order status is now dispatched")) return "حالة الطلب الآن: خرج للتوصيل.";
        if (x.contains("order status is now delivered")) return "حالة الطلب الآن: تم التوصيل.";
        if (x.contains("order status is now cancelled")) return "حالة الطلب الآن: ملغى.";
        if (x.contains("order status is now failed")) return "حالة الطلب الآن: تعذر التوصيل.";
        if (x.contains("status update failed")) return "تعذر تحديث حالة الطلب.";
        if (x.contains("server did not return the updated order")) return "تعذر استلام الطلب المحدث من الخادم.";
        if (x.contains("could not update branch status")) return "تعذر تحديث حالة الفرع.";
        if (x.contains("availability changed on another device")) return "تم تغيير التوفر من جهاز آخر. تم تحديث البيانات.";
        if (x.contains("could not update availability")) return "تعذر تحديث توفر المادة.";
        if (x.contains("could not update modifier")) return "تعذر تحديث توفر الإضافة.";
        if (x.contains("area status changed on another device")) return "تم تغيير حالة المنطقة من جهاز آخر. تم تحديث البيانات.";
        if (x.contains("could not update area status")) return "تعذر تحديث حالة المنطقة.";
        if (x.contains("no longer has a pending revision")) return "لم يعد لهذا الطلب تعديل معلق.";
        if (x.contains("no pending order changes")) return "لا توجد تغييرات معلقة في هذا التعديل.";
        if (x.contains("could not approve revision")) return "تعذر اعتماد تعديل الطلب.";
        if (x.contains("branch managers may only update operational order status")) return "يمكن لمدير الفرع تحديث الحالة التشغيلية للطلب فقط.";
        if (x.contains("branch manager has no valid assigned branch")) return "لا يوجد فرع صالح مرتبط بهذا الحساب.";
        if (x.contains("cannot change another branch")) return "لا يمكنك تعديل فرع آخر.";
        if (x.contains("cannot change an order assigned to another branch")) return "لا يمكنك تعديل طلب تابع لفرع آخر.";
        if (x.contains("cannot move an order to another branch")) return "لا يمكنك نقل الطلب إلى فرع آخر.";
        if (x.contains("cannot add or delete orders")) return "لا يمكن لمدير الفرع إضافة أو حذف الطلبات.";
        if (x.contains("could not acknowledge cancellation")) return "تعذر تأكيد الاطلاع على إلغاء الطلب.";
        if (x.contains("could not acknowledge order note")) return "تعذر تأكيد الاطلاع على ملاحظة الطلب.";
        if (x.contains("order not found")) return "لم يتم العثور على الطلب.";
        if (x.contains("forbidden") || x.contains("permission required")) return "لا تملك الصلاحية لتنفيذ هذا الإجراء.";
        if (x.contains("conflict")) return "تم تغيير البيانات من جهاز آخر. تم تحديث البيانات.";
        if (x.contains("method not allowed")) return "هذا الإجراء غير مسموح.";
        return hasLatin(raw) ? "حدث خطأ غير متوقع. حاول مرة أخرى." : raw;
    }

    static boolean hasLatin(String s) {
        if (TextUtils.isEmpty(s)) return false;
        for (int i=0;i<s.length();i++) {
            char c=s.charAt(i);
            if ((c>='A'&&c<='Z') || (c>='a'&&c<='z')) return true;
        }
        return false;
    }

    static boolean hasArabic(String s) {
        if (TextUtils.isEmpty(s)) return false;
        for (int i=0;i<s.length();i++) {
            char c=s.charAt(i);
            if (c >= 0x0600 && c <= 0x06FF) return true;
        }
        return false;
    }
}
