import SwiftUI
import MapKit
import CoreLocation
import SQLite3

final class OfflineMadinahTileOverlay: MKTileOverlay {
    private var db: OpaquePointer?
    private let q = DispatchQueue(label: "com.taibahguide.mbtiles")

    override init(urlTemplate: String? = nil) {
        super.init(urlTemplate: urlTemplate)
        self.canReplaceMapContent = false
        self.minimumZ = 11
        self.maximumZ = 18
        if let url = Bundle.main.url(forResource: "madinah", withExtension: "mbtiles") {
            sqlite3_open_v2(url.path, &db, SQLITE_OPEN_READONLY, nil)
        }
    }

    deinit { if let db { sqlite3_close(db) } }

    override func loadTile(at path: MKTileOverlayPath, result: @escaping (Data?, Error?) -> Void) {
        q.async { [weak self] in
            guard let self, let db = self.db else { result(nil, nil); return }
            let tmsY = (1 << path.z) - 1 - path.y
            var stmt: OpaquePointer?
            var data: Data?
            let sql = "SELECT tile_data FROM tiles WHERE zoom_level = ? AND tile_column = ? AND tile_row = ? LIMIT 1"
            if sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK {
                sqlite3_bind_int(stmt, 1, Int32(path.z))
                sqlite3_bind_int(stmt, 2, Int32(path.x))
                sqlite3_bind_int(stmt, 3, Int32(tmsY))
                if sqlite3_step(stmt) == SQLITE_ROW, let bytes = sqlite3_column_blob(stmt, 0) {
                    data = Data(bytes: bytes, count: Int(sqlite3_column_bytes(stmt, 0)))
                }
            }
            sqlite3_finalize(stmt)
            result(data, nil)
        }
    }
}

final class PinAnnotation: NSObject, MKAnnotation {
    let pin: MapPin
    var coordinate: CLLocationCoordinate2D
    var title: String?
    init(pin: MapPin, title: String) {
        self.pin = pin; self.coordinate = CLLocationCoordinate2D(latitude: pin.lat, longitude: pin.lng); self.title = title
    }
}

