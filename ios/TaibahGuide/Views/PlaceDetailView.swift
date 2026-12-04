import SwiftUI
import UIKit

struct PlaceDetailView: View {
    @EnvironmentObject var store: TaibahStore
    @EnvironmentObject var l10n: LocalizationManager
    let place: Place

    @State private var showReviewSheet = false
    @State private var showShareSheet = false
    @State private var authorName = ""
    @State private var commentText = ""
    @State private var rating = 5
    @State private var toastMsg: String? = nil

    private var gallery: [String] {
        let arr = place.images.compactMap { img in
            let s = img.localAsset.isEmpty ? img.imageUrl : img.localAsset
            return s.isEmpty ? nil : s
        }
        return arr.isEmpty ? [place.imageMain.isEmpty ? "images/hero-madinah-sm.webp" : place.imageMain] : arr
    }

    private var subsites: [WalkableSubsite] { store.subsites.filter { $0.parentSlug == place.slug } }

    var body: some View {
        let title = l10n.pickLocalized(ar: place.nameAr, en: place.nameEn)
        let desc = l10n.pickLocalized(ar: place.descriptionAr, en: place.descriptionEn)
        let hours = l10n.pickLocalized(ar: place.workingHoursAr, en: place.workingHoursEn)

        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                TabView {
                    ForEach(gallery, id: \.self) { path in
                        OfflineAssetImage(assetPath: path, maxWidth: 800).frame(height: 230).clipped()
                    }
                }.frame(height: 230).tabViewStyle(.page)

                VStack(alignment: .leading, spacing: 6) {
                    Text(title).font(TaibahTheme.font(22, bold: true))
                    Text("\(l10n.translateArea(place.area)) · \(l10n.categoryName(place.categorySlug, fallbackAr: place.categoryNameAr, fallbackEn: place.categoryNameEn))")
                        .font(TaibahTheme.font(14)).foregroundColor(.secondary)
                    if !desc.isEmpty { Text(desc).font(TaibahTheme.font(15)).padding(.top, 4) }
                }.padding(.horizontal)

                if place.latitude != nil && place.longitude != nil {
                    VStack(alignment: .leading, spacing: 8) {
                        Text(l10n.s("directions_btn")).font(TaibahTheme.font(16, bold: true))
                        HStack(spacing: 8) {
                            routeBtn(mode: .walk, label: l10n.s("route_walk"), icon: "figure.walk", color: TaibahTheme.emeraldPrimary)
                            routeBtn(mode: .drive, label: l10n.s("route_drive"), icon: "car.fill", color: TaibahTheme.emeraldDeep)
                            routeBtn(mode: .bus, label: l10n.s("route_bus"), icon: "bus.fill", color: .blue)
                        }
                    }.padding().background(Color(.systemBackground)).cornerRadius(14).padding(.horizontal)
                }

                VStack(alignment: .leading, spacing: 6) {
                    if !hours.isEmpty { Text("\(l10n.s("working_hours")): \(hours)").font(TaibahTheme.font(14)) }
                    if !place.avgCostSar.isEmpty { Text("\(l10n.s("cost_label")): \(place.avgCostSar)").font(TaibahTheme.font(14)) }
                    if !place.phone.isEmpty, let tel = URL(string: "tel:\(place.phone)") {
                        Link(destination: tel) { Label(place.phone, systemImage: "phone.fill").font(TaibahTheme.font(14, bold: true)).foregroundColor(TaibahTheme.emeraldPrimary) }
                    }
                }.padding().frame(maxWidth: .infinity, alignment: .leading).background(Color(.systemBackground)).cornerRadius(14).padding(.horizontal)

                if !subsites.isEmpty {
                    Text(l10n.s("walk_subsites_title")).font(TaibahTheme.font(18, bold: true)).padding(.horizontal)
                    ForEach(subsites) { sub in
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                Text(l10n.pickLocalized(ar: sub.nameAr, en: sub.nameEn)).font(TaibahTheme.font(15, bold: true))
                                Spacer()
                                Text("\(sub.walkMins) \(l10n.s("min_unit"))").font(TaibahTheme.font(13, bold: true)).foregroundColor(TaibahTheme.goldPrimary)
                            }
                            Text(l10n.pickLocalized(ar: sub.summaryAr, en: sub.summaryEn)).font(TaibahTheme.font(13)).foregroundColor(.secondary)
                        }.padding(12).background(Color(.systemBackground)).cornerRadius(12).padding(.horizontal)
                    }
                }

                if !place.videos.isEmpty {
                    Text(l10n.s("videos_title")).font(TaibahTheme.font(18, bold: true)).padding(.horizontal)
                    ForEach(place.videos) { v in
                        let uStr = v.youtubeUrl.isEmpty ? "https://www.youtube.com/watch?v=\(v.videoId)" : v.youtubeUrl
                        if let url = URL(string: uStr) {
                            Link(destination: url) {
                                HStack(spacing: 10) {
                                    Image(systemName: "play.circle.fill").font(.title).foregroundColor(TaibahTheme.goldPrimary)
                                    VStack(alignment: .leading) {
                                        Text(v.safeTitle).font(TaibahTheme.font(14, bold: true)).foregroundColor(.primary).lineLimit(2)
                                        Text("\(v.safeChannel) · \(v.safeDuration)").font(.caption).foregroundColor(.secondary)
                                    }
                                    Spacer()
                                }.padding(12).background(Color(.systemBackground)).cornerRadius(12).padding(.horizontal)
                            }
                        }
                    }
                }

                HStack {
                    Text(l10n.s("reviews_title")).font(TaibahTheme.font(18, bold: true))
                    Spacer()
                    Button(l10n.s("add_review")) { showReviewSheet = true }.font(TaibahTheme.font(14, bold: true)).foregroundColor(TaibahTheme.emeraldPrimary)
                }.padding(.horizontal)

                if let toastMsg {
                    Text(toastMsg).font(TaibahTheme.font(13, bold: true)).foregroundColor(TaibahTheme.emeraldDeep)
                        .padding(10).frame(maxWidth: .infinity).background(TaibahTheme.goldPrimary.opacity(0.25)).cornerRadius(10).padding(.horizontal)
                }

                ForEach(place.reviews) { rev in
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text(rev.authorName).font(TaibahTheme.font(14, bold: true))
                            Spacer()
                            Label(String(format: "%.1f", rev.rating), systemImage: "star.fill").font(.caption).foregroundColor(TaibahTheme.goldPrimary)
                        }
                        Text(rev.comment).font(TaibahTheme.font(13))
                    }.padding(12).background(Color(.systemBackground)).cornerRadius(12).padding(.horizontal)
                }
            }.padding(.bottom, 28)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle(title).navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItemGroup(placement: .navigationBarTrailing) {
                Button { store.toggleFavorite(place.slug) } label: { Image(systemName: store.favorites.contains(place.slug) ? "heart.fill" : "heart") }
                Button { showShareSheet = true } label: { Image(systemName: "square.and.arrow.up") }
            }
        }
        .sheet(isPresented: $showShareSheet) { ShareActivitySheet(items: ["\(title) — https://madinah-guide-sa.web.app/#/place/\(place.slug)"]) }
        .sheet(isPresented: $showReviewSheet) {
            NavigationView {
                Form {
                    TextField("Name", text: $authorName)
                    TextField(l10n.s("reviews_title"), text: $commentText)
                    Stepper("★ \(rating)", value: $rating, in: 1...5)
                    Button(l10n.s("submit_review")) {
                        let a = authorName.isEmpty ? "Visitor" : authorName.replacingOccurrences(of: "\"", with: "'")
                        let c = commentText.replacingOccurrences(of: "\"", with: "'")
                        store.submitOutbox(kind: "review", payloadJson: "{\"place_slug\":\"\(place.slug)\",\"author\":\"\(a)\",\"rating\":\(rating),\"comment\":\"\(c)\"}")
                        toastMsg = l10n.s("review_saved_offline")
                        showReviewSheet = false
                    }
                }.navigationTitle(l10n.s("add_review"))
                .toolbar { ToolbarItem(placement: .cancellationAction) { Button(l10n.s("close_btn")) { showReviewSheet = false } } }
            }
        }
    }

    private func routeBtn(mode: RouteMode, label: String, icon: String, color: Color) -> some View {
        Button { store.routeToPlaceSlug(place.slug, mode: mode) } label: {
            VStack(spacing: 4) { Image(systemName: icon); Text(label).font(TaibahTheme.font(12, bold: true)) }
                .foregroundColor(.white).frame(maxWidth: .infinity, minHeight: 46).background(color).cornerRadius(10)
        }
    }
}

struct ShareActivitySheet: UIViewControllerRepresentable {
    let items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController { UIActivityViewController(activityItems: items, applicationActivities: nil) }
    func updateUIViewController(_ uiViewController: UIActivityViewController, context: Context) {}
}
