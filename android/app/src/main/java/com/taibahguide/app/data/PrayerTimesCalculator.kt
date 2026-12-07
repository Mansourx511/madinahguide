package com.taibahguide.app.data

import java.util.Calendar
import java.util.Locale
import java.util.TimeZone
import kotlin.math.PI
import kotlin.math.acos
import kotlin.math.asin
import kotlin.math.atan
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.sin
import kotlin.math.tan

object PrayerTimesCalculator {
    private const val MADINAH_LAT = 24.4672
    private const val MADINAH_LNG = 39.6111
    private const val TZ_HOURS = 3.0

    fun computeForToday(cal: Calendar = Calendar.getInstance(TimeZone.getTimeZone("Asia/Riyadh"))): PrayerTimes {
        val year = cal.get(Calendar.YEAR)
        val month = cal.get(Calendar.MONTH) + 1
        val day = cal.get(Calendar.DAY_OF_MONTH)
        val nowMinutes = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)

        val jd = julianDate(year, month, day) - MADINAH_LNG / 360.0
        val fajrH = sunAngleTime(jd, 18.5, true)
        val sunriseH = sunAngleTime(jd, 0.833, true)
        val dhuhrH = midDay(jd) + 2.0 / 60.0
        val asrH = asrTime(jd, 1.0)
        val maghribH = sunAngleTime(jd, 0.833, false)
        val ishaH = maghribH + 1.5

        fun toMin(h: Double): Int {
            var m = Math.round((h + TZ_HOURS - floor((h + TZ_HOURS) / 24.0) * 24.0) * 60.0).toInt()
            if (m < 0) m += 1440
            return m % 1440
        }

        val mins = listOf(
            "prayer_fajr" to toMin(fajrH),
            "prayer_sunrise" to toMin(sunriseH),
            "prayer_dhuhr" to toMin(dhuhrH),
            "prayer_asr" to toMin(asrH),
            "prayer_maghrib" to toMin(maghribH),
            "prayer_isha" to toMin(ishaH),
        )

        val next = mins.firstOrNull { it.second > nowMinutes } ?: mins.first()
        val diff = if (next.second > nowMinutes) next.second - nowMinutes else (1440 - nowMinutes + next.second)

        return PrayerTimes(
            fajr = fmt(mins[0].second),
            sunrise = fmt(mins[1].second),
            dhuhr = fmt(mins[2].second),
            asr = fmt(mins[3].second),
            maghrib = fmt(mins[4].second),
            isha = fmt(mins[5].second),
            nextNameKey = next.first,
            nextTime = fmt(next.second),
            minutesUntilNext = diff,
        )
    }

    private fun fmt(totalMin: Int): String {
        val h = (totalMin / 60) % 24
        val m = totalMin % 60
        return String.format(Locale.US, "%02d:%02d", h, m)
    }

    private fun julianDate(year: Int, month: Int, day: Int): Double {
        var y = year
        var m = month
        if (m <= 2) {
            y -= 1
            m += 12
        }
        val a = floor(y / 100.0)
        val b = 2.0 - a + floor(a / 4.0)
        return floor(365.25 * (y + 4716)) + floor(30.6001 * (m + 1)) + day + b - 1524.5
    }

    private fun sunPosition(jd: Double): Pair<Double, Double> {
        val d = jd - 2451545.0
        val g = degToRad((357.529 + 0.98560028 * d) % 360.0)
        val q = (280.459 + 0.98564736 * d) % 360.0
        val l = degToRad((q + 1.915 * sin(g) + 0.020 * sin(2 * g)) % 360.0)
        val e = degToRad(23.439 - 0.00000036 * d)
        val ra = radToDeg(atan2(cos(e) * sin(l), cos(l))) / 15.0
        val decl = asin(sin(e) * sin(l))
        val eqTime = q / 15.0 - fixHour(ra)
        return decl to eqTime
    }

    private fun midDay(jd: Double): Double {
        val (_, eqTime) = sunPosition(jd + 0.5)
        return fixHour(12.0 - eqTime) - MADINAH_LNG / 15.0
    }

    private fun sunAngleTime(jd: Double, angleDeg: Double, ccw: Boolean): Double {
        val mid = midDay(jd)
        val (decl, _) = sunPosition(jd + 0.5)
        val latRad = degToRad(MADINAH_LAT)
        val num = -sin(degToRad(angleDeg)) - sin(decl) * sin(latRad)
        val den = cos(decl) * cos(latRad)
        val ratio = (num / den).coerceIn(-1.0, 1.0)
        val t = radToDeg(acos(ratio)) / 15.0
        return mid + if (ccw) -t else t
    }

    private fun asrTime(jd: Double, factor: Double): Double {
        val mid = midDay(jd)
        val (decl, _) = sunPosition(jd + 0.5)
        val angle = -radToDeg(atan(1.0 / (factor + tan(kotlin.math.abs(degToRad(MADINAH_LAT) - decl)))))
        val latRad = degToRad(MADINAH_LAT)
        val num = -sin(degToRad(angle)) - sin(decl) * sin(latRad)
        val den = cos(decl) * cos(latRad)
        val ratio = (num / den).coerceIn(-1.0, 1.0)
        val t = radToDeg(acos(ratio)) / 15.0
        return mid + t
    }

    private fun fixHour(a: Double): Double {
        var v = a - 24.0 * floor(a / 24.0)
        if (v < 0) v += 24.0
        return v
    }

    private fun degToRad(d: Double) = d * PI / 180.0
    private fun radToDeg(r: Double) = r * 180.0 / PI
}
