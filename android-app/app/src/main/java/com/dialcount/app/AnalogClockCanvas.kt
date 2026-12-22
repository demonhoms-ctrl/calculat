package com.dialcount.app

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.nativeCanvas
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import kotlin.math.cos
import kotlin.math.sin

private val AccentRed = Color(0xFFDC2626)
private val HandDark = Color(0xFF16181B)

@Composable
fun AnalogClockCanvas(
    calendar: Calendar,
    tapSequence: Int,
    modifier: Modifier = Modifier
) {
    val pulseProgress = remember { Animatable(1f) }
    LaunchedEffect(tapSequence) {
        if (tapSequence > 0) {
            pulseProgress.snapTo(0f)
            pulseProgress.animateTo(1f, tween(durationMillis = 360, easing = FastOutSlowInEasing))
        }
    }

    val hours = calendar.get(Calendar.HOUR)
    val minutes = calendar.get(Calendar.MINUTE)
    val seconds = calendar.get(Calendar.SECOND)
    val amPm = if (calendar.get(Calendar.AM_PM) == Calendar.PM) "PM" else "AM"
    val dayLabel = remember(calendar.get(Calendar.DAY_OF_YEAR)) {
        SimpleDateFormat("EEE", Locale.US).format(calendar.time).uppercase(Locale.US)
    }
    val dateNum = calendar.get(Calendar.DAY_OF_MONTH)

    val secondAngle = seconds * 6f
    val minuteAngle = minutes * 6f + seconds * 0.1f
    val hourAngle = hours * 30f + minutes * 0.5f + seconds * (0.5f / 60f)

    Canvas(
        modifier = modifier
            .fillMaxHeight()
            .aspectRatio(1f)
    ) {
        val diameter = size.minDimension
        val r = diameter / 2f
        val cx = size.width / 2f
        val cy = size.height / 2f
        val unit = r / 180f

        // Dark anodized charcoal outer bezel
        drawCircle(
            brush = Brush.verticalGradient(
                colors = listOf(Color(0xFF3E444D), Color(0xFF1E2228), Color(0xFF111317)),
                startY = cy - r,
                endY = cy + r
            ),
            radius = r,
            center = Offset(cx, cy)
        )

        // Crisp porcelain white inner dial face
        val faceRadius = 171f * unit
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(Color(0xFFFFFFFF), Color(0xFFFAFBFA), Color(0xFFF0F2EF)),
                center = Offset(cx, cy - 30f * unit),
                radius = faceRadius * 1.15f
            ),
            radius = faceRadius,
            center = Offset(cx, cy)
        )

        // Subtle railway ring
        drawCircle(
            color = Color(0xFFE2E5E0),
            radius = 166f * unit,
            center = Offset(cx, cy),
            style = Stroke(width = 1f * unit)
        )
        drawCircle(
            color = Color(0xFFECEFEA),
            radius = 150f * unit,
            center = Offset(cx, cy),
            style = Stroke(width = 1f * unit)
        )

        // 60 minute / second ticks and bold oversized 1–12 numerals
        for (i in 0 until 60) {
            val angleRad = Math.toRadians((i * 6f - 90f).toDouble())
            val isHour = i % 5 == 0
            val isTwelve = i == 0
            val outerR = 163f * unit
            val innerR = (if (isHour) 150f else 156f) * unit

            val sx = cx + innerR * cos(angleRad).toFloat()
            val sy = cy + innerR * sin(angleRad).toFloat()
            val ex = cx + outerR * cos(angleRad).toFloat()
            val ey = cy + outerR * sin(angleRad).toFloat()

            drawLine(
                color = when {
                    isTwelve -> AccentRed
                    isHour -> Color(0xFF121417)
                    else -> Color(0xFF9CA3AB)
                },
                start = Offset(sx, sy),
                end = Offset(ex, ey),
                strokeWidth = (if (isHour) 3.5f else 1.3f) * unit,
                cap = StrokeCap.Round
            )

            if (isHour) {
                val hourNum = if (i == 0) 12 else i / 5
                val isCardinal = i % 15 == 0
                val labelR = 119f * unit
                val lx = cx + labelR * cos(angleRad).toFloat()
                val ly = cy + labelR * sin(angleRad).toFloat()

                val paint = Paint().apply {
                    isAntiAlias = true
                    color = android.graphics.Color.rgb(11, 13, 16)
                    textAlign = Paint.Align.CENTER
                    textSize = (if (isCardinal) 38f else 33f) * unit
                    typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                }
                val textY = ly - (paint.descent() + paint.ascent()) / 2f
                drawContext.canvas.nativeCanvas.drawText(hourNum.toString(), lx, textY, paint)
            }
        }

        // Recessed date + AM/PM window in lower half
        val boxW = 102f * unit
        val boxH = 25f * unit
        val boxTop = cy + 42f * unit
        drawRoundRect(
            color = Color(0xFFF3F5F2),
            topLeft = Offset(cx - boxW / 2f, boxTop),
            size = Size(boxW, boxH),
            cornerRadius = CornerRadius(5f * unit, 5f * unit)
        )
        drawRoundRect(
            color = Color(0xFFD4D8D2),
            topLeft = Offset(cx - boxW / 2f, boxTop),
            size = Size(boxW, boxH),
            cornerRadius = CornerRadius(5f * unit, 5f * unit),
            style = Stroke(width = 1.1f * unit)
        )
        val datePaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.rgb(32, 36, 42)
            textAlign = Paint.Align.CENTER
            textSize = 12f * unit
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
        }
        val dateText = "$dayLabel $dateNum · $amPm"
        val dateY = boxTop + boxH / 2f - (datePaint.descent() + datePaint.ascent()) / 2f
        drawContext.canvas.nativeCanvas.drawText(dateText, cx, dateY, datePaint)

        // Hour hand
        rotate(degrees = hourAngle, pivot = Offset(cx, cy)) {
            val path = Path().apply {
                moveTo(cx - 4.4f * unit, cy + 18f * unit)
                lineTo(cx - 3.3f * unit, cy - 76f * unit)
                lineTo(cx, cy - 82f * unit)
                lineTo(cx + 3.3f * unit, cy - 76f * unit)
                lineTo(cx + 4.4f * unit, cy + 18f * unit)
                close()
            }
            drawPath(path, color = Color(0xFF1B1E23))
            drawLine(
                color = Color(0xFFF7F8F6),
                start = Offset(cx, cy - 16f * unit),
                end = Offset(cx, cy - 70f * unit),
                strokeWidth = 1.6f * unit,
                cap = StrokeCap.Round
            )
        }

        // Minute hand
        rotate(degrees = minuteAngle, pivot = Offset(cx, cy)) {
            val path = Path().apply {
                moveTo(cx - 3.6f * unit, cy + 22f * unit)
                lineTo(cx - 2.4f * unit, cy - 120f * unit)
                lineTo(cx, cy - 128f * unit)
                lineTo(cx + 2.4f * unit, cy - 120f * unit)
                lineTo(cx + 3.6f * unit, cy + 22f * unit)
                close()
            }
            drawPath(path, color = HandDark)
            drawLine(
                color = Color(0xFFF7F8F6),
                start = Offset(cx, cy - 20f * unit),
                end = Offset(cx, cy - 114f * unit),
                strokeWidth = 1.3f * unit,
                cap = StrokeCap.Round
            )
        }

        // Solid red second hand matching minute hand length (CY + 22 to CY - 128)
        rotate(degrees = secondAngle, pivot = Offset(cx, cy)) {
            val path = Path().apply {
                moveTo(cx - 2.0f * unit, cy + 22f * unit)
                lineTo(cx - 1.0f * unit, cy - 128f * unit)
                lineTo(cx + 1.0f * unit, cy - 128f * unit)
                lineTo(cx + 2.0f * unit, cy + 22f * unit)
                close()
            }
            drawPath(path, color = AccentRed)
            drawCircle(color = AccentRed, radius = 4.5f * unit, center = Offset(cx, cy + 16f * unit))
            drawCircle(color = Color.White.copy(alpha = 0.85f), radius = 1.7f * unit, center = Offset(cx, cy + 16f * unit))
        }

        // Subtle pulse ring on tap
        if (tapSequence > 0 && pulseProgress.value < 1f) {
            val t = pulseProgress.value
            drawCircle(
                color = AccentRed.copy(alpha = (1f - t) * 0.65f),
                radius = (12f + t * 14f) * unit,
                center = Offset(cx, cy),
                style = Stroke(width = 2.2f * unit)
            )
        }

        // Machined pivot cap
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(Color(0xFF464B52), Color(0xFF1D2024), Color(0xFF0E1012)),
                center = Offset(cx - 2f * unit, cy - 2f * unit),
                radius = 12f * unit
            ),
            radius = 10.5f * unit,
            center = Offset(cx, cy)
        )
        drawCircle(color = AccentRed, radius = 3.2f * unit, center = Offset(cx, cy))
    }
}
