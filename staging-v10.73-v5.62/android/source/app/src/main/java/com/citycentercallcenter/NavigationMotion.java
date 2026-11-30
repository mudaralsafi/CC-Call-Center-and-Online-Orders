package com.citycentercallcenter;

import android.animation.ValueAnimator;
import android.os.Build;
import android.view.View;
import android.view.animation.DecelerateInterpolator;

/** Short property animations. Navigation and data updates run before the animation settles. */
final class NavigationMotion {
    private static final DecelerateInterpolator EASE_OUT = new DecelerateInterpolator();

    private NavigationMotion() {}

    static boolean enabled() {
        // Earlier Android versions apply the system animator duration scale themselves.
        return Build.VERSION.SDK_INT < 26 || ValueAnimator.areAnimatorsEnabled();
    }

    static void enterPage(View page) {
        reset(page);
        if (!enabled()) return;
        page.setTranslationY(Ui.dp(page.getContext(), 8));
        page.animate().translationY(0f).setDuration(155).setInterpolator(EASE_OUT).start();
    }

    static void enterTab(View results, int direction) {
        reset(results);
        if (!enabled()) return;
        results.setTranslationX(direction * Ui.dp(results.getContext(), 6));
        results.animate().translationX(0f).setDuration(125).setInterpolator(EASE_OUT).start();
    }

    static void reset(View view) {
        view.animate().cancel();
        view.setTranslationX(0f);
        view.setTranslationY(0f);
    }
}
