package com.dialcount.app

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.VolumeOff
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun TapPadSection(
    count: Int,
    soundEnabled: Boolean,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit,
    onResetConfirmed: () -> Unit,
    onToggleSound: () -> Unit,
    modifier: Modifier = Modifier
) {
    val scope = rememberCoroutineScope()
    var confirmReset by remember { mutableStateOf(false) }
    var rippleCenter by remember { mutableStateOf(Offset.Zero) }
    var isPressed by remember { mutableStateOf(false) }
    val rippleProgress = remember { Animatable(1f) }

    LaunchedEffect(confirmReset) {
        if (confirmReset) {
            delay(3000L)
            confirmReset = false
        }
    }

    Column(
        modifier = modifier.fillMaxSize(),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        // Compact utility strip inside the bottom third
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(40.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = "النقرات",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = Color(0xFF4A5057)
                    )
                    Text(
                        text = count.toString(),
                        fontFamily = FontFamily.Monospace,
                        fontSize = 19.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF16181B)
                    )
                }

                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(2.dp)
                    ) {
                        IconButton(onClick = onToggleSound) {
                            Icon(
                                imageVector = if (soundEnabled) Icons.AutoMirrored.Rounded.VolumeUp else Icons.AutoMirrored.Rounded.VolumeOff,
                                contentDescription = if (soundEnabled) "كتم الصوت" else "تشغيل الصوت",
                                tint = Color(0xFF3D434A)
                            )
                        }

                        TextButton(
                            onClick = {
                                confirmReset = false
                                onDecrement()
                            },
                            enabled = count > 0
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Remove,
                                contentDescription = null,
                                modifier = Modifier.size(18.dp),
                                tint = if (count > 0) Color(0xFF1F242A) else Color(0xFF9EA5AD)
                            )
                            Text(
                                text = "1",
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                                color = if (count > 0) Color(0xFF1F242A) else Color(0xFF9EA5AD)
                            )
                        }

                        TextButton(
                            onClick = {
                                if (!confirmReset) {
                                    confirmReset = true
                                } else {
                                    confirmReset = false
                                    onResetConfirmed()
                                }
                            },
                            enabled = count > 0,
                            colors = ButtonDefaults.textButtonColors(
                                containerColor = if (confirmReset) Color(0xFFDC2626) else Color.Transparent,
                                contentColor = if (confirmReset) Color.White else Color(0xFF1F242A)
                            ),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Refresh,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp)
                            )
                            Text(
                                text = if (confirmReset) " تأكيد" else " تصفير",
                                fontSize = 14.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }
            }
        }

        // Tactile tap pad with coordinate-origin ripple feedback
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .clip(RoundedCornerShape(22.dp))
                .pointerInput(Unit) {
                    detectTapGestures(
                        onPress = { offset ->
                            rippleCenter = offset
                            isPressed = true
                            confirmReset = false
                            onIncrement()
                            scope.launch {
                                rippleProgress.snapTo(0f)
                                rippleProgress.animateTo(
                                    1f,
                                    tween(durationMillis = 480, easing = FastOutSlowInEasing)
                                )
                            }
                            tryAwaitRelease()
                            isPressed = false
                        }
                    )
                },
            shape = RoundedCornerShape(22.dp),
            color = if (isPressed) Color(0xFFECEEE9) else Color(0xFFF5F6F3),
            border = BorderStroke(1.dp, Color(0xFFCFD4CE))
        ) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                // Ripple canvas
                Canvas(modifier = Modifier.fillMaxSize()) {
                    if (rippleProgress.value < 1f) {
                        val t = rippleProgress.value
                        val maxR = size.maxDimension * 0.65f
                        drawCircle(
                            color = Color(0xFFDC2626).copy(alpha = (1f - t) * 0.25f),
                            radius = maxR * (0.12f + t * 0.88f),
                            center = rippleCenter
                        )
                    }
                }

                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(18.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(66.dp)
                                .clip(CircleShape)
                                .background(if (isPressed) Color(0x22DC2626) else Color.White)
                                .border(
                                    width = 1.5.dp,
                                    color = if (isPressed) Color(0xFFDC2626) else Color(0xFFC9CEC7),
                                    shape = CircleShape
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "+1",
                                fontFamily = FontFamily.Monospace,
                                fontSize = 24.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isPressed) Color(0xFFDC2626) else Color(0xFF1A1D21)
                            )
                        }

                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text(
                                text = "اضغط هنا للعد",
                                fontSize = 22.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color(0xFF1A1D21)
                            )
                            Text(
                                text = "مساحة اللمس فعّالة",
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Medium,
                                color = Color(0xFF585E65)
                            )
                        }
                    }
                }
            }
        }
    }
}