struct TaibahMapView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    @State private var searchText = ""

    private var filteredPins: [MapPin] {
        let all = store.buildMapPins()
        let q = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !q.isEmpty else { return all }
        return all.filter { $0.titleAr.localizedCaseInsensitiveContains(q) || $0.titleEn.localizedCaseInsensitiveContains(q) }
    }

    var body: some View {
        ZStack(alignment: .top) {
            TaibahMKMapRepresentable(pins: filteredPins, activeRoute: store.activeRoute, mapTheme: store.mapTheme, l10n: l10n) { store.focusedPin = $0 }
                .edgesIgnoringSafeArea(.top)

            VStack(spacing: 8) {
                HStack {
                    Image(systemName: "magnifyingglass").foregroundColor(.secondary)
                    TextField("\(l10n.formatDigits("\(filteredPins.count)")) · \(l10n.s("web_searchBtn"))", text: $searchText).font(TaibahTheme.font(14))
                    Button {
                        switch store.mapTheme {
                        case .heritage: store.mapTheme = .night
                        case .night: store.mapTheme = .focus
                        case .focus: store.mapTheme = .heritage
                        }
                    } label: { Image(systemName: "paintpalette.fill").foregroundColor(TaibahTheme.emeraldPrimary) }
                }.padding(10).background(Color(.systemBackground)).cornerRadius(14).shadow(radius: 3).padding(.horizontal, 12)

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 6) {
                        ForEach(MapPreset.allCases) { preset in
                            let active = store.mapPreset == preset
                            Button { store.mapPreset = preset } label: {
                                Text(l10n.s("preset_\(preset.rawValue)")).font(TaibahTheme.font(12, bold: active))
                                    .foregroundColor(active ? .white : .primary).padding(.horizontal, 10).padding(.vertical, 6)
                                    .background(active ? TaibahTheme.emeraldPrimary : Color(.systemBackground)).cornerRadius(14)
                            }
                        }
                    }.padding(.horizontal, 12)
                }
            }.padding(.top, 10)

            VStack {
                Spacer()
                HStack(alignment: .bottom) {
                    if let route = store.activeRoute, let dest = store.routeDestination, store.focusedPin == nil {
                        HStack(spacing: 10) {
                            Image(systemName: route.mode == .walk ? "figure.walk" : (route.mode == .drive ? "car.fill" : "bus.fill"))
                                .foregroundColor(TaibahTheme.emeraldPrimary)
                                .padding(8)
                                .background(TaibahTheme.emeraldPrimary.opacity(0.12))
                                .cornerRadius(10)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(l10n.pickLocalized(ar: dest.titleAr, en: dest.titleEn))
                                    .font(TaibahTheme.font(14, bold: true)).lineLimit(1)
                                Text("\(l10n.formatDigits(String(format: "%.1f", route.distanceKm))) \(l10n.s("km_unit")) · ~\(l10n.formatDigits("\(route.durationMinutes)")) \(l10n.s("min_unit"))")
                                    .font(TaibahTheme.font(12, bold: true)).foregroundColor(TaibahTheme.emeraldPrimary)
                            }
                            .onTapGesture { store.focusedPin = dest }
                            Spacer(minLength: 4)
                            Button { store.clearRoute() } label: {
                                Image(systemName: "xmark.circle.fill").font(.title3).foregroundColor(.secondary)
                            }
                        }
                        .padding(10)
                        .background(Color(.systemBackground))
                        .cornerRadius(14)
                        .shadow(radius: 4)
                    } else if let nearest = store.companionNearest {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("\(l10n.s("companion_nearest")) · \(l10n.formatDigits("\(store.companionDistM)")) \(l10n.s("m_unit"))").font(.caption).foregroundColor(TaibahTheme.goldPrimary)
                            Text(l10n.pickLocalized(ar: nearest.titleAr, en: nearest.titleEn)).font(TaibahTheme.font(14, bold: true)).foregroundColor(.white).lineLimit(1)
                        }.padding(10).background(TaibahTheme.emeraldDeep).cornerRadius(14).onTapGesture { store.focusedPin = nearest }
                    }
                    Spacer()
                    Button { store.toggleDemoTour() } label: {
                        Image(systemName: store.companionActive ? "stop.fill" : "play.fill")
                            .foregroundColor(store.companionActive ? .white : TaibahTheme.emeraldDeep)
                            .padding(14).background(store.companionActive ? Color.red : TaibahTheme.goldPrimary).clipShape(Circle()).shadow(radius: 4)
                    }
                }.padding()
            }
        }
        .navigationBarHidden(true)
        .sheet(item: $store.focusedPin) { pin in
            MapPinBottomSheet(pin: pin).environmentObject(store).environmentObject(l10n)
        }
    }
}

private struct MapPinBottomSheet: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    let pin: MapPin

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(l10n.pickLocalized(ar: pin.titleAr, en: pin.titleEn)).font(TaibahTheme.font(20, bold: true))
                Spacer()
                Button { store.focusedPin = nil } label: {
                    Image(systemName: "xmark.circle.fill").font(.title2).foregroundColor(.secondary)
                }
            }
            let sub = l10n.pickLocalized(ar: pin.subtitleAr, en: pin.subtitleEn)
            if !sub.isEmpty { Text(sub).font(TaibahTheme.font(14)).foregroundColor(.secondary) }
            if let route = store.activeRoute {
                HStack {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("\(l10n.formatDigits(String(format: "%.1f", route.distanceKm))) \(l10n.s("km_unit")) · ~\(l10n.formatDigits("\(route.durationMinutes)")) \(l10n.s("min_unit"))").font(TaibahTheme.font(15, bold: true)).foregroundColor(TaibahTheme.emeraldDeep)
                        if !route.transitSummaryAr.isEmpty { Text(l10n.pickLocalized(ar: route.transitSummaryAr, en: route.transitSummaryEn)).font(TaibahTheme.font(13)) }
                    }
                    Spacer()
                    Button { store.clearRoute() } label: {
                        Image(systemName: "xmark").foregroundColor(TaibahTheme.emeraldDeep)
                    }
                }.padding(10).frame(maxWidth: .infinity, alignment: .leading).background(TaibahTheme.emeraldPrimary.opacity(0.1)).cornerRadius(10)
            }
            HStack(spacing: 8) {
                routeButton(.walk, label: l10n.s("route_walk"), color: TaibahTheme.emeraldPrimary)
                routeButton(.drive, label: l10n.s("route_drive"), color: TaibahTheme.emeraldDeep)
                routeButton(.bus, label: l10n.s("route_bus"), color: .blue)
            }
            Spacer()
        }.padding(20)
    }

    private func routeButton(_ mode: RouteMode, label: String, color: Color) -> some View {
        Button { store.routeToPin(pin, mode: mode) } label: {
            Text(label).font(TaibahTheme.font(13, bold: true)).foregroundColor(.white).frame(maxWidth: .infinity, minHeight: 42).background(color).cornerRadius(10)
        }
    }
}

