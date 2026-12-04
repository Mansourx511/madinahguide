package com.taibahguide.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.taibahguide.app.AppThemePref
import com.taibahguide.app.R

val EmeraldDeep = Color(0xFF09271D)
val EmeraldPrimary = Color(0xFF0F3D2E)
val EmeraldSoft = Color(0xFFE7F2ED)
val GoldPrimary = Color(0xFFC8A24A)
val GoldSoft = Color(0xFFFDF6E4)
val CreamBg = Color(0xFFF7F4EC)
val CardSurface = Color(0xFFFFFFFF)
val InkDark = Color(0xFF14211C)
val MutedText = Color(0xFF5A6B64)
val EmergencyRed = Color(0xFFDC2626)

val DarkBg = Color(0xFF071611)
val DarkSurface = Color(0xFF0E251D)
val DarkSurfaceElevated = Color(0xFF143127)

val TajawalFont = FontFamily(
    Font(R.font.tajawal_regular, FontWeight.Normal),
    Font(R.font.tajawal_medium, FontWeight.Medium),
    Font(R.font.tajawal_bold, FontWeight.Bold),
    Font(R.font.tajawal_extrabold, FontWeight.ExtraBold),
)

private val LightColors = lightColorScheme(
    primary = EmeraldPrimary,
    onPrimary = Color.White,
    primaryContainer = EmeraldSoft,
    onPrimaryContainer = EmeraldDeep,
    secondary = GoldPrimary,
    onSecondary = EmeraldDeep,
    secondaryContainer = GoldSoft,
    onSecondaryContainer = InkDark,
    background = CreamBg,
    onBackground = InkDark,
    surface = CardSurface,
    onSurface = InkDark,
    surfaceVariant = Color(0xFFEDE8DC),
    onSurfaceVariant = MutedText,
    error = EmergencyRed,
)

private val DarkColors = darkColorScheme(
    primary = GoldPrimary,
    onPrimary = EmeraldDeep,
    primaryContainer = DarkSurfaceElevated,
    onPrimaryContainer = Color(0xFFE5EFEA),
    secondary = Color(0xFF34D399),
    onSecondary = EmeraldDeep,
    background = DarkBg,
    onBackground = Color(0xFFF1F5F3),
    surface = DarkSurface,
    onSurface = Color(0xFFF1F5F3),
    surfaceVariant = DarkSurfaceElevated,
    onSurfaceVariant = Color(0xFFB4C5BD),
    error = Color(0xFFF87171),
)

private val TaibahTypography = Typography(
    headlineMedium = TextStyle(fontFamily = TajawalFont, fontWeight = FontWeight.ExtraBold, fontSize = 24.sp, lineHeight = 32.sp),
    titleLarge = TextStyle(fontFamily = TajawalFont, fontWeight = FontWeight.Bold, fontSize = 19.sp, lineHeight = 26.sp),
    titleMedium = TextStyle(fontFamily = TajawalFont, fontWeight = FontWeight.Bold, fontSize = 16.sp, lineHeight = 22.sp),
    bodyLarge = TextStyle(fontFamily = TajawalFont, fontWeight = FontWeight.Normal, fontSize = 15.sp, lineHeight = 22.sp),
    bodyMedium = TextStyle(fontFamily = TajawalFont, fontWeight = FontWeight.Normal, fontSize = 13.5.sp, lineHeight = 20.sp),
    labelLarge = TextStyle(fontFamily = TajawalFont, fontWeight = FontWeight.Bold, fontSize = 13.sp),
    labelSmall = TextStyle(fontFamily = TajawalFont, fontWeight = FontWeight.Medium, fontSize = 11.5.sp),
)

@Composable
fun TaibahTheme(themePref: AppThemePref = AppThemePref.SYSTEM, content: @Composable () -> Unit) {
    val isDark = when (themePref) {
        AppThemePref.SYSTEM -> isSystemInDarkTheme()
        AppThemePref.DARK -> true
        AppThemePref.LIGHT -> false
    }
    MaterialTheme(
        colorScheme = if (isDark) DarkColors else LightColors,
        typography = TaibahTypography,
        content = content,
    )
}
