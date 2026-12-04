import SwiftUI

struct ExploreView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    @State private var query: String = ""
    @State private var selectedArea: String? = nil

    private var areas: [String] { Array(Set(store.places.map(\.area).filter { !$0.isEmpty })).sorted() }
    private var filtered: [Place] { store.searchPlaces(query: query, categorySlug: store.exploreCategoryFilter, area: selectedArea) }

    var body: some View {
        VStack(spacing: 8) {
            HStack {
                Image(systemName: "magnifyingglass").foregroundColor(.secondary)
                TextField(l10n.s("web_searchPlaceholder"), text: $query).font(TaibahTheme.font(14))
                if !query.isEmpty { Button { query = "" } label: { Image(systemName: "xmark.circle.fill").foregroundColor(.secondary) } }
            }.padding(10).background(Color(.systemBackground)).cornerRadius(12).padding(.horizontal).padding(.top, 8)

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    chipButton(title: l10n.s("web_allCategories"), active: store.exploreCategoryFilter == nil) { store.exploreCategoryFilter = nil }
                    ForEach(store.categories) { cat in
                        let label = "\(cat.icon) \(l10n.categoryName(cat.slug, fallbackAr: cat.nameAr, fallbackEn: cat.nameEn))"
                        chipButton(title: label, active: store.exploreCategoryFilter == cat.slug) {
                            store.exploreCategoryFilter = store.exploreCategoryFilter == cat.slug ? nil : cat.slug
                        }
                    }
                }.padding(.horizontal)
            }
            if !areas.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        chipButton(title: l10n.s("web_allAreas"), active: selectedArea == nil) { selectedArea = nil }
                        ForEach(areas, id: \.self) { a in
                            chipButton(title: l10n.translateArea(a), active: selectedArea == a) { selectedArea = selectedArea == a ? nil : a }
                        }
                    }.padding(.horizontal)
                }
            }
            if filtered.isEmpty {
                Spacer(); Text(l10n.s("no_results")).foregroundColor(.secondary); Spacer()
            } else {
                ScrollView {
                    LazyVStack(spacing: 12) {
                        ForEach(filtered) { place in
                            NavigationLink(destination: PlaceDetailView(place: place)) { PlaceCardView(place: place) }.buttonStyle(.plain)
                        }
                    }.padding()
                }
            }
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle(l10n.s("tab_explore"))
        .navigationBarTitleDisplayMode(.inline)
    }

    private func chipButton(title: String, active: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title).font(TaibahTheme.font(12, bold: active)).foregroundColor(active ? .white : .primary)
                .padding(.horizontal, 12).padding(.vertical, 6).background(active ? TaibahTheme.emeraldPrimary : Color(.systemBackground)).cornerRadius(16)
        }
    }
}