private struct TaibahMKMapRepresentable: UIViewRepresentable {
    let pins: [MapPin]
    let activeRoute: ComputedRoute?
    let mapTheme: MapTheme
    let l10n: LocalizationManager
    let onSelectPin: (MapPin) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(onSelectPin: onSelectPin) }

    func makeUIView(context: Context) -> MKMapView {
        let map = MKMapView()
        map.delegate = context.coordinator
        map.showsUserLocation = true
        map.showsCompass = true
        map.setRegion(MKCoordinateRegion(center: CLLocationCoordinate2D(latitude: 24.4672, longitude: 39.6111), latitudinalMeters: 6500, longitudinalMeters: 6500), animated: false)
        map.addOverlay(OfflineMadinahTileOverlay(), level: .aboveLabels)
        return map
    }

    func updateUIView(_ map: MKMapView, context: Context) {
        map.overrideUserInterfaceStyle = mapTheme == .night ? .dark : .light
        map.mapType = mapTheme == .focus ? .mutedStandard : .standard

        let existing = map.annotations.compactMap { $0 as? PinAnnotation }
        if Set(existing.map(\.pin.id)) != Set(pins.map(\.id)) {
            map.removeAnnotations(existing)
            map.addAnnotations(pins.map { PinAnnotation(pin: $0, title: l10n.pickLocalized(ar: $0.titleAr, en: $0.titleEn)) })
        }

        map.removeOverlays(map.overlays.filter { $0 is MKPolyline || $0 is MKPolygon })
        let qubaPts = [CLLocationCoordinate2D(latitude: 24.4637, longitude: 39.6111), CLLocationCoordinate2D(latitude: 24.4492, longitude: 39.6156), CLLocationCoordinate2D(latitude: 24.4402, longitude: 39.6174)]
        map.addOverlay(MKPolyline(coordinates: qubaPts, count: qubaPts.count), level: .aboveLabels)

        if let route = activeRoute, route.points.count >= 2 {
            var pts = route.points
            map.addOverlay(MKPolyline(coordinates: &pts, count: pts.count), level: .aboveLabels)
        }
    }

    final class Coordinator: NSObject, MKMapViewDelegate {
        let onSelectPin: (MapPin) -> Void
        init(onSelectPin: @escaping (MapPin) -> Void) { self.onSelectPin = onSelectPin }
        func mapView(_ mapView: MKMapView, rendererFor overlay: MKOverlay) -> MKOverlayRenderer {
            if let tile = overlay as? MKTileOverlay { return MKTileOverlayRenderer(tileOverlay: tile) }
            if let line = overlay as? MKPolyline {
                let r = MKPolylineRenderer(polyline: line)
                r.strokeColor = UIColor(red: 15/255, green: 61/255, blue: 46/255, alpha: 0.9); r.lineWidth = 5; return r
            }
            return MKOverlayRenderer(overlay: overlay)
        }
        func mapView(_ mapView: MKMapView, didSelect view: MKAnnotationView) {
            if let ann = view.annotation as? PinAnnotation { onSelectPin(ann.pin) }
        }
    }
}
