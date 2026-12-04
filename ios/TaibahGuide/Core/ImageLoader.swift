import Foundation
import UIKit
import ImageIO

final class OfflineImageLoader {
    static let shared = OfflineImageLoader()
    private let cache = NSCache<NSString, UIImage>()
    private init() { cache.countLimit = 80 }

    func load(assetPath: String, maxPixelSize: CGFloat = 520) -> UIImage? {
        let key = "\(assetPath)#\(Int(maxPixelSize))" as NSString
        if let hit = cache.object(forKey: key) { return hit }
        let clean = assetPath.trimmingCharacters(in: CharacterSet(charactersIn: "/ "))
        let url: URL? = {
            if !clean.isEmpty {
                let rel = clean.hasPrefix("images/") ? String(clean.dropFirst("images/".count)) : clean
                let parts = rel.split(separator: "/")
                let fileName = String(parts.last ?? "")
                let ext = (fileName as NSString).pathExtension
                let name = (fileName as NSString).deletingPathExtension
                let subdir = parts.count > 1 ? "images/" + parts.dropLast().joined(separator: "/") : "images"
                if let u = Bundle.main.url(forResource: name, withExtension: ext, subdirectory: subdir) { return u }
            }
            return Bundle.main.url(forResource: "hero-madinah-sm", withExtension: "webp", subdirectory: "images")
        }()
        guard let url, let src = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        let opts: [CFString: Any] = [
            kCGImageSourceThumbnailMaxPixelSize: maxPixelSize,
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceShouldCacheImmediately: true,
        ]
        guard let cgImg = CGImageSourceCreateThumbnailAtIndex(src, 0, opts as CFDictionary) else { return nil }
        let ui = UIImage(cgImage: cgImg)
        cache.setObject(ui, forKey: key)
        return ui
    }
}

final class FirestoreSyncManager {
    private let db: TaibahDatabase
    private let liveUrl = URL(string: "https://firestore.googleapis.com/v1/projects/madinah-guide-sa/databases/(default)/documents/mg_public/live")!
    private let outboxUrl = URL(string: "https://firestore.googleapis.com/v1/projects/madinah-guide-sa/databases/(default)/documents/mg_outbox")!

    init(db: TaibahDatabase) { self.db = db }

    func checkOnlineAndFlushOutbox() async -> Int {
        let pending = db.getPendingOutbox()
        var req = URLRequest(url: liveUrl); req.timeoutInterval = 3.0
        guard let (_, resp) = try? await URLSession.shared.data(for: req),
              (resp as? HTTPURLResponse)?.statusCode == 200 else { return 0 }
        var synced = 0
        for item in pending {
            var pReq = URLRequest(url: outboxUrl); pReq.httpMethod = "POST"; pReq.timeoutInterval = 4.0
            pReq.setValue("application/json; charset=utf-8", forHTTPHeaderField: "Content-Type")
            let body: [String: Any] = ["fields": ["kind": ["stringValue": item.kind], "payload": ["stringValue": item.payloadJson], "client": ["stringValue": "ios-native-v30"]]]
            pReq.httpBody = try? JSONSerialization.data(withJSONObject: body)
            if let (_, pResp) = try? await URLSession.shared.data(for: pReq),
               let code = (pResp as? HTTPURLResponse)?.statusCode, (200...299).contains(code) {
                db.markOutboxDone(item.id); synced += 1
            }
        }
        return synced
    }
}
