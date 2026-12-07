import Foundation
import SwiftUI

@MainActor
final class LocalizationManager: ObservableObject {
    private let prefs = UserDefaults.standard
    private let db: TaibahDatabase
    private var memoryTr: [String: String] = [:]
    private var inflightKeys: Set<String> = []

    let supportedLanguages: [LanguageOption]
    private let areaEnMap: [String: String]

    @Published private(set) var selectedPref: String
    @Published private(set) var activeLang: String
    @Published private(set) var trRevision: Int = 0

    private var activeBundle: Bundle

    init(db: TaibahDatabase) {
        self.db = db
        if let url = Bundle.main.url(forResource: "languages", withExtension: "json"),
           let data = try? Data(contentsOf: url),
           let decoded = try? JSONDecoder().decode([LanguageOption].self, from: data) {
            self.supportedLanguages = decoded
        } else {
            self.supportedLanguages = [
                LanguageOption(code: "ar", bcp47: "ar", rtl: true, label: "🇸🇦 العربية", iosDir: "ar"),
                LanguageOption(code: "en", bcp47: "en", rtl: false, label: "🇬🇧 English", iosDir: "en"),
            ]
        }

        if let url = Bundle.main.url(forResource: "area_en", withExtension: "json"),
           let data = try? Data(contentsOf: url),
           let decoded = try? JSONDecoder().decode([String: String].self, from: data) {
            self.areaEnMap = decoded
        } else {
            self.areaEnMap = [:]
        }

        let saved = prefs.string(forKey: "mg_lang_pref_v1") ?? "auto"
        self.selectedPref = saved
        let resolved = LocalizationManager.resolveCode(pref: saved, supported: self.supportedLanguages)
        self.activeLang = resolved
        self.activeBundle = LocalizationManager.bundleFor(code: resolved, supported: self.supportedLanguages)
    }

    var isRtl: Bool {
        ["ar", "ur", "fa", "ps", "sd", "ug", "dv", "he", "yi", "ckb", "ku"].contains(activeLang)
    }

    var layoutDirection: LayoutDirection {
        isRtl ? .rightToLeft : .leftToRight
    }

    func formatDigits(_ input: String) -> String {
        let baseZero: UInt32?
        switch activeLang {
        case "ar": baseZero = 0x0660
        case "fa": baseZero = 0x06F0
        default: baseZero = nil
        }
        guard let zero = baseZero else { return input }
        var out = ""
        out.reserveCapacity(input.count)
        for scalar in input.unicodeScalars {
            if scalar.value >= 48 && scalar.value <= 57,
               let mapped = UnicodeScalar(zero + (scalar.value - 48)) {
                out.unicodeScalars.append(mapped)
            } else {
                out.unicodeScalars.append(scalar)
            }
        }
        return out
    }

    func setLanguage(_ pref: String) {
        prefs.set(pref, forKey: "mg_lang_pref_v1")
        selectedPref = pref
        let resolved = LocalizationManager.resolveCode(pref: pref, supported: supportedLanguages)
        activeLang = resolved
        activeBundle = LocalizationManager.bundleFor(code: resolved, supported: supportedLanguages)
    }

    private static func resolveCode(pref: String, supported: [LanguageOption]) -> String {
        if pref != "auto" {
            return supported.contains(where: { $0.code == pref }) ? pref : "en"
        }
        let sys = Locale.preferredLanguages.first ?? "ar"
        let lower = sys.lowercased()
        if lower.hasPrefix("zh") { return "zh" }
        let base = lower.split(whereSeparator: { $0 == "-" || $0 == "_" }).first.map(String.init) ?? "ar"
        let mapped = base == "in" ? "id" : (base == "iw" ? "he" : base)
        return supported.contains(where: { $0.code == mapped }) ? mapped : "en"
    }

    private static func bundleFor(code: String, supported: [LanguageOption]) -> Bundle {
        let dir = supported.first(where: { $0.code == code })?.iosDir ?? code
        if let path = Bundle.main.path(forResource: dir, ofType: "lproj"),
           let b = Bundle(path: path) { return b }
        if let path = Bundle.main.path(forResource: "ar", ofType: "lproj"),
           let b = Bundle(path: path) { return b }
        return Bundle.main
    }

    func s(_ key: String) -> String {
        activeBundle.localizedString(forKey: key, value: key, table: nil)
    }

    func pickLocalized(ar: String, en: String) -> String {
        if activeLang == "ar" { return ar.isEmpty ? en : ar }
        let base = en.isEmpty ? ar : en
        if activeLang == "en" || base.isEmpty { return base }
        return translateCachedOrEnqueue(base, targetLang: activeLang)
    }

    func translateArea(_ area: String) -> String {
        if area.isEmpty || activeLang == "ar" { return area }
        let enArea = areaEnMap[area] ?? area
        if activeLang == "en" { return enArea }
        return translateCachedOrEnqueue(enArea, targetLang: activeLang)
    }

    func categoryName(_ slug: String, fallbackAr: String, fallbackEn: String) -> String {
        let key = "cat_" + slug.replacingOccurrences(of: "-", with: "_")
        let res = activeBundle.localizedString(forKey: key, value: "", table: nil)
        if !res.isEmpty && res != key { return res }
        return pickLocalized(ar: fallbackAr, en: fallbackEn)
    }

    private func translateCachedOrEnqueue(_ text: String, targetLang: String) -> String {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed.count >= 2 else { return text }
        let cacheKey = "\(targetLang)::\(trimmed)"
        if let hit = memoryTr[cacheKey] { return hit }
        if let fromDb = db.getCachedTranslation(cacheKey) {
            memoryTr[cacheKey] = fromDb
            return fromDb
        }
        guard !inflightKeys.contains(cacheKey) else { return text }
        inflightKeys.insert(cacheKey)
        Task.detached(priority: .utility) { [weak self] in
            let tl = targetLang == "zh" ? "zh-CN" : targetLang
            if let q = trimmed.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed),
               let url = URL(string: "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=\(tl)&dt=t&q=\(q)") {
                var req = URLRequest(url: url)
                req.timeoutInterval = 3.5
                if let (data, resp) = try? await URLSession.shared.data(for: req),
                   (resp as? HTTPURLResponse)?.statusCode == 200,
                   let root = try? JSONSerialization.jsonObject(with: data) as? [Any],
                   let outer = root.first as? [[Any]] {
                    let translated = outer.compactMap { $0.first as? String }.joined()
                    if !translated.isEmpty && translated != trimmed {
                        await self?.storeRemoteTranslation(cacheKey: cacheKey, lang: targetLang, value: translated)
                        return
                    }
                }
            }
            await self?.clearInflight(cacheKey)
        }
        return text
    }

    private func storeRemoteTranslation(cacheKey: String, lang: String, value: String) {
        memoryTr[cacheKey] = value
        db.saveTranslation(cacheKey, lang: lang, translated: value)
        inflightKeys.remove(cacheKey)
        trRevision += 1
    }

    private func clearInflight(_ cacheKey: String) {
        inflightKeys.remove(cacheKey)
    }
}
