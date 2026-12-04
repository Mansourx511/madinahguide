package com.taibahguide.app.data

import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

object RoutingEngine {
    val HARAM_ORIGIN = GeoPointD(24.4672, 39.6111)

    fun haversineKm(a: GeoPointD, b: GeoPointD): Double {
        val r = 6371.0
        val dLat = (b.lat - a.lat) * PI / 180.0
        val dLng = (b.lng - a.lng) * PI / 180.0
        val sinLat = sin(dLat / 2.0)
        val sinLng = sin(dLng / 2.0)
        val h = sinLat.pow(2) + cos(a.lat * PI / 180.0) * cos(b.lat * PI / 180.0) * sinLng.pow(2)
        return 2.0 * r * atan2(sqrt(h), sqrt(max(0.0, 1.0 - h)))
    }

    fun computeRoute(
        from: GeoPointD,
        to: GeoPointD,
        mode: RouteMode,
        cachedRoutes: List<Pair<String, Triple<Double, Int, List<GeoPointD>>>>,
        transitRoutes: List<TransitRoute>,
    ): ComputedRoute {
        val modePrefix = when (mode) {
            RouteMode.WALK -> "walking"
            RouteMode.DRIVE, RouteMode.BUS -> "driving"
        }

        for ((key, triple) in cachedRoutes) {
            if (!key.startsWith("$modePrefix:")) continue
            val pts = triple.third
            if (pts.size < 2) continue
            if (haversineKm(from, pts.first()) < 0.35 && haversineKm(to, pts.last()) < 0.35) {
                return ComputedRoute(
                    mode = mode,
                    distanceKm = (triple.first * 10.0).roundToInt() / 10.0,
                    durationMinutes = triple.second,
                    points = pts,
                    transitSummaryAr = if (mode == RouteMode.BUS) buildBusSummaryFull(from, to, transitRoutes).first else "",
                    transitSummaryEn = if (mode == RouteMode.BUS) buildBusSummaryFull(from, to, transitRoutes).second else "",
                    isFromCache = true,
                )
            }
        }

        if (mode == RouteMode.BUS) {
            val (sumAr, sumEn, busPts, totalKm, totalMin) = buildBusSummaryFull(from, to, transitRoutes)
            return ComputedRoute(
                mode = RouteMode.BUS,
                distanceKm = totalKm,
                durationMinutes = totalMin,
                points = busPts,
                transitSummaryAr = sumAr,
                transitSummaryEn = sumEn,
                isFromCache = true,
            )
        }

        val straightKm = haversineKm(from, to)
        val streetKm = straightKm * if (mode == RouteMode.WALK) 1.24 else 1.32
        val speedKmh = if (mode == RouteMode.WALK) 4.4 else 32.0
        val minutes = max(1, (streetKm / speedKmh * 60.0).roundToInt())
        return ComputedRoute(
            mode = mode,
            distanceKm = (streetKm * 10.0).roundToInt() / 10.0,
            durationMinutes = minutes,
            points = listOf(from, to),
            isFromCache = true,
        )
    }

    private data class BusResult(
        val first: String,
        val second: String,
        val pts: List<GeoPointD>,
        val km: Double,
        val mins: Int,
    )

    private fun buildBusSummaryFull(from: GeoPointD, to: GeoPointD, routes: List<TransitRoute>): BusResult {
        var bestRoute: TransitRoute? = null
        var bestOriginStop: TransitStop? = null
        var bestDestStop: TransitStop? = null
        var bestScore = Double.MAX_VALUE

        for (r in routes) {
            if (r.stops.size < 2) continue
            val sOrig = r.stops.minByOrNull { haversineKm(from, GeoPointD(it.lat, it.lng)) } ?: continue
            val sDest = r.stops.minByOrNull { haversineKm(to, GeoPointD(it.lat, it.lng)) } ?: continue
            val score = haversineKm(from, GeoPointD(sOrig.lat, sOrig.lng)) + haversineKm(to, GeoPointD(sDest.lat, sDest.lng))
            if (score < bestScore) {
                bestScore = score
                bestRoute = r
                bestOriginStop = sOrig
                bestDestStop = sDest
            }
        }

        val totalKm = ((haversineKm(from, to) * 1.3) * 10.0).roundToInt() / 10.0
        val mins = max(6, (totalKm / 24.0 * 60.0).roundToInt() + 5)

        return if (bestRoute != null && bestOriginStop != null && bestDestStop != null) {
            val idxA = bestRoute.stops.indexOf(bestOriginStop)
            val idxB = bestRoute.stops.indexOf(bestDestStop)
            val segment = if (idxA <= idxB) bestRoute.stops.subList(idxA, idxB + 1) else bestRoute.stops.subList(idxB, idxA + 1).reversed()
            val pts = buildList {
                add(from)
                segment.forEach { add(GeoPointD(it.lat, it.lng)) }
                add(to)
            }
            val stopCount = max(1, kotlin.math.abs(idxB - idxA))
            BusResult(
                first = "حافلة ${bestRoute.code} (${bestOriginStop.nameAr} ← ${bestDestStop.nameAr} · $stopCount محطات)",
                second = "Bus ${bestRoute.code} (${bestOriginStop.nameEn} → ${bestDestStop.nameEn} · $stopCount stops)",
                pts = pts,
                km = totalKm,
                mins = mins,
            )
        } else {
            BusResult("حافلات المدينة", "Madinah Bus", listOf(from, to), totalKm, mins)
        }
    }
}
