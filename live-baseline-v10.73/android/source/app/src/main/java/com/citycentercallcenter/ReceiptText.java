package com.citycentercallcenter;

import java.util.LinkedHashSet;
import java.util.Locale;

/** Pure text helpers shared by receipt planning and JVM smoke tests. */
final class ReceiptText {
    private ReceiptText() { }

    static String normalizeNote(String value) {
        if (value == null) return "";
        return value.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }

    /**
     * Text revisions are materialized into generalNotes with " | " separators.
     * Preserve the operator's order while removing only exact semantic repeats.
     * Item notes are never passed here, so identical notes in different scopes
     * remain visible beneath their respective item / order section.
     */
    static String dedupeOrderNotes(String value) {
        if (value == null || value.trim().isEmpty()) return "";
        String[] parts = value.trim().split("\\s+\\|\\s+");
        LinkedHashSet<String> seen = new LinkedHashSet<>();
        StringBuilder out = new StringBuilder();
        for (String part : parts) {
            String display = part == null ? "" : part.trim().replaceAll("\\s+", " ");
            String key = normalizeNote(display);
            if (key.isEmpty() || !seen.add(key)) continue;
            if (out.length() > 0) out.append(" | ");
            out.append(display);
        }
        return out.toString();
    }

    static boolean containsSemanticNote(String notes, String candidate) {
        String wanted = normalizeNote(candidate);
        if (wanted.isEmpty()) return true;
        String deduped = dedupeOrderNotes(notes);
        if (deduped.isEmpty()) return false;
        for (String part : deduped.split("\\s+\\|\\s+")) {
            if (wanted.equals(normalizeNote(part))) return true;
        }
        return false;
    }

    static String appendDistinctOrderNote(String notes, String candidate) {
        String base = dedupeOrderNotes(notes);
        String addition = candidate == null ? "" : candidate.trim().replaceAll("\\s+", " ");
        if (addition.isEmpty() || containsSemanticNote(base, addition)) return base;
        return base.isEmpty() ? addition : base + " | " + addition;
    }

    /**
     * Receipts contain only genuine agent-entered order notes. The revision summary
     * is audit metadata and is deliberately ignored even when a revision was approved.
     */
    static String orderNotesForReceipt(String generalNotes, String internalRevisionSummary) {
        return dedupeOrderNotes(generalNotes);
    }

    /**
     * Keep the meaningful modifier wording and never prepend the generic group
     * label "اختيار". Only removals need an explanatory prefix on the receipt.
     */
    static String formatArabicModifier(String translated, String original) {
        String display = translated == null ? "" : translated.trim().replaceAll("\\s+", " ");
        String source = original == null ? "" : original.trim();
        if (display.startsWith("اختيار:")) display = display.substring("اختيار:".length()).trim();
        else if (display.startsWith("اختيار ")) display = display.substring("اختيار ".length()).trim();
        if (display.startsWith("بدون:")) return display;
        if (display.startsWith("بدون ")) return "بدون: " + display.substring(5).trim();
        if (source.toLowerCase(Locale.ROOT).startsWith("no ")) {
            String remainder = display;
            if (remainder.toLowerCase(Locale.ROOT).startsWith("no ")) remainder = remainder.substring(3).trim();
            return "بدون: " + remainder;
        }
        return display;
    }

    static String reprintLabel(int copyNumber, boolean arabic) {
        if (copyNumber <= 1) return "";
        return arabic ? "إعادة طباعة رقم " + copyNumber : "Reprint #" + copyNumber;
    }
}
