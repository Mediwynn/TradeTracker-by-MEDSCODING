// SwiftUI provides the iOS app entry point; Capacitor supplies the web bridge.
import SwiftUI
import Capacitor

// @main tells iOS this structure is the first code run when the app launches.
@main
struct CapacitorApp: App {
    // Connect UIKit lifecycle callbacks to the AppDelegate below.
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    // Describe the app's main window and handle links that open the app.
    var body: some Scene {
        WindowGroup {
            // Host the shared web app and let it use the full screen.
            CapacitorView()
                .ignoresSafeArea()
                // Forward custom links, such as email sign-in callbacks, to Capacitor.
                .onOpenURL { url in
                    SceneDelegateProxy.shared.handle(openURL: url)
                }
                // Forward links opened from Safari or another app to Capacitor.
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}
