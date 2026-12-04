package com.taibahguide.app.data

import androidx.compose.runtime.Immutable
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Immutable
data class Category(
    val id: Long,
    val slug: String,
    val nameAr: String,
    val nameEn: String,
    val icon: String,
    val markerColor: String,
    val sortOrder: Int,
    val placeCount: Int,
)

@Serializable
data class PlaceImage(
    @SerialName("image_url") val imageUrl: String = "",
    @SerialName("local_asset") val localAsset: String = "",
    @SerialName("caption_ar") val captionAr: String = "",
    @SerialName("is_primary") val isPrimary: Int = 0,
)

@Serializable
data class PlaceFeature(
    @SerialName("feature_ar") val featureAr: String = "",
    @SerialName("feature_en") val featureEn: String = "",
)

@Serializable
data class PlaceMenuItem(
    @SerialName("item_ar") val itemAr: String = "",
    @SerialName("item_en") val itemEn: String = "",
    @SerialName("price_sar") val priceSar: String = "",
)

@Serializable
data class PlaceVideo(
    @SerialName("video_id") val videoId: String = "",
    val title: String = "",
    val channel: String = "",
    val duration: String = "",
    val lang: String = "ar",
    @SerialName("youtube_url") val youtubeUrl: String = "",
)

@Serializable
data class PlaceReview(
    @SerialName("author_name") val authorName: String = "",
    val rating: Double = 5.0,
    val comment: String = "",
    @SerialName("created_at") val createdAt: String = "",
)

@Immutable
data class Place(
    val id: Long,
    val slug: String,
    val nameAr: String,
    val nameEn: String,
    val descriptionAr: String,
    val descriptionEn: String,
    val categorySlug: String,
    val categoryNameAr: String,
    val categoryNameEn: String,
    val subcategorySlug: String,
    val area: String,
    val addressAr: String,
    val addressEn: String,
    val latitude: Double?,
    val longitude: Double?,
    val phone: String,
    val websiteUrl: String,
    val workingHoursAr: String,
    val workingHoursEn: String,
    val openHour: Int?,
    val closeHour: Int?,
    val priceLevel: String,
    val avgCostSar: String,
    val starRating: Double?,
    val isFamilyFriendly: Boolean,
    val isFeatured: Boolean,
    val isEditorialPick: Boolean,
    val isRecommended: Boolean,
    val showOnHome: Boolean,
    val homeSection: String,
    val homeOrder: Int,
    val visitCount: Int,
    val avgRating: Double,
    val reviewCount: Int,
    val distanceKm: Double,
    val imageMain: String,
    val images: List<PlaceImage> = emptyList(),
    val features: List<PlaceFeature> = emptyList(),
    val menu: List<PlaceMenuItem> = emptyList(),
    val videos: List<PlaceVideo> = emptyList(),
    val reviews: List<PlaceReview> = emptyList(),
)

@Immutable
data class WalkableSubsite(
    val id: String,
    val parentSlug: String,
    val scope: String,
    val nameAr: String,
    val nameEn: String,
    val summaryAr: String,
    val summaryEn: String,
    val tipAr: String,
    val tipEn: String,
    val latitude: Double,
    val longitude: Double,
    val walkMins: Int,
    val distanceM: Int,
)

@Immutable
data class HealthFacility(
    val id: Long,
    val slug: String,
    val subType: String,
    val nameAr: String,
    val nameEn: String,
    val ownership: String,
    val descriptionAr: String,
    val descriptionEn: String,
    val specialtiesAr: String,
    val specialtiesEn: String,
    val addressAr: String,
    val addressEn: String,
    val area: String,
    val latitude: Double?,
    val longitude: Double?,
    val phone: String,
    val websiteUrl: String,
    val workingHoursAr: String,
    val workingHoursEn: String,
    val is24Hours: Boolean,
    val hasEmergency: Boolean,
    val imageUrl: String,
    val distanceKm: Double,
)

@Serializable
data class TransitStop(
    val id: String = "",
    @SerialName("name_ar") val nameAr: String = "",
    @SerialName("name_en") val nameEn: String = "",
    val lat: Double = 0.0,
    val lng: Double = 0.0,
    val interchange: Boolean = false,
)

@Immutable
data class TransitRoute(
    val id: String,
    val code: String,
    val mode: String,
    val color: String,
    val nameAr: String,
    val nameEn: String,
    val hoursAr: String,
    val hoursEn: String,
    val frequencyAr: String,
    val frequencyEn: String,
    val fareAr: String,
    val fareEn: String,
    val notesAr: String,
    val notesEn: String,
    val stops: List<TransitStop>,
)

@Immutable
data class Festival(
    val id: String,
    val title: String,
    val description: String,
    val posterUrl: String,
    val startsAt: String,
    val endsAt: String,
    val locationName: String,
    val status: String,
    val festivalPhase: String,
    val pillar: String,
    val contactInfo: String,
)

@Serializable
data class AppVideo(
    val lang: String = "ar",
    @SerialName("video_id") val videoId: String = "",
    val title: String = "",
    val channel: String = "",
    val duration: String = "",
    @SerialName("youtube_url") val youtubeUrl: String = "",
)

@Immutable
data class MadinahAppItem(
    val slug: String,
    val nameAr: String,
    val nameEn: String,
    val videosAr: List<AppVideo>,
    val videosEn: List<AppVideo>,
)

@Immutable
data class PrayerTimes(
    val fajr: String,
    val sunrise: String,
    val dhuhr: String,
    val asr: String,
    val maghrib: String,
    val isha: String,
    val nextNameKey: String,
    val nextTime: String,
    val minutesUntilNext: Int,
)

@Serializable
data class LanguageOption(
    val code: String,
    val bcp47: String,
    val rtl: Boolean,
    val label: String,
    val iosDir: String = "",
)

@Immutable
data class GeoPointD(val lat: Double, val lng: Double)

enum class RouteMode { WALK, DRIVE, BUS }

enum class MapTheme(val id: String) { HERITAGE("heritage"), NIGHT("night"), FOCUS("focus") }

enum class MapPreset(val id: String) { ALL("all"), SEERAH("seerah"), CENTRAL("central"), HEALTH("health"), TRANSIT("transit"), DINING("dining") }

enum class PinKind { PLACE, SUBSITE, HEALTH, TRANSIT }

@Immutable
data class MapPin(
    val id: String,
    val titleAr: String,
    val titleEn: String,
    val subtitleAr: String,
    val subtitleEn: String,
    val kind: PinKind,
    val categorySlug: String,
    val slug: String,
    val lat: Double,
    val lng: Double,
    val colorHex: String,
    val imageAsset: String = "",
    val rating: Double = 0.0,
)

@Immutable
data class ComputedRoute(
    val mode: RouteMode,
    val distanceKm: Double,
    val durationMinutes: Int,
    val points: List<GeoPointD>,
    val transitSummaryAr: String = "",
    val transitSummaryEn: String = "",
    val isFromCache: Boolean = true,
)

@Immutable
data class OutboxItem(
    val id: Long,
    val kind: String,
    val payloadJson: String,
    val createdAt: Long,
    val status: String,
)
