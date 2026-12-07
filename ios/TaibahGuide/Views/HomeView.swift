import SwiftUI

struct HomeView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    @State private var showLangSheet = false

    private var featured: [Place] {
        let f = store.places.filter { $0.isFeatured }
        return Array((f.isEmpty ? store.places : f).prefix(8))
    }

    private var mostVisited: [Place] {
        Array(store.places.sorted { $0.visitCount > $1.visitCount }.prefix(8))
    }

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 18) {
                heroSection
                prayerCard
                categoriesStrip
                quickLinksRow

                if !featured.isEmpty {
                    HStack {
                        Text(l10n.s("web_famousLandmarks")).font(TaibahTheme.font(19, bold: true))
                        Spacer()
                        Button(l10n.s("web_showMore")) { store.exploreCategoryFilter = nil; store.selectedTab = 2 }
                            .font(TaibahTheme.font(13, bold: true)).foregroundColor(TaibahTheme.emeraldPrimary)
                    }.padding(.horizontal)

                    ScrollView(.horizontal, showsIndicators: false) {
                        LazyHStack(spacing: 12) {
                            ForEach(featured) { place in
                                NavigationLink(destination: PlaceDetailView(place: place)) {
                                    PlaceCardView(place: place).frame(width: 245)
                                }.buttonStyle(.plain)
                            }
                        }.padding(.horizontal)
                    }
                }

                Text(l10n.s("web_mostVisited")).font(TaibahTheme.font(19, bold: true)).padding(.horizontal)
                ForEach(mostVisited) { place in
                    NavigationLink(destination: PlaceDetailView(place: place)) { PlaceCardView(place: place) }
                        .buttonStyle(.plain).padding(.horizontal)
                }
            }.padding(.bottom, 24)
        }
        .background(Color(.systemGroupedBackground))
        .navigationBarHidden(true)
        .sheet(isPresented: $showLangSheet) { LanguagePickerSheet() }
    }

    private var heroSection: some View {
        ZStack(alignment: .bottomLeading) {
            OfflineAssetImage(assetPath: "images/hero-madinah-sm.webp", maxWidth: 760).frame(height: 230).clipped()
            LinearGradient(colors: [TaibahTheme.emeraldDeep.opacity(0.65), TaibahTheme.emeraldDeep.opacity(0.92)], startPoint: .top, endPoint: .bottom)
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text("✓ " + l10n.s("offline_ready"))
                        .font(TaibahTheme.font(12, bold: true)).foregroundColor(TaibahTheme.goldPrimary)
                        .padding(.horizontal, 10).padding(.vertical, 4).background(TaibahTheme.goldPrimary.opacity(0.18)).cornerRadius(14)
                    Spacer()
                    Button { showLangSheet = true } label: {
                        HStack(spacing: 4) { Image(systemName: "globe"); Text(l10n.activeLang.uppercased()) }
                            .font(TaibahTheme.font(12, bold: true)).foregroundColor(.white)
                            .padding(.horizontal, 10).padding(.vertical, 5).background(Color.white.opacity(0.16)).cornerRadius(14)
                    }
                }
                Text(l10n.s("web_heroTitle")).font(TaibahTheme.font(24, bold: true)).foregroundColor(.white)
                Text(l10n.s("tagline")).font(TaibahTheme.font(14)).foregroundColor(.white.opacity(0.85)).lineLimit(2)
                HStack(spacing: 10) {
                    Button { store.exploreCategoryFilter = nil; store.selectedTab = 2 } label: {
                        HStack { Image(systemName: "magnifyingglass"); Text(l10n.s("web_searchPlaceholder")).lineLimit(1); Spacer() }
                            .font(TaibahTheme.font(13)).foregroundColor(.secondary).padding(.horizontal, 12).frame(height: 40).background(Color.white).cornerRadius(12)
                    }
                    Button { store.selectedTab = 1 } label: {
                        HStack(spacing: 4) { Image(systemName: "map.fill"); Text(l10n.s("tab_map")) }
                            .font(TaibahTheme.font(13, bold: true)).foregroundColor(TaibahTheme.emeraldDeep).padding(.horizontal, 14).frame(height: 40).background(TaibahTheme.goldPrimary).cornerRadius(12)
                    }
                }
            }.padding(16)
        }.cornerRadius(22)
    }

    private var prayerCard: some View {
        let p = store.prayerTimes
        let rows: [(String, String)] = [("prayer_fajr", p.fajr), ("prayer_sunrise", p.sunrise), ("prayer_dhuhr", p.dhuhr), ("prayer_asr", p.asr), ("prayer_maghrib", p.maghrib), ("prayer_isha", p.isha)]
        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(l10n.s("prayer_times_title")).font(TaibahTheme.font(15, bold: true))
                Spacer()
                Text("\(l10n.s(p.nextNameKey)) · \(l10n.formatDigits(p.nextTime))").font(TaibahTheme.font(12, bold: true)).foregroundColor(TaibahTheme.emeraldDeep)
                    .padding(.horizontal, 8).padding(.vertical, 3).background(TaibahTheme.goldPrimary.opacity(0.22)).cornerRadius(8)
            }
            HStack {
                ForEach(rows, id: \.0) { key, time in
                    let isNext = key == p.nextNameKey
                    VStack(spacing: 2) {
                        Text(l10n.s(key)).font(.caption2).foregroundColor(isNext ? TaibahTheme.goldPrimary : .secondary)
                        Text(l10n.formatDigits(time)).font(TaibahTheme.font(13, bold: true)).foregroundColor(isNext ? .white : .primary)
                    }.frame(maxWidth: .infinity).padding(.vertical, 5).background(isNext ? TaibahTheme.emeraldPrimary : Color.clear).cornerRadius(8)
                }
            }
        }.padding(14).background(Color(.systemBackground)).cornerRadius(16).padding(.horizontal)
    }

    private var categoriesStrip: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(l10n.s("web_categoriesTitle")).font(TaibahTheme.font(19, bold: true)).padding(.horizontal)
            ScrollView(.horizontal, showsIndicators: false) {
                LazyHStack(spacing: 10) {
                    ForEach(store.categories) { cat in
                        Button { store.exploreCategoryFilter = cat.slug; store.selectedTab = 2 } label: {
                            VStack(spacing: 4) {
                                Text(cat.icon).font(.title2)
                                Text(l10n.categoryName(cat.slug, fallbackAr: cat.nameAr, fallbackEn: cat.nameEn))
                                    .font(TaibahTheme.font(12, bold: true)).foregroundColor(.primary).lineLimit(2).multilineTextAlignment(.center)
                            }.frame(width: 112, height: 82).padding(6).background(Color(.systemBackground)).cornerRadius(14)
                        }
                    }
                }.padding(.horizontal)
            }
        }
    }

    private var quickLinksRow: some View {
        HStack(spacing: 8) {
            NavigationLink(destination: HealthView()) { quickTile(icon: "cross.case.fill", title: l10n.s("health_title")) }
            NavigationLink(destination: TransitView()) { quickTile(icon: "bus.fill", title: l10n.s("transit_title")) }
            NavigationLink(destination: FestivalsView()) { quickTile(icon: "calendar", title: l10n.s("festivals_title")) }
            NavigationLink(destination: AppsView()) { quickTile(icon: "iphone", title: l10n.s("apps_title")) }
        }.padding(.horizontal)
    }

    private func quickTile(icon: String, title: String) -> some View {
        VStack(spacing: 4) {
            Image(systemName: icon).foregroundColor(TaibahTheme.emeraldPrimary)
            Text(title).font(TaibahTheme.font(11, bold: true)).foregroundColor(.primary).lineLimit(2).multilineTextAlignment(.center)
        }.frame(maxWidth: .infinity, minHeight: 68).padding(4).background(Color(.systemBackground)).cornerRadius(12)
    }
}
