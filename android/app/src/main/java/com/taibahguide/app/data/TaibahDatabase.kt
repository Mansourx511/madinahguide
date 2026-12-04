package com.taibahguide.app.data

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import kotlinx.serialization.json.Json
import java.io.File
import java.io.FileOutputStream

class TaibahDatabase(private val context: Context) {
    private val json = Json { ignoreUnknownKeys = true }
    private val dbFile = File(context.filesDir, "taibah_v30.db")
    private val prefs = context.getSharedPreferences("taibah_db_prefs", Context.MODE_PRIVATE)

    @Volatile
    private var db: SQLiteDatabase? = null

    @Synchronized
    private fun getDb(): SQLiteDatabase {
        db?.let { if (it.isOpen) return it }
        val copiedVersion = prefs.getInt("db_version", 0)
        if (!dbFile.exists() || copiedVersion < 30) {
            context.assets.open("taibah.db").use { input ->
                FileOutputStream(dbFile).use { output -> input.copyTo(output) }
            }
            prefs.edit().putInt("db_version", 30).apply()
        }
        val opened = SQLiteDatabase.openDatabase(dbFile.absolutePath, null, SQLiteDatabase.OPEN_READWRITE)
        opened.execSQL("PRAGMA temp_store = MEMORY;")
        db = opened
        return opened
    }

    fun getMeta(key: String): String? {
        getDb().rawQuery("SELECT value FROM meta WHERE key = ? LIMIT 1", arrayOf(key)).use { c ->
            return if (c.moveToFirst()) c.getString(0) else null
        }
    }

    fun getCategories(): List<Category> {
        val list = mutableListOf<Category>()
        getDb().rawQuery("SELECT id, slug, name_ar, name_en, icon, marker_color, sort_order, place_count FROM categories ORDER BY sort_order ASC, id ASC", null).use { c ->
            while (c.moveToNext()) {
                list += Category(
                    id = c.getLong(0),
                    slug = c.getString(1).orEmpty(),
                    nameAr = c.getString(2).orEmpty(),
                    nameEn = c.getString(3).orEmpty(),
                    icon = c.getString(4).orEmpty().ifBlank { "📍" },
                    markerColor = c.getString(5).orEmpty().ifBlank { "#0f3d2e" },
                    sortOrder = c.getInt(6),
                    placeCount = c.getInt(7),
                )
            }
        }
        return list
    }

    fun getAllPlaces(): List<Place> {
        val list = mutableListOf<Place>()
        getDb().rawQuery("SELECT * FROM places ORDER BY home_order ASC, visit_count DESC, id ASC", null).use { c ->
            while (c.moveToNext()) list += cursorToPlace(c)
        }
        return list
    }

    fun searchPlaces(query: String, categorySlug: String? = null, area: String? = null): List<Place> {
        val trimmed = query.trim()
        val ftsSlugs = if (trimmed.isNotBlank()) {
            val safe = trimmed.replace(Regex("[\"'*():^]"), " ").trim()
            if (safe.isNotBlank()) {
                val ftsQ = safe.split(Regex("\\s+")).filter { it.isNotBlank() }.joinToString(" ") { "$it*" }
                val hits = mutableSetOf<String>()
                runCatching {
                    getDb().rawQuery("SELECT slug FROM places_fts WHERE places_fts MATCH ? LIMIT 60", arrayOf(ftsQ)).use { c ->
                        while (c.moveToNext()) hits += c.getString(0)
                    }
                }
                if (hits.isEmpty()) {
                    val like = "%$trimmed%"
                    getDb().rawQuery(
                        "SELECT slug FROM places WHERE name_ar LIKE ? OR name_en LIKE ? OR area LIKE ? OR description_ar LIKE ? LIMIT 60",
                        arrayOf(like, like, like, like)
                    ).use { c -> while (c.moveToNext()) hits += c.getString(0) }
                }
                hits
            } else null
        } else null

        val all = getAllPlaces()
        return all.filter { p ->
            (ftsSlugs == null || p.slug in ftsSlugs) &&
                (categorySlug.isNullOrBlank() || p.categorySlug == categorySlug) &&
                (area.isNullOrBlank() || p.area == area)
        }
    }

