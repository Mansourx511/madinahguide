import Foundation
import CoreLocation
import SQLite3

private let SQLITE_TRANSIENT = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

final class TaibahDatabase {
    private var db: OpaquePointer?
    private let queue = DispatchQueue(label: "com.taibahguide.sqlite", qos: .userInitiated)
    private let decoder = JSONDecoder()

    init() { openDatabase() }

    deinit { if let db { sqlite3_close(db) } }

    private func openDatabase() {
        let fm = FileManager.default
        let support = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        try? fm.createDirectory(at: support, withIntermediateDirectories: true)
        let dest = support.appendingPathComponent("taibah_v30.db")

        if !fm.fileExists(atPath: dest.path),
           let bundled = Bundle.main.url(forResource: "taibah", withExtension: "db") {
            try? fm.copyItem(at: bundled, to: dest)
        }
        sqlite3_open_v2(dest.path, &db, SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE, nil)
    }

    private func colText(_ stmt: OpaquePointer?, _ idx: Int32) -> String {
        guard let c = sqlite3_column_text(stmt, idx) else { return "" }
        return String(cString: c)
    }

    private func colOptDouble(_ stmt: OpaquePointer?, _ idx: Int32) -> Double? {
        sqlite3_column_type(stmt, idx) == SQLITE_NULL ? nil : sqlite3_column_double(stmt, idx)
    }

    func getCategories() -> [Category] {
        queue.sync {
            var list: [Category] = []
            var stmt: OpaquePointer?
            let sql = "SELECT id, slug, name_ar, name_en, icon, marker_color, sort_order, place_count FROM categories ORDER BY sort_order ASC, id ASC"
            if sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK {
                while sqlite3_step(stmt) == SQLITE_ROW {
                    list.append(Category(
                        id: sqlite3_column_int64(stmt, 0),
                        slug: colText(stmt, 1),
                        nameAr: colText(stmt, 2),
                        nameEn: colText(stmt, 3),
                        icon: colText(stmt, 4),
                        markerColor: colText(stmt, 5),
                        sortOrder: Int(sqlite3_column_int(stmt, 6)),
                        placeCount: Int(sqlite3_column_int(stmt, 7))
                    ))
                }
            }
            sqlite3_finalize(stmt)
            return list
        }
    }

    func getAllPlaces() -> [Place] {
        queue.sync {
            var list: [Place] = []
            var stmt: OpaquePointer?
            let sql = """
            SELECT id, slug, name_ar, name_en, description_ar, description_en,
                   category_slug, category_name_ar, category_name_en, subcategory_slug,
                   area, address_ar, address_en, latitude, longitude, phone, website_url,
                   working_hours_ar, working_hours_en, avg_cost_sar,
                   is_featured, is_editorial_pick, is_recommended,
                   visit_count, avg_rating, review_count, distance_km,
                   image_main, images_json, features_json, videos_json, reviews_json
            FROM places ORDER BY home_order ASC, visit_count DESC, id ASC
            """
            if sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK {
                while sqlite3_step(stmt) == SQLITE_ROW {
                    let imgs = (try? decoder.decode([PlaceImage].self, from: Data(colText(stmt, 28).utf8))) ?? []
                    let feats = (try? decoder.decode([PlaceFeature].self, from: Data(colText(stmt, 29).utf8))) ?? []
                    let vids = (try? decoder.decode([PlaceVideo].self, from: Data(colText(stmt, 30).utf8))) ?? []
                    let revs = (try? decoder.decode([PlaceReview].self, from: Data(colText(stmt, 31).utf8))) ?? []
                    list.append(Place(
                        id: sqlite3_column_int64(stmt, 0),
                        slug: colText(stmt, 1),
                        nameAr: colText(stmt, 2),
                        nameEn: colText(stmt, 3),
                        descriptionAr: colText(stmt, 4),
                        descriptionEn: colText(stmt, 5),
                        categorySlug: colText(stmt, 6),
                        categoryNameAr: colText(stmt, 7),
                        categoryNameEn: colText(stmt, 8),
                        subcategorySlug: colText(stmt, 9),
                        area: colText(stmt, 10),
                        addressAr: colText(stmt, 11),
                        addressEn: colText(stmt, 12),
                        latitude: colOptDouble(stmt, 13),
                        longitude: colOptDouble(stmt, 14),
                        phone: colText(stmt, 15),
                        websiteUrl: colText(stmt, 16),
                        workingHoursAr: colText(stmt, 17),
                        workingHoursEn: colText(stmt, 18),
                        avgCostSar: colText(stmt, 19),
                        isFeatured: sqlite3_column_int(stmt, 20) == 1,
                        isEditorialPick: sqlite3_column_int(stmt, 21) == 1,
                        isRecommended: sqlite3_column_int(stmt, 22) == 1,
                        visitCount: Int(sqlite3_column_int(stmt, 23)),
                        avgRating: sqlite3_column_double(stmt, 24),
                        reviewCount: Int(sqlite3_column_int(stmt, 25)),
                        distanceKm: sqlite3_column_double(stmt, 26),
                        imageMain: colText(stmt, 27),
                        images: imgs,
                        features: feats,
                        videos: vids,
                        reviews: revs
                    ))
                }
            }
            sqlite3_finalize(stmt)
            return list
        }
    }

