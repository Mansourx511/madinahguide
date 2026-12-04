import SwiftUI

struct PlannerHubView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    @State private var days = 3

    var body: some View {
        List {
            Section {
                NavigationLink(destination: TransitView()) { Label(l10n.s("transit_title"), systemImage: "bus.fill") }
                NavigationLink(destination: HealthView()) { Label(l10n.s("health_title"), systemImage: "cross.case.fill") }
                NavigationLink(destination: FestivalsView()) { Label(l10n.s("festivals_title"), systemImage: "calendar") }
                NavigationLink(destination: AppsView()) { Label(l10n.s("apps_title"), systemImage: "iphone") }
                NavigationLink(destination: SuggestPlaceView()) { Label(l10n.s("suggest_place"), systemImage: "plus.circle.fill") }
                NavigationLink(destination: AboutView()) { Label(l10n.s("about_title"), systemImage: "info.circle.fill") }
            }
            Section(header: Text(l10n.s("planner_title"))) {
                Stepper("\(l10n.s("planner_days")): \(days)", value: $days, in: 1...5)
                ForEach(Array(store.places.prefix(days * 3))) { place in
                    NavigationLink(destination: PlaceDetailView(place: place)) {
                        VStack(alignment: .leading) {
                            Text(l10n.pickLocalized(ar: place.nameAr, en: place.nameEn)).font(TaibahTheme.font(15, bold: true))
                            Text(l10n.translateArea(place.area)).font(.caption).foregroundColor(.secondary)
                        }
                    }
                }
            }
        }.navigationTitle(l10n.s("tab_planner"))
    }
}

struct TransitView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    var body: some View {
        List(store.transit) { r in
            VStack(alignment: .leading, spacing: 4) {
                Text(l10n.pickLocalized(ar: r.nameAr, en: r.nameEn)).font(TaibahTheme.font(16, bold: true)).foregroundColor(TaibahTheme.emeraldPrimary)
                Text(l10n.pickLocalized(ar: r.hoursAr, en: r.hoursEn)).font(TaibahTheme.font(13))
                Text(l10n.pickLocalized(ar: r.fareAr, en: r.fareEn)).font(.caption).foregroundColor(TaibahTheme.goldPrimary)
            }.padding(.vertical, 4)
        }.navigationTitle(l10n.s("transit_title"))
    }
}

struct HealthView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    var body: some View {
        List(store.health) { f in
            VStack(alignment: .leading, spacing: 4) {
                HStack {
                    Text(l10n.pickLocalized(ar: f.nameAr, en: f.nameEn)).font(TaibahTheme.font(15, bold: true))
                    Spacer()
                    if f.hasEmergency { Text(l10n.s("emergency_unit")).font(.caption2).foregroundColor(.red) }
                }
                Text("\(l10n.translateArea(f.area)) · \(f.is24Hours ? l10n.s("open_24h") : l10n.pickLocalized(ar: f.workingHoursAr, en: f.workingHoursEn))")
                    .font(.caption).foregroundColor(.secondary)
                if !f.phone.isEmpty, let url = URL(string: "tel:\(f.phone)") {
                    Link(f.phone, destination: url).font(TaibahTheme.font(13, bold: true))
                }
            }.padding(.vertical, 4)
        }.navigationTitle(l10n.s("health_title"))
    }
}

struct FestivalsView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    var body: some View {
        List(store.festivals) { f in
            VStack(alignment: .leading, spacing: 4) {
                Text(l10n.pickLocalized(ar: f.title, en: f.title)).font(TaibahTheme.font(15, bold: true))
                Text(l10n.pickLocalized(ar: f.description, en: f.description)).font(TaibahTheme.font(13)).foregroundColor(.secondary)
            }.padding(.vertical, 4)
        }.navigationTitle(l10n.s("festivals_title"))
    }
}

struct AppsView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    var body: some View {
        List(store.apps) { app in
            VStack(alignment: .leading, spacing: 6) {
                Text(l10n.pickLocalized(ar: app.nameAr, en: app.nameEn)).font(TaibahTheme.font(15, bold: true))
                let vids = l10n.activeLang == "ar" ? app.videosAr : (app.videosEn.isEmpty ? app.videosAr : app.videosEn)
                ForEach(vids.prefix(2)) { v in
                    let uStr = v.youtubeUrl.isEmpty ? "https://www.youtube.com/watch?v=\(v.videoId)" : v.youtubeUrl
                    if let url = URL(string: uStr) { Link(destination: url) { Label(v.title, systemImage: "play.circle.fill").font(TaibahTheme.font(13)) } }
                }
            }.padding(.vertical, 4)
        }.navigationTitle(l10n.s("apps_title"))
    }
}

