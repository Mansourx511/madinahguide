import SwiftUI

@main
struct TaibahGuideApp: App {
    @StateObject private var store = TaibahStore()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(store)
                .environmentObject(store.l10n)
                .environment(\.layoutDirection, store.l10n.layoutDirection)
                .preferredColorScheme(colorScheme)
        }
    }

    private var colorScheme: ColorScheme? {
        switch store.themePref {
        case .system: return nil
        case .light: return .light
        case .dark: return .dark
        }
    }
}