    func searchSlugsFts(_ query: String) -> Set<String> {
        queue.sync {
            var hits = Set<String>()
            let tokens = query.trimmingCharacters(in: .whitespacesAndNewlines)
                .components(separatedBy: .whitespaces)
                .filter { !$0.isEmpty }
                .map { "\($0.replacingOccurrences(of: "\"", with: ""))*" }
                .joined(separator: " ")
            guard !tokens.isEmpty else { return hits }
            var stmt: OpaquePointer?
            if sqlite3_prepare_v2(db, "SELECT slug FROM places_fts WHERE places_fts MATCH ? LIMIT 60", -1, &stmt, nil) == SQLITE_OK {
                sqlite3_bind_text(stmt, 1, tokens, -1, SQLITE_TRANSIENT)
                while sqlite3_step(stmt) == SQLITE_ROW { hits.insert(colText(stmt, 0)) }
            }
            sqlite3_finalize(stmt)
            return hits
        }
    }

    func getAllSubsites() -> [WalkableSubsite] {
        queue.sync {
            var list: [WalkableSubsite] = []
            var stmt: OpaquePointer?
            let sql = "SELECT id, parent_slug, scope, name_ar, name_en, summary_ar, summary_en, tip_ar, tip_en, latitude, longitude, walk_mins, distance_m FROM walkable_subsites ORDER BY walk_mins ASC"
            if sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK {
                while sqlite3_step(stmt) == SQLITE_ROW {
                    list.append(WalkableSubsite(
                        id: colText(stmt, 0), parentSlug: colText(stmt, 1), scope: colText(stmt, 2),
                        nameAr: colText(stmt, 3), nameEn: colText(stmt, 4),
                        summaryAr: colText(stmt, 5), summaryEn: colText(stmt, 6),
                        tipAr: colText(stmt, 7), tipEn: colText(stmt, 8),
                        latitude: sqlite3_column_double(stmt, 9), longitude: sqlite3_column_double(stmt, 10),
                        walkMins: Int(sqlite3_column_int(stmt, 11)), distanceM: Int(sqlite3_column_int(stmt, 12))
                    ))
                }
            }
            sqlite3_finalize(stmt)
            return list
        }
    }

    func getHealthFacilities() -> [HealthFacility] {
        queue.sync {
            var list: [HealthFacility] = []
            var stmt: OpaquePointer?
            let sql = "SELECT id, slug, sub_type, name_ar, name_en, description_ar, description_en, area, latitude, longitude, phone, working_hours_ar, working_hours_en, is_24_hours, has_emergency, image_url FROM health_facilities ORDER BY has_emergency DESC, is_24_hours DESC"
            if sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK {
                while sqlite3_step(stmt) == SQLITE_ROW {
                    list.append(HealthFacility(
                        id: sqlite3_column_int64(stmt, 0), slug: colText(stmt, 1), subType: colText(stmt, 2),
                        nameAr: colText(stmt, 3), nameEn: colText(stmt, 4),
                        descriptionAr: colText(stmt, 5), descriptionEn: colText(stmt, 6), area: colText(stmt, 7),
                        latitude: colOptDouble(stmt, 8), longitude: colOptDouble(stmt, 9), phone: colText(stmt, 10),
                        workingHoursAr: colText(stmt, 11), workingHoursEn: colText(stmt, 12),
                        is24Hours: sqlite3_column_int(stmt, 13) == 1, hasEmergency: sqlite3_column_int(stmt, 14) == 1,
                        imageUrl: colText(stmt, 15)
                    ))
                }
            }
            sqlite3_finalize(stmt)
            return list
        }
    }

    func getTransitRoutes() -> [TransitRoute] {
        queue.sync {
            var list: [TransitRoute] = []
            var stmt: OpaquePointer?
            let sql = "SELECT id, code, mode, color, name_ar, name_en, hours_ar, hours_en, fare_ar, fare_en, notes_ar, notes_en, stops_json FROM transit_routes"
            if sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK {
                while sqlite3_step(stmt) == SQLITE_ROW {
                    let stops = (try? decoder.decode([TransitStop].self, from: Data(colText(stmt, 12).utf8))) ?? []
                    list.append(TransitRoute(
                        id: colText(stmt, 0), code: colText(stmt, 1), mode: colText(stmt, 2), color: colText(stmt, 3),
                        nameAr: colText(stmt, 4), nameEn: colText(stmt, 5), hoursAr: colText(stmt, 6), hoursEn: colText(stmt, 7),
                        fareAr: colText(stmt, 8), fareEn: colText(stmt, 9), notesAr: colText(stmt, 10), notesEn: colText(stmt, 11),
                        stops: stops
                    ))
                }
            }
            sqlite3_finalize(stmt)
            return list
        }
    }

    func getAllOfflineRoutes() -> [(String, Double, Int, [CLLocationCoordinate2D])] {
        queue.sync {
            var out: [(String, Double, Int, [CLLocationCoordinate2D])] = []
            var stmt: OpaquePointer?
            if sqlite3_prepare_v2(db, "SELECT route_key, distance_m, duration_s, points_json FROM offline_routes", -1, &stmt, nil) == SQLITE_OK {
                while sqlite3_step(stmt) == SQLITE_ROW {
                    let k = colText(stmt, 0)
                    let km = sqlite3_column_double(stmt, 1) / 1000.0
                    let mins = max(1, Int((sqlite3_column_double(stmt, 2) / 60.0).rounded()))
                    let rawPts = (try? decoder.decode([[Double]].self, from: Data(colText(stmt, 3).utf8))) ?? []
                    let coords = rawPts.compactMap { $0.count >= 2 ? CLLocationCoordinate2D(latitude: $0[0], longitude: $0[1]) : nil }
                    out.append((k, km, mins, coords))
                }
            }
            sqlite3_finalize(stmt)
            return out
        }
    }

    func getFestivals() -> [Festival] {
        queue.sync {
            var list: [Festival] = []
            var stmt: OpaquePointer?
            if sqlite3_prepare_v2(db, "SELECT id, title, description, poster_url, starts_at, ends_at, location_name FROM festivals", -1, &stmt, nil) == SQLITE_OK {
                while sqlite3_step(stmt) == SQLITE_ROW {
                    list.append(Festival(
                        id: colText(stmt, 0), title: colText(stmt, 1), description: colText(stmt, 2),
                        posterUrl: colText(stmt, 3), startsAt: colText(stmt, 4), endsAt: colText(stmt, 5), locationName: colText(stmt, 6)
                    ))
                }
            }
            sqlite3_finalize(stmt)
            return list
        }
    }

    func getMadinahApps() -> [MadinahAppItem] {
        queue.sync {
            var list: [MadinahAppItem] = []
            var stmt: OpaquePointer?
            if sqlite3_prepare_v2(db, "SELECT slug, name_ar, name_en, videos_ar_json, videos_en_json FROM madinah_apps", -1, &stmt, nil) == SQLITE_OK {
                while sqlite3_step(stmt) == SQLITE_ROW {
                    let vAr = (try? decoder.decode([AppVideo].self, from: Data(colText(stmt, 3).utf8))) ?? []
                    let vEn = (try? decoder.decode([AppVideo].self, from: Data(colText(stmt, 4).utf8))) ?? []
                    list.append(MadinahAppItem(slug: colText(stmt, 0), nameAr: colText(stmt, 1), nameEn: colText(stmt, 2), videosAr: vAr, videosEn: vEn))
                }
            }
            sqlite3_finalize(stmt)
            return list
        }
    }

    func getFavoriteSlugs() -> Set<String> {
        queue.sync {
            var set = Set<String>()
            var stmt: OpaquePointer?
            if sqlite3_prepare_v2(db, "SELECT place_slug FROM favorites", -1, &stmt, nil) == SQLITE_OK {
                while sqlite3_step(stmt) == SQLITE_ROW { set.insert(colText(stmt, 0)) }
            }
            sqlite3_finalize(stmt)
            return set
        }
    }

    func toggleFavorite(_ slug: String) -> Set<String> {
        queue.sync {
            var exists = false
            var chk: OpaquePointer?
            if sqlite3_prepare_v2(db, "SELECT 1 FROM favorites WHERE place_slug = ? LIMIT 1", -1, &chk, nil) == SQLITE_OK {
                sqlite3_bind_text(chk, 1, slug, -1, SQLITE_TRANSIENT)
                exists = sqlite3_step(chk) == SQLITE_ROW
            }
            sqlite3_finalize(chk)

            var stmt: OpaquePointer?
            if exists {
                if sqlite3_prepare_v2(db, "DELETE FROM favorites WHERE place_slug = ?", -1, &stmt, nil) == SQLITE_OK {
                    sqlite3_bind_text(stmt, 1, slug, -1, SQLITE_TRANSIENT)
                    sqlite3_step(stmt)
                }
            } else {
                if sqlite3_prepare_v2(db, "INSERT OR REPLACE INTO favorites (place_slug, created_at) VALUES (?, ?)", -1, &stmt, nil) == SQLITE_OK {
                    sqlite3_bind_text(stmt, 1, slug, -1, SQLITE_TRANSIENT)
                    sqlite3_bind_int64(stmt, 2, Int64(Date().timeIntervalSince1970 * 1000))
                    sqlite3_step(stmt)
                }
            }
            sqlite3_finalize(stmt)
        }
        return getFavoriteSlugs()
    }

    func addOutbox(kind: String, payloadJson: String) {
        queue.sync {
            var stmt: OpaquePointer?
            if sqlite3_prepare_v2(db, "INSERT INTO offline_outbox (kind, payload_json, created_at, status) VALUES (?, ?, ?, 'pending')", -1, &stmt, nil) == SQLITE_OK {
                sqlite3_bind_text(stmt, 1, kind, -1, SQLITE_TRANSIENT)
                sqlite3_bind_text(stmt, 2, payloadJson, -1, SQLITE_TRANSIENT)
                sqlite3_bind_int64(stmt, 3, Int64(Date().timeIntervalSince1970 * 1000))
                sqlite3_step(stmt)
            }
            sqlite3_finalize(stmt)
        }
    }

    func getPendingOutbox() -> [OutboxItem] {
        queue.sync {
            var out: [OutboxItem] = []
            var stmt: OpaquePointer?
            if sqlite3_prepare_v2(db, "SELECT id, kind, payload_json, status FROM offline_outbox WHERE status = 'pending'", -1, &stmt, nil) == SQLITE_OK {
                while sqlite3_step(stmt) == SQLITE_ROW {
                    out.append(OutboxItem(id: sqlite3_column_int64(stmt, 0), kind: colText(stmt, 1), payloadJson: colText(stmt, 2), status: colText(stmt, 3)))
                }
            }
            sqlite3_finalize(stmt)
            return out
        }
    }

    func markOutboxDone(_ id: Int64) {
        queue.sync {
            var stmt: OpaquePointer?
            if sqlite3_prepare_v2(db, "UPDATE offline_outbox SET status = 'synced' WHERE id = ?", -1, &stmt, nil) == SQLITE_OK {
                sqlite3_bind_int64(stmt, 1, id)
                sqlite3_step(stmt)
            }
            sqlite3_finalize(stmt)
        }
    }

    func getCachedTranslation(_ key: String) -> String? {
        queue.sync {
            var stmt: OpaquePointer?
            var res: String?
            if sqlite3_prepare_v2(db, "SELECT translated FROM translations_cache WHERE cache_key = ? LIMIT 1", -1, &stmt, nil) == SQLITE_OK {
                sqlite3_bind_text(stmt, 1, key, -1, SQLITE_TRANSIENT)
                if sqlite3_step(stmt) == SQLITE_ROW { res = colText(stmt, 0) }
            }
            sqlite3_finalize(stmt)
            return res
        }
    }

    func saveTranslation(_ key: String, lang: String, translated: String) {
        queue.sync {
            var stmt: OpaquePointer?
            if sqlite3_prepare_v2(db, "INSERT OR REPLACE INTO translations_cache (cache_key, lang, translated, updated_at) VALUES (?, ?, ?, ?)", -1, &stmt, nil) == SQLITE_OK {
                sqlite3_bind_text(stmt, 1, key, -1, SQLITE_TRANSIENT)
                sqlite3_bind_text(stmt, 2, lang, -1, SQLITE_TRANSIENT)
                sqlite3_bind_text(stmt, 3, translated, -1, SQLITE_TRANSIENT)
                sqlite3_bind_int64(stmt, 4, Int64(Date().timeIntervalSince1970 * 1000))
                sqlite3_step(stmt)
            }
            sqlite3_finalize(stmt)
        }
    }
}
