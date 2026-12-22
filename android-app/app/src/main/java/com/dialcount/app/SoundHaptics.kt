package com.dialcount.app

import android.content.Context
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

class SoundHaptics(private val context: Context) {
    private val toneGenerator: ToneGenerator? = runCatching {
        ToneGenerator(AudioManager.STREAM_MUSIC, 65)
    }.getOrNull()

    private val vibrator: Vibrator? by lazy {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val manager = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            manager?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
    }

    fun playTap(soundEnabled: Boolean, isMilestone: Boolean) {
        if (soundEnabled) {
            val tone = if (isMilestone) ToneGenerator.TONE_PROP_BEEP2 else ToneGenerator.TONE_PROP_ACK
            toneGenerator?.startTone(tone, if (isMilestone) 120 else 35)
        }
        vibrate(if (isMilestone) longArrayOf(0, 16, 40, 22) else longArrayOf(0, 12))
    }

    fun playUndo(soundEnabled: Boolean) {
        if (soundEnabled) {
            toneGenerator?.startTone(ToneGenerator.TONE_PROP_BEEP, 35)
        }
        vibrate(longArrayOf(0, 8))
    }

    fun playReset(soundEnabled: Boolean) {
        if (soundEnabled) {
            toneGenerator?.startTone(ToneGenerator.TONE_PROP_NACK, 80)
        }
        vibrate(longArrayOf(0, 10, 30, 10))
    }

    fun playAlarm(soundEnabled: Boolean) {
        if (soundEnabled) {
            toneGenerator?.startTone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD, 480)
        }
        vibrate(longArrayOf(0, 220, 100, 220, 100, 320))
    }

    private fun vibrate(pattern: LongArray) {
        val v = vibrator ?: return
        if (!v.hasVibrator()) return
        runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v.vibrate(VibrationEffect.createWaveform(pattern, -1))
            } else {
                @Suppress("DEPRECATION")
                v.vibrate(pattern, -1)
            }
        }
    }

    fun release() {
        toneGenerator?.release()
    }
}