struct SuggestPlaceView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    @Environment(\.presentationMode) var presentationMode
    @State private var name = ""
    @State private var area = ""
    @State private var notes = ""
    var body: some View {
        Form {
            TextField("Name", text: $name)
            TextField(l10n.s("area_label"), text: $area)
            TextField(l10n.s("reviews_title"), text: $notes)
            Button(l10n.s("submit_review")) {
                store.submitOutbox(kind: "suggest_place", payloadJson: "{\"name\":\"\(name)\",\"area\":\"\(area)\",\"notes\":\"\(notes)\"}")
                presentationMode.wrappedValue.dismiss()
            }.disabled(name.isEmpty)
        }.navigationTitle(l10n.s("suggest_place"))
    }
}

struct AboutView: View {
    @EnvironmentObject var l10n: LocalizationManager
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text(l10n.s("app_name")).font(TaibahTheme.font(24, bold: true)).foregroundColor(TaibahTheme.emeraldPrimary)
                Text(l10n.s("tagline")).font(TaibahTheme.font(16, bold: true))
                Text(l10n.s("web_footerAbout")).font(TaibahTheme.font(15))
                Text(l10n.s("web_footerMeta")).font(TaibahTheme.font(13)).foregroundColor(.secondary)
            }.padding()
        }.navigationTitle(l10n.s("about_title"))
    }
}

struct FavoritesSettingsView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    private var favPlaces: [Place] { store.places.filter { store.favorites.contains($0.slug) } }
    var body: some View {
        List {
            Section {
                HStack {
                    VStack(alignment: .leading) {
                        Text(l10n.s("offline_ready")).font(TaibahTheme.font(15, bold: true))
                        Text("\(l10n.s("outbox_pending")): \(store.outbox.count)").font(.caption).foregroundColor(.secondary)
                    }
                    Spacer()
                    Button(l10n.s("sync_now")) { store.syncNow() }
                }
            }
            Section(header: Text(l10n.s("theme_title"))) {
                Picker(l10n.s("theme_title"), selection: $store.themePref) {
                    Text(l10n.s("theme_system")).tag(AppThemePref.system)
                    Text(l10n.s("theme_light")).tag(AppThemePref.light)
                    Text(l10n.s("theme_dark")).tag(AppThemePref.dark)
                }.pickerStyle(.segmented)
            }
            Section(header: Text(l10n.s("tab_favorites"))) {
                if favPlaces.isEmpty { Text(l10n.s("no_favorites")).foregroundColor(.secondary) }
                else {
                    ForEach(favPlaces) { p in
                        NavigationLink(destination: PlaceDetailView(place: p)) { Text(l10n.pickLocalized(ar: p.nameAr, en: p.nameEn)) }
                    }
                }
            }
            Section(header: Text(l10n.s("language_title"))) {
                Button { l10n.setLanguage("auto") } label: {
                    HStack { Text(l10n.s("web_autoLangLabel")).foregroundColor(.primary); Spacer(); if l10n.selectedPref == "auto" { Image(systemName: "checkmark").foregroundColor(TaibahTheme.goldPrimary) } }
                }
                ForEach(l10n.supportedLanguages) { lang in
                    Button { l10n.setLanguage(lang.code) } label: {
                        HStack { Text(lang.label).foregroundColor(.primary); Spacer(); if l10n.selectedPref == lang.code { Image(systemName: "checkmark").foregroundColor(TaibahTheme.goldPrimary) } }
                    }
                }
            }
        }.navigationTitle(l10n.s("tab_favorites"))
    }
}

struct LanguagePickerSheet: View {
    @EnvironmentObject var l10n: LocalizationManager
    @Environment(\.presentationMode) var presentationMode
    var body: some View {
        NavigationView {
            List {
                Button { l10n.setLanguage("auto"); presentationMode.wrappedValue.dismiss() } label: {
                    HStack { Text(l10n.s("web_autoLangLabel")).foregroundColor(.primary); Spacer(); if l10n.selectedPref == "auto" { Image(systemName: "checkmark").foregroundColor(TaibahTheme.goldPrimary) } }
                }
                ForEach(l10n.supportedLanguages) { lang in
                    Button { l10n.setLanguage(lang.code); presentationMode.wrappedValue.dismiss() } label: {
                        HStack { Text(lang.label).foregroundColor(.primary); Spacer(); if l10n.selectedPref == lang.code { Image(systemName: "checkmark").foregroundColor(TaibahTheme.goldPrimary) } }
                    }
                }
            }.navigationTitle(l10n.s("language_title"))
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button(l10n.s("close_btn")) { presentationMode.wrappedValue.dismiss() } } }
        }
    }
}
