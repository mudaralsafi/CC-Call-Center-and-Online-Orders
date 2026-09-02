package com.citycentercallcenter;

import android.content.Context;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;

final class AlarmController {
    // A short, original three-pulse City Center cadence. It repeats until the
    // operational condition is cleared; it does not imitate a third-party sound.
    private static final long REPEAT_MS = 3_600L;
    private static final long ATTENTION_REPEAT_MS = 4_200L;
    private static final int ALERT_VOLUME = 100;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Vibrator vibrator;
    private final AudioManager audio;
    private ToneGenerator tone;
    private boolean activeRequested;
    private boolean active;
    private boolean attentionActive;
    private boolean testActive;

    AlarmController(Context c) {
        vibrator = (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
        audio = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        // Respect the volume selected on the dedicated terminal. Starting order reception
        // must never rewrite the device-wide alarm setting.
        try { tone = new ToneGenerator(AudioManager.STREAM_ALARM, ALERT_VOLUME); }
        catch (Throwable ignored) { tone = null; }
    }

    void setActive(boolean next) {
        activeRequested = next;
        updateIncomingState();
    }

    private void updateIncomingState() {
        boolean next = activeRequested && !attentionActive;
        if (active == next) return;
        active = next;
        handler.removeCallbacks(pattern);
        handler.removeCallbacks(incomingSecondPulse);
        handler.removeCallbacks(incomingThirdPulse);
        if (active) {
            playIncomingPattern();
            handler.postDelayed(pattern, REPEAT_MS);
        }
    }

    void setAttentionActive(boolean next) {
        if (attentionActive == next) { updateIncomingState(); return; }
        attentionActive = next;
        handler.removeCallbacks(attentionPattern);
        handler.removeCallbacks(attentionFollowUp);
        handler.removeCallbacks(attentionFinalPulse);
        if (!attentionActive) {
            try { if (tone != null) tone.stopTone(); } catch (Throwable ignored) { }
        }
        updateIncomingState();
        if (attentionActive) {
            playAttentionPattern();
            handler.postDelayed(attentionPattern, ATTENTION_REPEAT_MS);
        }
    }

    void playAttentionNow() { playAttentionPattern(); }

    private final Runnable pattern = new Runnable() {
        @Override public void run() {
            if (!active) return;
            playIncomingPattern();
            handler.postDelayed(this, REPEAT_MS);
        }
    };

    private final Runnable attentionPattern = new Runnable() {
        @Override public void run() {
            if (!attentionActive) return;
            playAttentionPattern();
            handler.postDelayed(this, ATTENTION_REPEAT_MS);
        }
    };

    private final Runnable attentionFollowUp = new Runnable() {
        @Override public void run() {
            if (attentionActive || testActive) tone(ToneGenerator.TONE_CDMA_ALERT_NETWORK_LITE, 520);
        }
    };

    private final Runnable attentionFinalPulse = new Runnable() {
        @Override public void run() {
            if (attentionActive || testActive) tone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD, 760);
        }
    };

    private final Runnable incomingSecondPulse = new Runnable() {
        @Override public void run() {
            if (active || testActive) tone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD, 480);
        }
    };

    private final Runnable incomingThirdPulse = new Runnable() {
        @Override public void run() {
            if (active || testActive) tone(ToneGenerator.TONE_CDMA_ALERT_NETWORK_LITE, 720);
        }
    };

    private final Runnable testPattern = new Runnable() {
        @Override public void run() {
            if (!testActive) return;
            playIncomingPattern();
            handler.postDelayed(this, REPEAT_MS);
        }
    };

    private boolean tone(int toneId, int durationMs) {
        final ToneGenerator t = tone;
        if (t == null) return false;
        try { t.startTone(toneId, durationMs); return true; }
        catch(Throwable ignored) { return false; }
    }

    private void playIncomingPattern() {
        handler.removeCallbacks(incomingSecondPulse);
        handler.removeCallbacks(incomingThirdPulse);
        tone(ToneGenerator.TONE_CDMA_ALERT_NETWORK_LITE, 520);
        handler.postDelayed(incomingSecondPulse, 610L);
        handler.postDelayed(incomingThirdPulse, 1_220L);
        vibrate(new long[]{0,170,80,170,80,260});
    }

    private void playAttentionPattern() {
        handler.removeCallbacks(attentionFollowUp);
        handler.removeCallbacks(attentionFinalPulse);
        tone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD, 620);
        handler.postDelayed(attentionFollowUp, 720L);
        handler.postDelayed(attentionFinalPulse, 1_420L);
        vibrate(new long[]{0,230,90,230,90,330});
    }

    private void vibrate(long[] pattern) {
        if (vibrator == null) return;
        try {
            if (!vibrator.hasVibrator()) return;
            if (Build.VERSION.SDK_INT >= 26) {
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1));
            } else {
                vibrator.vibrate(pattern, -1);
            }
        } catch(Throwable ignored) { }
    }

    boolean testSound() {
        playAttentionPattern();
        return tone != null;
    }

    boolean setTestActive(boolean next) {
        if (tone == null) return false;
        testActive = next;
        handler.removeCallbacks(testPattern);
        handler.removeCallbacks(incomingSecondPulse);
        handler.removeCallbacks(incomingThirdPulse);
        if (next) {
            playIncomingPattern();
            handler.postDelayed(testPattern, REPEAT_MS);
        } else {
            try { tone.stopTone(); } catch (Throwable ignored) { }
        }
        return true;
    }

    boolean isTestActive() { return testActive; }

    int alarmVolume() {
        try { return audio == null ? -1 : audio.getStreamVolume(AudioManager.STREAM_ALARM); }
        catch (Throwable ignored) { return -1; }
    }

    int maxAlarmVolume() {
        try { return audio == null ? -1 : audio.getStreamMaxVolume(AudioManager.STREAM_ALARM); }
        catch (Throwable ignored) { return -1; }
    }

    boolean isAlarmAudible() { return tone != null && alarmVolume() > 0; }

    void release() {
        activeRequested = false;
        active = false;
        attentionActive = false;
        testActive = false;
        handler.removeCallbacksAndMessages(null);
        try { if (tone != null) tone.release(); } catch(Throwable ignored) { }
        tone = null;
    }
}