    fun getAllSubsites(parentSlug: String? = null): List<WalkableSubsite> {
        val list = mutableListOf<WalkableSubsite>()
        val sql = if (parentSlug.isNullOrBlank()) {
            "SELECT id, parent_slug, scope, name_ar, name_en, summary_ar, summary_en, tip_ar, tip_en, latitude, longitude, walk_mins, distance_m FROM walkable_subsites ORDER BY walk_mins ASC"
        } else {
            "SELECT id, parent_slug, scope, name_ar, name_en, summary_ar, summary_en, tip_ar, tip_en, latitude, longitude, walk_mins, distance_m FROM walkable_subsites WHERE parent_slug = ? ORDER BY walk_mins ASC"
        }
        val args = if (parentSlug.isNullOrBlank()) null else arrayOf(parentSlug)
        getDb().rawQuery(sql, args).use { c ->
            while (c.moveToNext()) {
                list += WalkableSubsite(
                    id = c.getString(0).orEmpty(),
                    parentSlug = c.getString(1).orEmpty(),
                    scope = c.getString(2).orEmpty(),
                    nameAr = c.getString(3).orEmpty(),
                    nameEn = c.getString(4).orEmpty(),
                    summaryAr = c.getString(5).orEmpty(),
                    summaryEn = c.getString(6).orEmpty(),
                    tipAr = c.getString(7).orEmpty(),
                    tipEn = c.getString(8).orEmpty(),
                    latitude = c.getDouble(9),
                    longitude = c.getDouble(10),
                    walkMins = c.getInt(11),
                    distanceM = c.getInt(12),
                )
            }
        }
        return list
    }

    fun getHealthFacilities(): List<HealthFacility> {
        val list = mutableListOf<HealthFacility>()
        getDb().rawQuery("SELECT * FROM health_facilities ORDER BY has_emergency DESC, is_24_hours DESC, distance_km ASC", null).use { c ->
            while (c.moveToNext()) {
                list += HealthFacility(
                    id = c.getLong(c.getColumnIndexOrThrow("id")),
                    slug = c.getString(c.getColumnIndexOrThrow("slug")).orEmpty(),
                    subType = c.getString(c.getColumnIndexOrThrow("sub_type")).orEmpty(),
                    nameAr = c.getString(c.getColumnIndexOrThrow("name_ar")).orEmpty(),
                    nameEn = c.getString(c.getColumnIndexOrThrow("name_en")).orEmpty(),
                    ownership = c.getString(c.getColumnIndexOrThrow("ownership")).orEmpty(),
                    descriptionAr = c.getString(c.getColumnIndexOrThrow("description_ar")).orEmpty(),
                    descriptionEn = c.getString(c.getColumnIndexOrThrow("description_en")).orEmpty(),
                    specialtiesAr = c.getString(c.getColumnIndexOrThrow("specialties_ar")).orEmpty(),
                    specialtiesEn = c.getString(c.getColumnIndexOrThrow("specialties_en")).orEmpty(),
                    addressAr = c.getString(c.getColumnIndexOrThrow("address_ar")).orEmpty(),
                    addressEn = c.getString(c.getColumnIndexOrThrow("address_en")).orEmpty(),
                    area = c.getString(c.getColumnIndexOrThrow("area")).orEmpty(),
                    latitude = c.getDoubleOrNull("latitude"),
                    longitude = c.getDoubleOrNull("longitude"),
                    phone = c.getString(c.getColumnIndexOrThrow("phone")).orEmpty(),
                    websiteUrl = c.getString(c.getColumnIndexOrThrow("website_url")).orEmpty(),
                    workingHoursAr = c.getString(c.getColumnIndexOrThrow("working_hours_ar")).orEmpty(),
                    workingHoursEn = c.getString(c.getColumnIndexOrThrow("working_hours_en")).orEmpty(),
                    is24Hours = c.getInt(c.getColumnIndexOrThrow("is_24_hours")) == 1,
                    hasEmergency = c.getInt(c.getColumnIndexOrThrow("has_emergency")) == 1,
                    imageUrl = c.getString(c.getColumnIndexOrThrow("image_url")).orEmpty(),
                    distanceKm = c.getDouble(c.getColumnIndexOrThrow("distance_km")),
                )
            }
        }
        return list
    }

