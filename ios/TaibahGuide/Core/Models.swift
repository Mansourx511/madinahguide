import Foundation
import CoreLocation

struct Category: Identifiable, Hashable {
    let id: Int64
    let slug: String
    let nameAr: String
    let nameEn: String
    let icon: String
    let markerColor: String
    let sortOrder: Int
    let placeCount: Int
}

struct PlaceImage: Codable, Hashable {
    let image_url: String?
    let local_asset: String?
    let caption_ar: String?
    let is_primary: Int?

    var imageUrl: String { image_url ?? "" }
    var localAsset: String { local_asset ?? "" }
    var captionAr: String { caption_ar ?? "" }
    var isPrimary: Int { is_primary ?? 0 }
}

struct PlaceFeature: Codable, Hashable {
    let feature_ar: String?
    let feature_en: String?
    var featureAr: String { feature_ar ?? "" }
    var featureEn: String { feature_en ?? "" }
}

struct PlaceVideo: Codable, Hashable, Identifiable {
    var id: String { "\(videoId)_\(lang)" }
    let video_id: String?
    let title: String?
    let channel: String?
    let duration: String?
    let lang_raw: String?
    let youtube_url: String?

    enum CodingKeys: String, CodingKey {
        case video_id, title, channel, duration, youtube_url
        case lang_raw = "lang"
    }

    var videoId: String { video_id ?? "" }
    var safeTitle: String { title ?? "" }
    var safeChannel: String { channel ?? "" }
    var safeDuration: String { duration ?? "" }
    var lang: String { lang_raw ?? "ar" }
    var youtubeUrl: String { youtube_url ?? "" }
}

struct PlaceReview: Codable, Hashable, Identifiable {
    var id: String { "\(authorName)_\(createdAt)" }
    let author_name: String?
    let rating_raw: Double?
    let comment_raw: String?
    let created_at: String?

    enum CodingKeys: String, CodingKey {
        case author_name, created_at
        case rating_raw = "rating"
        case comment_raw = "comment"
    }

    var authorName: String { author_name ?? "" }
    var rating: Double { rating_raw ?? 5.0 }
    var comment: String { comment_raw ?? "" }
    var createdAt: String { created_at ?? "" }
}

struct Place: Identifiable, Hashable {
    let id: Int64
    let slug: String
    let nameAr: String
    let nameEn: String
    let descriptionAr: String
    let descriptionEn: String
    let categorySlug: String
    let categoryNameAr: String
    let categoryNameEn: String
    let subcategorySlug: String
    let area: String
    let addressAr: String
    let addressEn: String
    let latitude: Double?
    let longitude: Double?
    let phone: String
    let websiteUrl: String
    let workingHoursAr: String
    let workingHoursEn: String
    let avgCostSar: String
    let isFeatured: Bool
    let isEditorialPick: Bool
    let isRecommended: Bool
    let visitCount: Int
    let avgRating: Double
    let reviewCount: Int
    let distanceKm: Double
    let imageMain: String
    let images: [PlaceImage]
    let features: [PlaceFeature]
    let videos: [PlaceVideo]
    let reviews: [PlaceReview]
}

struct WalkableSubsite: Identifiable, Hashable {
    let id: String
    let parentSlug: String
    let scope: String
    let nameAr: String
    let nameEn: String
    let summaryAr: String
    let summaryEn: String
    let tipAr: String
    let tipEn: String
    let latitude: Double
    let longitude: Double
    let walkMins: Int
    let distanceM: Int
}

struct HealthFacility: Identifiable, Hashable {
    let id: Int64
    let slug: String
    let subType: String
    let nameAr: String
    let nameEn: String
    let descriptionAr: String
    let descriptionEn: String
    let area: String
    let latitude: Double?
    let longitude: Double?
    let phone: String
    let workingHoursAr: String
    let workingHoursEn: String
    let is24Hours: Bool
    let hasEmergency: Bool
    let imageUrl: String
}

struct TransitStop: Codable, Hashable, Identifiable {
    let id_raw: String?
    let name_ar: String?
    let name_en: String?
    let lat_raw: Double?
    let lng_raw: Double?
    let interchange_raw: Bool?

    enum CodingKeys: String, CodingKey {
        case name_ar, name_en
        case id_raw = "id"
        case lat_raw = "lat"
        case lng_raw = "lng"
        case interchange_raw = "interchange"
    }

    var id: String { id_raw ?? UUID().uuidString }
    var nameAr: String { name_ar ?? "" }
    var nameEn: String { name_en ?? "" }
    var lat: Double { lat_raw ?? 0.0 }
    var lng: Double { lng_raw ?? 0.0 }
    var interchange: Bool { interchange_raw ?? false }
}

struct TransitRoute: Identifiable, Hashable {
    let id: String
    let code: String
    let mode: String
    let color: String
    let nameAr: String
    let nameEn: String
    let hoursAr: String
    let hoursEn: String
    let fareAr: String
    let fareEn: String
    let notesAr: String
    let notesEn: String
    let stops: [TransitStop]
}

struct Festival: Identifiable, Hashable {
    let id: String
    let title: String
    let description: String
    let posterUrl: String
    let startsAt: String
    let endsAt: String
    let locationName: String
}

struct AppVideo: Codable, Hashable, Identifiable {
    var id: String { "\(videoId)_\(lang)" }
    let lang_raw: String?
    let video_id: String?
    let title_raw: String?
    let channel_raw: String?
    let duration_raw: String?
    let youtube_url: String?

    enum CodingKeys: String, CodingKey {
        case video_id, youtube_url
        case lang_raw = "lang"
        case title_raw = "title"
        case channel_raw = "channel"
        case duration_raw = "duration"
    }

    var lang: String { lang_raw ?? "ar" }
    var videoId: String { video_id ?? "" }
    var title: String { title_raw ?? "" }
    var channel: String { channel_raw ?? "" }
    var duration: String { duration_raw ?? "" }
    var youtubeUrl: String { youtube_url ?? "" }
}

struct MadinahAppItem: Identifiable, Hashable {
    var id: String { slug }
    let slug: String
    let nameAr: String
    let nameEn: String
    let videosAr: [AppVideo]
    let videosEn: [AppVideo]
}

struct PrayerTimes {
    let fajr: String
    let sunrise: String
    let dhuhr: String
    let asr: String
    let maghrib: String
    let isha: String
    let nextNameKey: String
    let nextTime: String
}

struct LanguageOption: Codable, Identifiable, Hashable {
    var id: String { code }
    let code: String
    let bcp47: String
    let rtl: Bool
    let label: String
    let iosDir: String
}

enum RouteMode: String, CaseIterable {
    case walk, drive, bus
}

enum MapTheme: String, CaseIterable {
    case heritage, night, focus
}

enum MapPreset: String, CaseIterable, Identifiable {
    var id: String { rawValue }
    case all, seerah, central, health, transit, dining
}

enum PinKind {
    case place, subsite, health, transit
}

struct MapPin: Identifiable, Hashable {
    let id: String
    let titleAr: String
    let titleEn: String
    let subtitleAr: String
    let subtitleEn: String
    let kind: PinKind
    let categorySlug: String
    let slug: String
    let lat: Double
    let lng: Double
    let colorHex: String
}

struct ComputedRoute {
    let mode: RouteMode
    let distanceKm: Double
    let durationMinutes: Int
    let points: [CLLocationCoordinate2D]
    let transitSummaryAr: String
    let transitSummaryEn: String
}

struct OutboxItem: Identifiable {
    let id: Int64
    let kind: String
    let payloadJson: String
    let status: String
}
