import Foundation
import SwiftUI
import CoreLocation

@MainActor
final class TaibahStore: ObservableObject {
    let db = TaibahDatabase()
    let l10n: LocalizationManager
    let syncManager: FirestoreSyncManager

    @Published var categories: [Category] = []
    @Published var places: [Place] = []
    @Published var subsites: [WalkableSubsite] = []
    @Published var health: [HealthFacility] = []
    @Published var transit: [TransitRoute] = []
    @Published var festivals: [Festival] = []
    @Published var apps: [MadinahAppItem] = []
    @Published var favorites: Set<String> = []
    @Published var outbox: [OutboxItem] = []
    @Published var prayerTimes = PrayerTimesCalculator.computeForToday()
    @Published var themePref: AppThemePref = .system

    @Published var selectedTab: Int = 0
    @Published var exploreCategoryFilter: String? = nil

    @Published var mapPreset: MapPreset = .all
    @Published var mapTheme: MapTheme = .heritage
    @Published var focusedPin: MapPin? = nil
    @Published var activeRoute: ComputedRoute? = nil
    @Published var routeDestination: MapPin? = nil
    @Published var companionActive: Bool = false
    @Published var companionNearest: MapPin? = nil
    @Published var companionDistM: Int = 0

    private var cachedRoutes: [(String, Double, Int, [CLLocationCoordinate2D])] = []
    private var demoTask: Task<Void, Never>?

    init() {
        self.l10n = LocalizationManager(db: db)
        self.syncManager = FirestoreSyncManager(db: db)
        loadAll()
        syncNow()
    }

    func loadAll() {
        categories = db.getCategories()
        places = db.getAllPlaces()
        subsites = db.getAllSubsites()
        health = db.getHealthFacilities()
        transit = db.getTransitRoutes()
        festivals = db.getFestivals()
        apps = db.getMadinahApps()
        favorites = db.getFavoriteSlugs()
        outbox = db.getPendingOutbox()
        cachedRoutes = db.getAllOfflineRoutes()
    }

    func syncNow() {
        Task {
            _ = await syncManager.checkOnlineAndFlushOutbox()
            outbox = db.getPendingOutbox()
        }
    }

    func searchPlaces(query: String, categorySlug: String?, area: String?) -> [Place] {
        let q = query.trimmingCharacters(in: .whitespacesAndNewlines)
        let ftsHits: Set<String>? = q.isEmpty ? nil : db.searchSlugsFts(q)
        return places.filter { p in
            let matchQ = ftsHits == nil || ftsHits!.contains(p.slug) || p.nameAr.localizedCaseInsensitiveContains(q) || p.nameEn.localizedCaseInsensitiveContains(q)
            let matchCat = categorySlug == nil || p.categorySlug == categorySlug
            let matchArea = area == nil || p.area == area
            return matchQ && matchCat && matchArea
        }
    }

    func toggleFavorite(_ slug: String) {
        TaibahTheme.haptic(.light)
        favorites = db.toggleFavorite(slug)
    }

    func buildMapPins() -> [MapPin] {
        var pins: [MapPin] = []
        for p in places {
            guard let lat = p.latitude, let lng = p.longitude else { continue }
            let inc: Bool = {
                switch mapPreset {
                case .all: return true
                case .seerah: return p.categorySlug == "seerah-mosques" || p.categorySlug == "tourist-attractions"
                case .central: return p.area.contains("المركزية") || p.categorySlug == "central-area"
                case .dining: return ["restaurants", "cafes", "dates-gifts"].contains(p.categorySlug)
                case .health, .transit: return false
                }
            }()
            if inc {
                pins.append(MapPin(id: "place:\(p.slug)", titleAr: p.nameAr, titleEn: p.nameEn, subtitleAr: p.categoryNameAr, subtitleEn: p.categoryNameEn, kind: .place, categorySlug: p.categorySlug, slug: p.slug, lat: lat, lng: lng, colorHex: "#0f3d2e"))
            }
        }
        if mapPreset == .all || mapPreset == .seerah || mapPreset == .central {
            for s in subsites {
                pins.append(MapPin(id: "sub:\(s.id)", titleAr: s.nameAr, titleEn: s.nameEn, subtitleAr: s.tipAr, subtitleEn: s.tipEn, kind: .subsite, categorySlug: "subsite", slug: s.parentSlug, lat: s.latitude, lng: s.longitude, colorHex: "#b45309"))
            }
        }
        if mapPreset == .all || mapPreset == .health {
            for h in health {
                guard let lat = h.latitude, let lng = h.longitude else { continue }
                pins.append(MapPin(id: "health:\(h.slug)", titleAr: h.nameAr, titleEn: h.nameEn, subtitleAr: h.area, subtitleEn: h.area, kind: .health, categorySlug: "health-medical", slug: h.slug, lat: lat, lng: lng, colorHex: "#dc2626"))
            }
        }
        if mapPreset == .all || mapPreset == .transit {
            var seen = Set<String>()
            for r in transit {
                for st in r.stops where seen.insert(st.id).inserted {
                    pins.append(MapPin(id: "stop:\(st.id)", titleAr: st.nameAr, titleEn: st.nameEn, subtitleAr: r.nameAr, subtitleEn: r.nameEn, kind: .transit, categorySlug: "transit", slug: r.id, lat: st.lat, lng: st.lng, colorHex: "#0369a1"))
                }
            }
        }
        return pins
    }

    func clearRoute() {
        activeRoute = nil
        routeDestination = nil
    }

    func routeToPin(_ pin: MapPin, mode: RouteMode, from origin: CLLocationCoordinate2D? = nil, dismissSheet: Bool = true) {
        TaibahTheme.haptic(.medium)
        routeDestination = pin
        focusedPin = dismissSheet ? nil : pin
        let dest = CLLocationCoordinate2D(latitude: pin.lat, longitude: pin.lng)
        activeRoute = RoutingEngine.computeRoute(from: origin ?? RoutingEngine.haramOrigin, to: dest, mode: mode, cachedRoutes: cachedRoutes, transitRoutes: transit)
    }

    func routeToPlaceSlug(_ slug: String, mode: RouteMode) {
        guard let p = places.first(where: { $0.slug == slug }), let lat = p.latitude, let lng = p.longitude else { return }
        let pin = MapPin(id: "place:\(p.slug)", titleAr: p.nameAr, titleEn: p.nameEn, subtitleAr: p.area, subtitleEn: p.area, kind: .place, categorySlug: p.categorySlug, slug: p.slug, lat: lat, lng: lng, colorHex: "#0f3d2e")
        routeToPin(pin, mode: mode)
        selectedTab = 1
    }

    func toggleDemoTour() {
        if companionActive {
            demoTask?.cancel(); demoTask = nil; companionActive = false; return
        }
        let demoPins = Array(buildMapPins().prefix(6))
        guard !demoPins.isEmpty else { return }
        companionActive = true
        demoTask = Task {
            var idx = 0
            while !Task.isCancelled && companionActive {
                companionNearest = demoPins[idx % demoPins.count]
                companionDistM = (idx * 25) % 120
                idx += 1
                try? await Task.sleep(nanoseconds: 2_800_000_000)
            }
        }
    }

    func submitOutbox(kind: String, payloadJson: String) {
        db.addOutbox(kind: kind, payloadJson: payloadJson)
        outbox = db.getPendingOutbox()
        syncNow()
    }
}