    fun getTransitRoutes(): List<TransitRoute> {
        val list = mutableListOf<TransitRoute>()
        getDb().rawQuery("SELECT * FROM transit_routes", null).use { c ->
            while (c.moveToNext()) {
                val stopsJson = c.getString(c.getColumnIndexOrThrow("stops_json")).orEmpty()
                val stops = runCatching { json.decodeFromString<List<TransitStop>>(stopsJson) }.getOrDefault(emptyList())
                list += TransitRoute(
                    id = c.getString(c.getColumnIndexOrThrow("id")).orEmpty(),
                    code = c.getString(c.getColumnIndexOrThrow("code")).orEmpty(),
                    mode = c.getString(c.getColumnIndexOrThrow("mode")).orEmpty(),
                    color = c.getString(c.getColumnIndexOrThrow("color")).orEmpty().ifBlank { "#0f766e" },
                    nameAr = c.getString(c.getColumnIndexOrThrow("name_ar")).orEmpty(),
                    nameEn = c.getString(c.getColumnIndexOrThrow("name_en")).orEmpty(),
                    hoursAr = c.getString(c.getColumnIndexOrThrow("hours_ar")).orEmpty(),
                    hoursEn = c.getString(c.getColumnIndexOrThrow("hours_en")).orEmpty(),
                    frequencyAr = c.getString(c.getColumnIndexOrThrow("frequency_ar")).orEmpty(),
                    frequencyEn = c.getString(c.getColumnIndexOrThrow("frequency_en")).orEmpty(),
                    fareAr = c.getString(c.getColumnIndexOrThrow("fare_ar")).orEmpty(),
                    fareEn = c.getString(c.getColumnIndexOrThrow("fare_en")).orEmpty(),
                    notesAr = c.getString(c.getColumnIndexOrThrow("notes_ar")).orEmpty(),
                    notesEn = c.getString(c.getColumnIndexOrThrow("notes_en")).orEmpty(),
                    stops = stops,
                )
            }
        }
        return list
    }

    fun getAllOfflineRoutes(): List<Pair<String, Triple<Double, Int, List<GeoPointD>>>> {
        val out = mutableListOf<Pair<String, Triple<Double, Int, List<GeoPointD>>>>()
        getDb().rawQuery("SELECT route_key, distance_m, duration_s, points_json FROM offline_routes", null).use { c ->
            while (c.moveToNext()) {
                val key = c.getString(0).orEmpty()
                val distKm = c.getDouble(1) / 1000.0
                val durMin = Math.max(1, Math.round(c.getDouble(2) / 60.0).toInt())
                val arr = runCatching { json.decodeFromString<List<List<Double>>>(c.getString(3).orEmpty()) }.getOrDefault(emptyList())
                val pts = arr.mapNotNull { if (it.size >= 2) GeoPointD(it[0], it[1]) else null }
                out += key to Triple(distKm, durMin, pts)
            }
        }
        return out
    }

    fun getFestivals(): List<Festival> {
        val list = mutableListOf<Festival>()
        getDb().rawQuery("SELECT * FROM festivals", null).use { c ->
            while (c.moveToNext()) {
                list += Festival(
                    id = c.getString(c.getColumnIndexOrThrow("id")).orEmpty(),
                    title = c.getString(c.getColumnIndexOrThrow("title")).orEmpty(),
                    description = c.getString(c.getColumnIndexOrThrow("description")).orEmpty(),
                    posterUrl = c.getString(c.getColumnIndexOrThrow("poster_url")).orEmpty(),
                    startsAt = c.getString(c.getColumnIndexOrThrow("starts_at")).orEmpty(),
                    endsAt = c.getString(c.getColumnIndexOrThrow("ends_at")).orEmpty(),
                    locationName = c.getString(c.getColumnIndexOrThrow("location_name")).orEmpty(),
                    status = c.getString(c.getColumnIndexOrThrow("status")).orEmpty(),
                    festivalPhase = c.getString(c.getColumnIndexOrThrow("festival_phase")).orEmpty(),
                    pillar = c.getString(c.getColumnIndexOrThrow("pillar")).orEmpty(),
                    contactInfo = c.getString(c.getColumnIndexOrThrow("contact_info")).orEmpty(),
                )
            }
        }
        return list
    }

