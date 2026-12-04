import SwiftUI
import UIKit

enum TaibahTheme {
    static let emeraldDeep = Color(red: 9/255, green: 39/255, blue: 29/255)
    static let emeraldPrimary = Color(red: 15/255, green: 61/255, blue: 46/255)
    static let goldPrimary = Color(red: 200/255, green: 162/255, blue: 74/255)

    static func font(_ size: CGFloat, bold: Bool = false) -> Font {
        Font.custom(bold ? "Tajawal-Bold" : "Tajawal-Regular", size: size)
    }

    static func haptic(_ style: UIImpactFeedbackGenerator.FeedbackStyle = .light) {
        UIImpactFeedbackGenerator(style: style).impactOccurred()
    }
}

enum AppThemePref: String, CaseIterable, Identifiable {
    var id: String { rawValue }
    case system, light, dark
}

struct OfflineAssetImage: View {
    let assetPath: String
    var maxWidth: CGFloat = 520

    var body: some View {
        if let ui = OfflineImageLoader.shared.load(assetPath: assetPath, maxPixelSize: maxWidth) {
            Image(uiImage: ui).resizable().scaledToFill()
        } else {
            Rectangle().fill(TaibahTheme.emeraldDeep.opacity(0.12))
        }
    }
}
