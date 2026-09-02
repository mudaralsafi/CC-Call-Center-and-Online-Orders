package com.citycentercallcenter;

/** Runnable with plain javac/java so it does not require an Android test runtime. */
public final class ReceiptTextTest {
    public static void main(String[] args) {
        expect("بدون بصل | صوص قليل", ReceiptText.dedupeOrderNotes(" بدون  بصل | صوص قليل | بدون بصل "));
        expect("No onion", ReceiptText.dedupeOrderNotes("No onion | no   onion"));
        expect("Original | Added", ReceiptText.appendDistinctOrderNote("Original", "Added"));
        expect("Original", ReceiptText.appendDistinctOrderNote("Original", " original "));
        expect("ملاحظة الموظف", ReceiptText.orderNotesForReceipt(
            "ملاحظة الموظف",
            "Added 1 x Burger\nBurger quantity: 1 -> 2\nTotal: 12500 -> 19000"
        ));
        expect("", ReceiptText.orderNotesForReceipt(
            "",
            "Added 1 x Burger\nTotal: 12500 -> 19000"
        ));
        if (!ReceiptText.containsSemanticNote("A | B", " b ")) throw new AssertionError("semantic membership failed");
        if (ReceiptText.containsSemanticNote("A | B", "C")) throw new AssertionError("false semantic membership");
        expect("بدون: بصل", ReceiptText.formatArabicModifier("بدون بصل", "No Onion"));
        expect("زيادة كاتشاب", ReceiptText.formatArabicModifier("زيادة كاتشاب", "Extra Ketchup"));
        expect("تبولة", ReceiptText.formatArabicModifier("تبولة", "Tabbouleh"));
        expect("زيادة صلصة", ReceiptText.formatArabicModifier("اختيار: زيادة صلصة", "Extra Sauce"));
        expect("بدون: جبن", ReceiptText.formatArabicModifier("بدون: جبن", "No Cheese"));
        expect("", ReceiptText.reprintLabel(1, true));
        expect("إعادة طباعة رقم 2", ReceiptText.reprintLabel(2, true));
        expect("Reprint #3", ReceiptText.reprintLabel(3, false));
        System.out.println("ReceiptTextTest: PASS");
    }

    private static void expect(String expected, String actual) {
        if (!expected.equals(actual)) throw new AssertionError("expected <" + expected + "> but was <" + actual + ">");
    }
}