    fun getMadinahApps(): List<MadinahAppItem> {
        val list = mutableListOf<MadinahAppItem>()
        getDb().rawQuery("SELECT * FROM madinah_apps", null).use { c ->
            while (c.moveToNext()) {
                val vAr = runCatching { json.decodeFromString<List<AppVideo>>(c.getString(c.getColumnIndexOrThrow("videos_ar_json")).orEmpty()) }.getOrDefault(emptyList())
                val vEn = runCatching { json.decodeFromString<List<AppVideo>>(c.getString(c.getColumnIndexOrThrow("videos_en_json")).orEmpty()) }.getOrDefault(emptyList())
                list += MadinahAppItem(
                    slug = c.getString(c.getColumnIndexOrThrow("slug")).orEmpty(),
                    nameAr = c.getString(c.getColumnIndexOrThrow("name_ar")).orEmpty(),
                    nameEn = c.getString(c.getColumnIndexOrThrow("name_en")).orEmpty(),
                    videosAr = vAr,
                    videosEn = vEn,
                )
            }
        }
        return list
    }

    fun getFavoriteSlugs(): Set<String> {
        val set = linkedSetOf<String>()
        getDb().rawQuery("SELECT place_slug FROM favorites ORDER BY created_at DESC", null).use { c ->
            while (c.moveToNext()) set += c.getString(0).orEmpty()
        }
        return set
    }

