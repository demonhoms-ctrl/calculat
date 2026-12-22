package com.dialcount.app

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

private enum class TimerStatus { IDLE, RUNNING, PAUSED, FINISHED }

private val Presets = listOf(
    "1د" to 60,
    "3د" to 180,
    "5د" to 300,
    "10د" to 600
)

private const val MAX_SECONDS = 99 * 60 + 59

private fun formatTimerMs(ms: Long): String {
    val totalSec = ceil(max(0L, ms) / 1000.0).toInt()
    val h = totalSec / 3600
    val m = (totalSec % 3600) / 60
    val s = totalSec % 60
    return if (h > 0) "%d:%02d:%02d".format(h, m, s) else "%02d:%02d".format(m, s)
}

@Composable
fun CountdownTimerSection(
    initialDurationSec: Int,
    soundEnabled: Boolean,
    soundHaptics: SoundHaptics,
    onDurationChanged: (Int) -> Unit,
    modifier: Modifier = Modifier
) {
    var durationSec by remember { mutableIntStateOf(initialDurationSec) }
    var remainingMs by remember { mutableLongStateOf(initialDurationSec * 1000L) }
    var status by remember { mutableStateOf(TimerStatus.IDLE) }
    var endTimeMs by remember { mutableLongStateOf(0L) }

    // Drift-free timestamp countdown loop
    LaunchedEffect(status, endTimeMs) {
        if (status != TimerStatus.RUNNING) return@LaunchedEffect
        while (true) {
            val left = endTimeMs - System.currentTimeMillis()
            if (left <= 0L) {
                remainingMs = 0L
                status = TimerStatus.FINISHED
                break
            } else {
                remainingMs = left
            }
            delay(100L)
        }
    }

    // Repeating alarm sound and vibration while finished
    LaunchedEffect(status) {
        if (status != TimerStatus.FINISHED) return@LaunchedEffect
        while (true) {
            soundHaptics.playAlarm(soundEnabled)
            delay(2400L)
        }
    }

    val isFinished = status == TimerStatus.FINISHED
    val isFinalTen = status == TimerStatus.RUNNING && remainingMs <= 10_000L
    val totalMs = max(1L, durationSec * 1000L)
    val ratio = min(1f, max(0f, remainingMs.toFloat() / totalMs.toFloat()))

    val pulseTransition = rememberInfiniteTransition(label = "alert")
    val alertAlpha by pulseTransition.animateFloat(
        initialValue = 1f,
        targetValue = 0.48f,
        animationSpec = infiniteRepeatable(tween(450), RepeatMode.Reverse),
        label = "alertAlpha"
    )
    val activeAlpha = if (isFinished || isFinalTen) alertAlpha else 1f

    val statusLabel = when (status) {
        TimerStatus.IDLE -> "مؤقت تنازلي"
        TimerStatus.RUNNING -> "جاري العد"
        TimerStatus.PAUSED -> "متوقف"
        TimerStatus.FINISHED -> "انتهى الوقت"
    }

    Surface(
        modifier = modifier.fillMaxSize(),
        shape = RoundedCornerShape(22.dp),
        color = if (isFinished) Color(0xFFFEF2F2) else Color(0xFFF5F6F3),
        border = BorderStroke(1.dp, if (isFinished) Color(0xFFDC2626) else Color(0xFFCFD4CE))
    ) {
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Circular progress ring dial
            Box(
                modifier = Modifier
                    .fillMaxHeight(0.88f)
                    .aspectRatio(1f),
                contentAlignment = Alignment.Center
            ) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val r = size.minDimension / 2f
                    val center = Offset(size.width / 2f, size.height / 2f)
                    drawCircle(color = if (isFinished) Color(0xFFFCA5A5) else Color(0xFFD2D6D0), radius = r, center = center)
                    drawCircle(color = Color.White, radius = r * 0.90f, center = center)

                    val strokeW = r * 0.11f
                    val ringR = r * 0.78f
                    drawCircle(
                        color = if (isFinished) Color(0xFFFECACA) else Color(0xFFECEFEA),
                        radius = ringR,
                        center = center,
                        style = Stroke(width = strokeW)
                    )
                    drawArc(
                        color = if (isFinished || isFinalTen) Color(0xFFDC2626) else Color(0xFF1A1D21),
                        startAngle = -90f,
                        sweepAngle = 360f * ratio,
                        useCenter = false,
                        topLeft = Offset(center.x - ringR, center.y - ringR),
                        size = Size(ringR * 2f, ringR * 2f),
                        style = Stroke(width = strokeW, cap = StrokeCap.Round),
                        alpha = if (isFinished) activeAlpha else 1f
                    )

                    if (ratio > 0.01f && status != TimerStatus.IDLE) {
                        val angleRad = Math.toRadians((ratio * 360.0) - 90.0)
                        val dotX = center.x + ringR * cos(angleRad).toFloat()
                        val dotY = center.y + ringR * sin(angleRad).toFloat()
                        drawCircle(color = Color(0xFFDC2626), radius = strokeW * 0.65f, center = Offset(dotX, dotY))
                    }
                }

                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    val formatted = formatTimerMs(remainingMs)
                    Text(
                        text = formatted,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = if (formatted.length > 5) 18.sp else 24.sp,
                        color = if (isFinished || isFinalTen) Color(0xFFDC2626) else Color(0xFF16181B),
                        modifier = Modifier.alpha(activeAlpha)
                    )
                    Text(
                        text = statusLabel,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = if (isFinished) Color(0xFFB91C1C) else Color(0xFF555B62)
                    )
                }
            }

            // Right-side controls column (RTL Arabic)
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (isFinished) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.NotificationsActive,
                                contentDescription = null,
                                tint = Color(0xFFB91C1C),
                                modifier = Modifier.size(22.dp).alpha(activeAlpha)
                            )
                            Text(
                                text = "انتهى وقت المؤقت!",
                                fontSize = 17.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color(0xFFB91C1C)
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = {
                                    status = TimerStatus.IDLE
                                    remainingMs = durationSec * 1000L
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626)),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.weight(1f).height(44.dp)
                            ) {
                                Text("إيقاف التنبيه", fontSize = 14.sp, fontWeight = FontWeight.Bold)
                            }
                            OutlinedButton(
                                onClick = {
                                    remainingMs = durationSec * 1000L
                                    endTimeMs = System.currentTimeMillis() + durationSec * 1000L
                                    status = TimerStatus.RUNNING
                                },
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(1.dp, Color(0xFFF5C2C2)),
                                modifier = Modifier.height(44.dp)
                            ) {
                                Text("إعادة", fontSize = 14.sp, color = Color(0xFF16181B), fontWeight = FontWeight.SemiBold)
                            }
                        }
                    } else {
                        // Presets row
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(Color(0xFFE2E6E0))
                                .padding(3.dp),
                            horizontalArrangement = Arrangement.spacedBy(3.dp)
                        ) {
                            Presets.forEach { (label, seconds) ->
                                val active = durationSec == seconds && status == TimerStatus.IDLE
                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(34.dp)
                                        .clip(RoundedCornerShape(7.dp))
                                        .background(if (active) Color.White else Color.Transparent)
                                        .clickable {
                                            durationSec = seconds
                                            remainingMs = seconds * 1000L
                                            status = TimerStatus.IDLE
                                            onDurationChanged(seconds)
                                        },
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = label,
                                        fontFamily = FontFamily.Monospace,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        color = if (active) Color(0xFF16181B) else Color(0xFF4C5259)
                                    )
                                }
                            }
                        }

                        // Adjusters row
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            val adjustItems = listOf("−1د" to -60, "+1د" to 60, "+30ث" to 30)
                            adjustItems.forEach { (label, delta) ->
                                val enabled = status != TimerStatus.RUNNING && (delta > 0 || durationSec > 10)
                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(36.dp)
                                        .clip(RoundedCornerShape(9.dp))
                                        .background(if (enabled) Color.White else Color.White.copy(alpha = 0.45f))
                                        .border(1.dp, Color(0xFFD4D8D2), RoundedCornerShape(9.dp))
                                        .clickable(enabled = enabled) {
                                            val base = if (status == TimerStatus.PAUSED) {
                                                ceil(remainingMs / 1000.0).toInt()
                                            } else durationSec
                                            val next = min(MAX_SECONDS, max(10, base + delta))
                                            durationSec = next
                                            remainingMs = next * 1000L
                                            status = TimerStatus.IDLE
                                            onDurationChanged(next)
                                        },
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = label,
                                        fontFamily = FontFamily.Monospace,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        color = Color(0xFF2A2F35).copy(alpha = if (enabled) 1f else 0.4f)
                                    )
                                }
                            }
                        }

                        // Start / Pause & Reset
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(
                                onClick = {
                                    if (status == TimerStatus.RUNNING) {
                                        val left = max(0L, endTimeMs - System.currentTimeMillis())
                                        remainingMs = left
                                        status = if (left > 0L) TimerStatus.PAUSED else TimerStatus.FINISHED
                                    } else {
                                        val base = if (remainingMs > 0L) remainingMs else durationSec * 1000L
                                        endTimeMs = System.currentTimeMillis() + base
                                        remainingMs = base
                                        status = TimerStatus.RUNNING
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = if (status == TimerStatus.RUNNING) Color(0xFFDC2626) else Color(0xFF1A1D21)
                                ),
                                shape = RoundedCornerShape(12.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp),
                                modifier = Modifier.weight(1f).height(44.dp)
                            ) {
                                Icon(
                                    imageVector = if (status == TimerStatus.RUNNING) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                                    contentDescription = null,
                                    modifier = Modifier.size(18.dp)
                                )
                                Text(
                                    text = when (status) {
                                        TimerStatus.RUNNING -> " إيقاف مؤقت"
                                        TimerStatus.PAUSED -> " استئناف"
                                        else -> " ابدأ"
                                    },
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Bold
                                )
                            }

                            OutlinedButton(
                                onClick = {
                                    status = TimerStatus.IDLE
                                    remainingMs = durationSec * 1000L
                                },
                                enabled = status != TimerStatus.IDLE || remainingMs != durationSec * 1000L,
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(1.dp, Color(0xFFCFD4CE)),
                                contentPadding = PaddingValues(0.dp),
                                modifier = Modifier.size(44.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Refresh,
                                    contentDescription = "إعادة ضبط المؤقت",
                                    tint = Color(0xFF2A2F35),
                                    modifier = Modifier.size(20.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
