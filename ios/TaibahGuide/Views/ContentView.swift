import SwiftUI

struct ContentView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager

    var body: some View {
        let _ = l10n.trRevision
        TabView(selection: $store.selectedTab) {
            NavigationView { HomeView() }.navigationViewStyle(.stack)
                .tabItem { Image(systemName: "house.fill"); Text(l10n.s("tab_home")) }.tag(0)
            NavigationView { TaibahMapView() }.navigationViewStyle(.stack)
                .tabItem { Image(systemName: "map.fill"); Text(l10n.s("tab_map")) }.tag(1)
            NavigationView { ExploreView() }.navigationViewStyle(.stack)
                .tabItem { Image(systemName: "safari.fill"); Text(l10n.s("tab_explore")) }.tag(2)
            NavigationView { PlannerHubView() }.navigationViewStyle(.stack)
                .tabItem { Image(systemName: "square.grid.2x2.fill"); Text(l10n.s("tab_planner")) }.tag(3)
            NavigationView { FavoritesSettingsView() }.navigationViewStyle(.stack)
                .tabItem { Image(systemName: "heart.fill"); Text(l10n.s("tab_favorites")) }.tag(4)
        }
        .accentColor(TaibahTheme.emeraldPrimary)
    }
}

struct PlaceCardView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    let place: Place

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            ZStack(alignment: .topTrailing) {
                OfflineAssetImage(assetPath: place.imageMain).frame(height: 144).clipped()
                Button { store.toggleFavorite(place.slug) } label: {
                    Image(systemName: store.favorites.contains(place.slug) ? "heart.fill" : "heart")
                        .foregroundColor(store.favorites.contains(place.slug) ? .red : TaibahTheme.goldPrimary)
                        .padding(8).background(TaibahTheme.emeraldDeep.opacity(0.72)).clipShape(Circle())
                }.padding(8)
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(l10n.pickLocalized(ar: place.nameAr, en: place.nameEn))
                    .font(TaibahTheme.font(16, bold: true)).lineLimit(1).foregroundColor(.primary)
                HStack {
                    Text(l10n.translateArea(place.area)).font(TaibahTheme.font(13)).foregroundColor(.secondary).lineLimit(1)
                    Spacer()
                    if place.avgRating > 0 {
                        HStack(spacing: 3) {
                            Image(systemName: "star.fill").font(.caption).foregroundColor(TaibahTheme.goldPrimary)
                            Text(String(format: "%.1f", place.avgRating)).font(TaibahTheme.font(13, bold: true))
                        }
                    }
                }
            }.padding([.horizontal, .bottom], 12)
        }
        .background(Color(.systemBackground)).cornerRadius(16)
        .shadow(color: Color.black.opacity(0.06), radius: 5, x: 0, y: 2)
    }
}
