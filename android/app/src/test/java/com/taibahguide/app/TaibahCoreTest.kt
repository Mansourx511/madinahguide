package com.taibahguide.app

import com.taibahguide.app.data.GeoPointD
import com.taibahguide.app.data.PrayerTimesCalculator
import com.taibahguide.app.data.RouteMode
import com.taibahguide.app.data.RoutingEngine
import com.taibahguide.app.data.TransitRoute
import com.taibahguide.app.data.TransitStop
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Calendar
import java.util.TimeZone

class TaibahCoreTest {
    @Test
    fun prayerTimes_madinah_validFormatAndOrder() {
        val cal = Calendar.getInstance(TimeZone.getTimeZone("Asia/Riyadh"))
        cal.set(2026, Calendar.DECEMBER, 4, 10, 0, 0)
        val pt = PrayerTimesCalculator.computeForToday(cal)
        assertTrue(pt.fajr.matches(Regex("\\d{2}:\\d{2}")))
        assertTrue(pt.isha.matches(Regex("\\d{2}:\\d{2}")))
        assertTrue(pt.fajr < pt.sunrise && pt.sunrise < pt.dhuhr && pt.dhuhr < pt.asr && pt.asr < pt.maghrib && pt.maghrib < pt.isha)
    }

    @Test
    fun routingEngine_walkAndBus_computeCleanly() {
        val quba = GeoPointD(24.4398, 39.6173)
        val walk = RoutingEngine.computeRoute(RoutingEngine.HARAM_ORIGIN, quba, RouteMode.WALK, emptyList(), emptyList())
        assertTrue(walk.distanceKm in 2.5..6.0)
        assertTrue(walk.durationMinutes >= 25)

        val busRoute = TransitRoute(
            id = "bus-130", code = "130", mode = "bus", color = "#0f766e",
            nameAr = "مسار 130", nameEn = "Route 130",
            hoursAr = "", hoursEn = "", frequencyAr = "", frequencyEn = "",
            fareAr = "", fareEn = "", notesAr = "", notesEn = "",
            stops = listOf(
                TransitStop("s1", "المسجد النبوي", "Prophet's Mosque", 24.4672, 39.6111, true),
                TransitStop("s2", "مسجد قباء", "Masjid Quba", 24.4398, 39.6173, false),
            ),
        )
        val bus = RoutingEngine.computeRoute(RoutingEngine.HARAM_ORIGIN, quba, RouteMode.BUS, emptyList(), listOf(busRoute))
        assertEquals(RouteMode.BUS, bus.mode)
        assertTrue(bus.transitSummaryAr.contains("130"))
        assertTrue(bus.points.size >= 3)
    }
}
