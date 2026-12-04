import Foundation

enum PrayerTimesCalculator {
    private static let lat = 24.4672
    private static let lng = 39.6111
    private static let tz = 3.0

    static func computeForToday(date: Date = Date()) -> PrayerTimes {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(identifier: "Asia/Riyadh") ?? .current
        let comps = cal.dateComponents([.year, .month, .day, .hour, .minute], from: date)
        let y = comps.year ?? 2026
        let m = comps.month ?? 1
        let d = comps.day ?? 1
        let nowMin = (comps.hour ?? 0) * 60 + (comps.minute ?? 0)

        let jd = julianDate(year: y, month: m, day: d) - lng / 360.0
        let fajrH = sunAngle(jd: jd, angle: 18.5, ccw: true)
        let sunriseH = sunAngle(jd: jd, angle: 0.833, ccw: true)
        let dhuhrH = midDay(jd) + 2.0 / 60.0
        let asrH = asrTime(jd, factor: 1.0)
        let maghribH = sunAngle(jd: jd, angle: 0.833, ccw: false)
        let ishaH = maghribH + 1.5

        func toMin(_ h: Double) -> Int {
            var val = Int(((h + tz) - floor((h + tz) / 24.0) * 24.0) * 60.0)
            val = Swift.min(Swift.max(val, 0), 1439)
            return val % 1440
        }

        let pairs: [(String, Int)] = [
            ("prayer_fajr", toMin(fajrH)),
            ("prayer_sunrise", toMin(sunriseH)),
            ("prayer_dhuhr", toMin(dhuhrH)),
            ("prayer_asr", toMin(asrH)),
            ("prayer_maghrib", toMin(maghribH)),
            ("prayer_isha", toMin(ishaH)),
        ]
        let next = pairs.first(where: { $0.1 > nowMin }) ?? pairs[0]
        return PrayerTimes(
            fajr: fmt(pairs[0].1), sunrise: fmt(pairs[1].1), dhuhr: fmt(pairs[2].1),
            asr: fmt(pairs[3].1), maghrib: fmt(pairs[4].1), isha: fmt(pairs[5].1),
            nextNameKey: next.0, nextTime: fmt(next.1)
        )
    }

    private static func fmt(_ minTotal: Int) -> String {
        String(format: "%02d:%02d", (minTotal / 60) % 24, minTotal % 60)
    }

    private static func julianDate(year: Int, month: Int, day: Int) -> Double {
        var y = year; var m = month
        if m <= 2 { y -= 1; m += 12 }
        let a = floor(Double(y) / 100.0)
        let b = 2.0 - a + floor(a / 4.0)
        return floor(365.25 * Double(y + 4716)) + floor(30.6001 * Double(m + 1)) + Double(day) + b - 1524.5
    }

    private static func sunPosition(_ jd: Double) -> (Double, Double) {
        let d = jd - 2451545.0
        let g = degToRad((357.529 + 0.98560028 * d).truncatingRemainder(dividingBy: 360.0))
        let q = (280.459 + 0.98564736 * d).truncatingRemainder(dividingBy: 360.0)
        let l = degToRad((q + 1.915 * sin(g) + 0.020 * sin(2 * g)).truncatingRemainder(dividingBy: 360.0))
        let e = degToRad(23.439 - 0.00000036 * d)
        let ra = radToDeg(atan2(cos(e) * sin(l), cos(l))) / 15.0
        let decl = asin(sin(e) * sin(l))
        let eqTime = q / 15.0 - fixHour(ra)
        return (decl, eqTime)
    }

    private static func midDay(_ jd: Double) -> Double {
        let (_, eq) = sunPosition(jd + 0.5)
        return fixHour(12.0 - eq) - lng / 15.0
    }

    private static func sunAngle(jd: Double, angle: Double, ccw: Bool) -> Double {
        let mid = midDay(jd)
        let (decl, _) = sunPosition(jd + 0.5)
        let latRad = degToRad(lat)
        let num = -sin(degToRad(angle)) - sin(decl) * sin(latRad)
        let den = cos(decl) * cos(latRad)
        let ratio = max(-1.0, min(1.0, num / den))
        let t = radToDeg(acos(ratio)) / 15.0
        return mid + (ccw ? -t : t)
    }

    private static func asrTime(_ jd: Double, factor: Double) -> Double {
        let mid = midDay(jd)
        let (decl, _) = sunPosition(jd + 0.5)
        let angle = -radToDeg(atan(1.0 / (factor + tan(abs(degToRad(lat) - decl)))))
        let latRad = degToRad(lat)
        let num = -sin(degToRad(angle)) - sin(decl) * sin(latRad)
        let den = cos(decl) * cos(latRad)
        let ratio = max(-1.0, min(1.0, num / den))
        let t = radToDeg(acos(ratio)) / 15.0
        return mid + t
    }

    private static func fixHour(_ a: Double) -> Double {
        var v = a - 24.0 * floor(a / 24.0)
        if v < 0 { v += 24.0 }
        return v
    }

    private static func degToRad(_ d: Double) -> Double { d * .pi / 180.0 }
    private static func radToDeg(_ r: Double) -> Double { r * 180.0 / .pi }
}
