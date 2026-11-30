package com.citycentercallcenter;

import org.junit.Test;
import static org.junit.Assert.assertEquals;

public class BranchNoteTextTest {
    @Test public void showsOperatorTextWithoutChangingLineBreaksOrPunctuation() {
        String text = "بدون بصل\nمناديل \"إضافية\"";
        assertEquals(text, BranchNoteText.display(text, "ملاحظة قديمة", true));
    }

    @Test public void stripsTheKnownLegacyAuditWrapperWithoutDroppingQuotedText() {
        String before = "Old note";
        String text = "Order note: \"Old note\" -> \"Old note | بدون بصل -> مع مناديل \"إضافية\"\"";
        assertEquals("بدون بصل -> مع مناديل \"إضافية\"", BranchNoteText.display(text, before, true));
        assertEquals(text, BranchNoteText.display(text, "Different prior note", true));
    }

    @Test public void localizesClearedNotesInArabic() {
        assertEquals("تم حذف ملاحظة الطلب", BranchNoteText.display("Order note: \"Old note\" -> none", "Old note", true));
        assertEquals("بركر: تم حذف ملاحظة المادة", BranchNoteText.display("بركر: Item note cleared", "", true));
    }
}
