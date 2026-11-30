package com.citycentercallcenter;

/** Displays current note text and supports notices queued by older agent builds. */
final class BranchNoteText {
    private BranchNoteText() { }

    static String display(String text, String previousOrderNote, boolean arabic) {
        String value = text == null ? "" : text.trim();
        String previous = previousOrderNote == null ? "" : previousOrderNote.trim();
        // Old notices contain a generated audit line with the order's exact prior note.
        String legacyPrefix = "Order note: " + (previous.isEmpty() ? "none" : "\"" + previous + "\"") + " -> ";
        if (value.startsWith(legacyPrefix)) {
            String after = value.substring(legacyPrefix.length());
            if ("none".equals(after)) value = "Order note cleared";
            else if (after.length() >= 2 && after.startsWith("\"") && after.endsWith("\"")) {
                value = after.substring(1, after.length() - 1);
                if (!previous.isEmpty() && value.startsWith(previous + " | ")) {
                    value = value.substring(previous.length() + 3).trim();
                }
            }
        }
        if (!arabic) return value;
        String[] lines = value.split("\n", -1);
        StringBuilder localized = new StringBuilder(value.length());
        for (int i = 0; i < lines.length; i++) {
            if (i > 0) localized.append('\n');
            String line = lines[i];
            if ("Order note cleared".equals(line)) localized.append("تم حذف ملاحظة الطلب");
            else if (line.endsWith(": Item note cleared")) {
                localized.append(line, 0, line.length() - ": Item note cleared".length()).append(": تم حذف ملاحظة المادة");
            } else {
                localized.append(line);
            }
        }
        return localized.toString();
    }
}