    fun toggleFavorite(slug: String): Set<String> {
        val database = getDb()
        val exists = database.rawQuery("SELECT 1 FROM favorites WHERE place_slug = ? LIMIT 1", arrayOf(slug)).use { it.moveToFirst() }
        if (exists) {
            database.delete("favorites", "place_slug = ?", arrayOf(slug))
        } else {
            val cv = ContentValues().apply {
                put("place_slug", slug)
                put("created_at", System.currentTimeMillis())
            }
            database.insertWithOnConflict("favorites", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
        }
        return getFavoriteSlugs()
    }

    fun addOutboxItem(kind: String, payloadJson: String): Long {
        val cv = ContentValues().apply {
            put("kind", kind)
            put("payload_json", payloadJson)
            put("created_at", System.currentTimeMillis())
            put("status", "pending")
        }
        return getDb().insert("offline_outbox", null, cv)
    }

    fun getPendingOutbox(): List<OutboxItem> {
        val list = mutableListOf<OutboxItem>()
        getDb().rawQuery("SELECT id, kind, payload_json, created_at, status FROM offline_outbox WHERE status = 'pending' ORDER BY created_at ASC", null).use { c ->
            while (c.moveToNext()) {
                list += OutboxItem(c.getLong(0), c.getString(1), c.getString(2), c.getLong(3), c.getString(4))
            }
        }
        return list
    }

    fun markOutboxDone(id: Long) {
        val cv = ContentValues().apply { put("status", "synced") }
        getDb().update("offline_outbox", cv, "id = ?", arrayOf(id.toString()))
    }

    fun getCachedTranslation(cacheKey: String): String? {
        getDb().rawQuery("SELECT translated FROM translations_cache WHERE cache_key = ? LIMIT 1", arrayOf(cacheKey)).use { c ->
            return if (c.moveToFirst()) c.getString(0) else null
        }
    }

    fun saveTranslation(cacheKey: String, lang: String, translated: String) {
        val cv = ContentValues().apply {
            put("cache_key", cacheKey)
            put("lang", lang)
            put("translated", translated)
            put("updated_at", System.currentTimeMillis())
        }
        getDb().insertWithOnConflict("translations_cache", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
    }

    private fun Cursor.getDoubleOrNull(col: String): Double? {
        val idx = getColumnIndexOrThrow(col)
        return if (isNull(idx)) null else getDouble(idx)
    }

    private fun Cursor.getIntOrNull(col: String): Int? {
        val idx = getColumnIndexOrThrow(col)
        return if (isNull(idx)) null else getInt(idx)
    }

    private fun cursorToPlace(c: Cursor): Place {
        val imgs = runCatching { json.decodeFromString<List<PlaceImage>>(c.getString(c.getColumnIndexOrThrow("images_json")).orEmpty()) }.getOrDefault(emptyList())
        val feats = runCatching { json.decodeFromString<List<PlaceFeature>>(c.getString(c.getColumnIndexOrThrow("features_json")).orEmpty()) }.getOrDefault(emptyList())
        val menu = runCatching { json.decodeFromString<List<PlaceMenuItem>>(c.getString(c.getColumnIndexOrThrow("menu_json")).orEmpty()) }.getOrDefault(emptyList())
        val videos = runCatching { json.decodeFromString<List<PlaceVideo>>(c.getString(c.getColumnIndexOrThrow("videos_json")).orEmpty()) }.getOrDefault(emptyList())
        val reviews = runCatching { json.decodeFromString<List<PlaceReview>>(c.getString(c.getColumnIndexOrThrow("reviews_json")).orEmpty()) }.getOrDefault(emptyList())
        return Place(
            id = c.getLong(c.getColumnIndexOrThrow("id")),
            slug = c.getString(c.getColumnIndexOrThrow("slug")).orEmpty(),
            nameAr = c.getString(c.getColumnIndexOrThrow("name_ar")).orEmpty(),
            nameEn = c.getString(c.getColumnIndexOrThrow("name_en")).orEmpty(),
            descriptionAr = c.getString(c.getColumnIndexOrThrow("description_ar")).orEmpty(),
            descriptionEn = c.getString(c.getColumnIndexOrThrow("description_en")).orEmpty(),
            categorySlug = c.getString(c.getColumnIndexOrThrow("category_slug")).orEmpty(),
            categoryNameAr = c.getString(c.getColumnIndexOrThrow("category_name_ar")).orEmpty(),
            categoryNameEn = c.getString(c.getColumnIndexOrThrow("category_name_en")).orEmpty(),
            subcategorySlug = c.getString(c.getColumnIndexOrThrow("subcategory_slug")).orEmpty(),
            area = c.getString(c.getColumnIndexOrThrow("area")).orEmpty(),
            addressAr = c.getString(c.getColumnIndexOrThrow("address_ar")).orEmpty(),
            addressEn = c.getString(c.getColumnIndexOrThrow("address_en")).orEmpty(),
            latitude = c.getDoubleOrNull("latitude"),
            longitude = c.getDoubleOrNull("longitude"),
            phone = c.getString(c.getColumnIndexOrThrow("phone")).orEmpty(),
            websiteUrl = c.getString(c.getColumnIndexOrThrow("website_url")).orEmpty(),
            workingHoursAr = c.getString(c.getColumnIndexOrThrow("working_hours_ar")).orEmpty(),
            workingHoursEn = c.getString(c.getColumnIndexOrThrow("working_hours_en")).orEmpty(),
            openHour = c.getIntOrNull("open_hour"),
            closeHour = c.getIntOrNull("close_hour"),
            priceLevel = c.getString(c.getColumnIndexOrThrow("price_level")).orEmpty(),
            avgCostSar = c.getString(c.getColumnIndexOrThrow("avg_cost_sar")).orEmpty(),
            starRating = c.getDoubleOrNull("star_rating"),
            isFamilyFriendly = c.getInt(c.getColumnIndexOrThrow("is_family_friendly")) == 1,
            isFeatured = c.getInt(c.getColumnIndexOrThrow("is_featured")) == 1,
            isEditorialPick = c.getInt(c.getColumnIndexOrThrow("is_editorial_pick")) == 1,
            isRecommended = c.getInt(c.getColumnIndexOrThrow("is_recommended")) == 1,
            showOnHome = c.getInt(c.getColumnIndexOrThrow("show_on_home")) == 1,
            homeSection = c.getString(c.getColumnIndexOrThrow("home_section")).orEmpty(),
            homeOrder = c.getInt(c.getColumnIndexOrThrow("home_order")),
            visitCount = c.getInt(c.getColumnIndexOrThrow("visit_count")),
            avgRating = c.getDouble(c.getColumnIndexOrThrow("avg_rating")),
            reviewCount = c.getInt(c.getColumnIndexOrThrow("review_count")),
            distanceKm = c.getDouble(c.getColumnIndexOrThrow("distance_km")),
            imageMain = c.getString(c.getColumnIndexOrThrow("image_main")).orEmpty(),
            images = imgs,
            features = feats,
            menu = menu,
            videos = videos,
            reviews = reviews,
        )
    }
}
