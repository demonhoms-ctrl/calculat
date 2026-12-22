package com.dialcount.app

import android.content.Context
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import java.util.Calendar
import kotlin.math.max

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MaterialTheme {
                DialCountApp()
            }
        }
    }
}

@Composable
private fun DialCountApp() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("dial_count_prefs", Context.MODE_PRIVATE) }
    val soundHaptics = remember { SoundHaptics(context) }

    DisposableEffect(Unit) {
        onDispose { soundHaptics.release() }
    }

    var count by remember { mutableIntStateOf(prefs.getInt("count", 0)) }
    var soundEnabled by remember { mutableStateOf(prefs.getBoolean("soundEnabled", true)) }
    var timerDurationSec by remember { mutableIntStateOf(prefs.getInt("timerDurationSec", 300)) }
    var tapSequence by remember { mutableIntStateOf(0) }
    var calendar by remember { mutableStateOf(Calendar.getInstance()) }

    // Synchronize real-time clock tick precisely to each second boundary
    LaunchedEffect(Unit) {
        while (true) {
            val now = Calendar.getInstance()
            calendar = now
            val delayMs = 1000L - now.get(Calendar.MILLISECOND) + 10L
            delay(max(16L, delayMs))
        }
    }

    fun updateCount(next: Int) {
        count = next
        prefs.edit().putInt("count", next).apply()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFFECEEEA))
            .safeDrawingPadding()
    ) {
        // Part 1 (Top): Real-time Analog Clock + Large 3-Digit Click Counter Below
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1.38f)
                .padding(horizontal = 12.dp, vertical = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                AnalogClockCanvas(
                    calendar = calendar,
                    tapSequence = tapSequence
                )
            }

            ThreeDigitCounterDisplay(count = count)
        }

        HorizontalDivider(color = Color(0xFFD5D9D3), thickness = 1.dp)

        // Part 2 (Middle): Countdown Timer with Completion Alert
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .weight(0.90f)
                .background(Color(0xFFE7EAE5))
                .padding(horizontal = 12.dp, vertical = 10.dp)
        ) {
            CountdownTimerSection(
                initialDurationSec = timerDurationSec,
                soundEnabled = soundEnabled,
                soundHaptics = soundHaptics,
                onDurationChanged = { nextSec ->
                    timerDurationSec = nextSec
                    prefs.edit().putInt("timerDurationSec", nextSec).apply()
                }
            )
        }

        HorizontalDivider(color = Color(0xFFD5D9D3), thickness = 1.dp)

        // Part 3 (Bottom): Full-Surface Tap Counter Pad
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .weight(0.72f)
                .background(Color(0xFFE3E6E1))
                .padding(horizontal = 12.dp, vertical = 10.dp)
        ) {
            TapPadSection(
                count = count,
                soundEnabled = soundEnabled,
                onIncrement = {
                    val next = count + 1
                    updateCount(next)
                    tapSequence += 1
                    soundHaptics.playTap(soundEnabled, isMilestone = next % 100 == 0)
                },
                onDecrement = {
                    if (count > 0) {
                        updateCount(count - 1)
                        soundHaptics.playUndo(soundEnabled)
                    }
                },
                onResetConfirmed = {
                    updateCount(0)
                    soundHaptics.playReset(soundEnabled)
                },
                onToggleSound = {
                    soundEnabled = !soundEnabled
                    prefs.edit().putBoolean("soundEnabled", soundEnabled).apply()
                }
            )
        }
    }
}

@Composable
private fun ThreeDigitCounterDisplay(count: Int) {
    val raw = max(0, count).toString()
    val padded = raw.padStart(max(3, raw.length), '0')
    val firstNonZero = padded.indexOfFirst { it != '0' }

    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        Row(
            modifier = Modifier
                .clip(RoundedCornerShape(14.dp))
                .background(Color(0xFF16191D))
                .border(1.dp, Color(0xFF2C3138), RoundedCornerShape(14.dp))
                .padding(horizontal = 14.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                text = "النقرات",
                fontSize = 15.sp,
                fontWeight = FontWeight.SemiBold,
                color = Color(0xFFB4BCC6)
            )
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    padded.forEachIndexed { index, ch ->
                        val isLeadingZero = index < padded.lastIndex && (firstNonZero == -1 || index < firstNonZero)
                        Box(
                            modifier = Modifier
                                .width(36.dp)
                                .height(42.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            if (index > 0) {
                                Box(
                                    modifier = Modifier
                                        .align(Alignment.CenterStart)
                                        .width(1.dp)
                                        .height(28.dp)
                                        .background(Color.White.copy(alpha = 0.1f))
                                )
                            }
                            Text(
                                text = ch.toString(),
                                fontFamily = FontFamily.Monospace,
                                fontSize = 30.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isLeadingZero) Color(0xFF555D67) else Color(0xFFF8F9F8)
                            )
                        }
                    }
                }
            }
        }
    }
}
