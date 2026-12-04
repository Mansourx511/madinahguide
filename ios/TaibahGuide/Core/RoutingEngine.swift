import Foundation
import CoreLocation

enum RoutingEngine {
    static let haramOrigin = CLLocationCoordinate2D(latitude: 24.4672, longitude: 39.6111)

    static func haversineKm(_ a: CLLocationCoordinate2D, _ b: CLLocationCoordinate2D) -> Double {
        let r = 6371.0
        let dLat = (b.latitude - a.latitude) * .pi / 180.0
        let dLng = (b.longitude - a.longitude) * .pi / 180.0
        let sa = sin(dLat / 2.0); let sb = sin(dLng / 2.0)
        let h = sa * sa + cos(a.latitude * .pi / 180.0) * cos(b.latitude * .pi / 180.0) * sb * sb
        return 2.0 * r * atan2(sqrt(h), sqrt(max(0.0, 1.0 - h)))
    }

    static func computeRoute(
        from: CLLocationCoordinate2D,
        to: CLLocationCoordinate2D,
        mode: RouteMode,
        cachedRoutes: [(String, Double, Int, [CLLocationCoordinate2D])],
        transitRoutes: [TransitRoute]
    ) -> ComputedRoute {
        let prefix = mode == .walk ? "walking:" : "driving:"
        for (key, km, mins, pts) in cachedRoutes where key.hasPrefix(prefix) && pts.count >= 2 {
            if haversineKm(from, pts.first!) < 0.35 && haversineKm(to, pts.last!) < 0.35 {
                let busInfo = mode == .bus ? busPlan(from: from, to: to, routes: transitRoutes) : ("", "", pts, km, mins)
                return ComputedRoute(mode: mode, distanceKm: (km * 10).rounded() / 10, durationMinutes: mins, points: pts, transitSummaryAr: busInfo.0, transitSummaryEn: busInfo.1)
            }
        }
        if mode == .bus {
            let b = busPlan(from: from, to: to, routes: transitRoutes)
            return ComputedRoute(mode: .bus, distanceKm: b.3, durationMinutes: b.4, points: b.2, transitSummaryAr: b.0, transitSummaryEn: b.1)
        }
        let straight = haversineKm(from, to)
        let streetKm = ((straight * (mode == .walk ? 1.24 : 1.32)) * 10).rounded() / 10
        let speed = mode == .walk ? 4.4 : 32.0
        let mins = max(1, Int((streetKm / speed * 60.0).rounded()))
        return ComputedRoute(mode: mode, distanceKm: streetKm, durationMinutes: mins, points: [from, to], transitSummaryAr: "", transitSummaryEn: "")
    }

    private static func busPlan(from: CLLocationCoordinate2D, to: CLLocationCoordinate2D, routes: [TransitRoute]) -> (String, String, [CLLocationCoordinate2D], Double, Int) {
        var best: (TransitRoute, TransitStop, TransitStop, Double)?
        for r in routes where r.stops.count >= 2 {
            guard let o = r.stops.min(by: { haversineKm(from, CLLocationCoordinate2D(latitude: $0.lat, longitude: $0.lng)) < haversineKm(from, CLLocationCoordinate2D(latitude: $1.lat, longitude: $1.lng)) }),
                  let d = r.stops.min(by: { haversineKm(to, CLLocationCoordinate2D(latitude: $0.lat, longitude: $0.lng)) < haversineKm(to, CLLocationCoordinate2D(latitude: $1.lat, longitude: $1.lng)) }) else { continue }
            let score = haversineKm(from, CLLocationCoordinate2D(latitude: o.lat, longitude: o.lng)) + haversineKm(to, CLLocationCoordinate2D(latitude: d.lat, longitude: d.lng))
            if best == nil || score < best!.3 { best = (r, o, d, score) }
        }
        let totalKm = ((haversineKm(from, to) * 1.3) * 10).rounded() / 10
        let mins = max(6, Int((totalKm / 24.0 * 60.0).rounded()) + 5)
        if let (r, o, d, _) = best, let i1 = r.stops.firstIndex(of: o), let i2 = r.stops.firstIndex(of: d) {
            let slice = i1 <= i2 ? Array(r.stops[i1...i2]) : Array(r.stops[i2...i1].reversed())
            let pts = [from] + slice.map { CLLocationCoordinate2D(latitude: $0.lat, longitude: $0.lng) } + [to]
            return ("حافلة \(r.code) (\(o.nameAr) ← \(d.nameAr) · \(max(1, abs(i2 - i1))) محطات)", "Bus \(r.code) (\(o.nameEn) → \(d.nameEn) · \(max(1, abs(i2 - i1))) stops)", pts, totalKm, mins)
        }
        return ("حافلات المدينة", "Madinah Bus", [from, to], totalKm, mins)
    }
}
