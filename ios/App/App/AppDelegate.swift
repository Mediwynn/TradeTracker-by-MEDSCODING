// UIKit provides lifecycle and orientation methods used by the Capacitor bridge.
import UIKit
import Capacitor

// AppDelegate connects iOS system events to the app's SwiftUI scene.
class AppDelegate: NSObject, UIApplicationDelegate {
    // Return true after iOS finishes launching; there is no extra launch work here.
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        return true
    }

    // Create a scene configuration and direct it to the project's SceneDelegate.
    func application(
        _ application: UIApplication,
        configurationForConnecting connectingSceneSession: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: nil, sessionRole: connectingSceneSession.role)
        configuration.delegateClass = SceneDelegate.self
        return configuration
    }

    // Allow Capacitor's proxy to choose which screen orientations are supported.
    func application(
        _ application: UIApplication,
        supportedInterfaceOrientationsFor window: UIWindow?
    ) -> UIInterfaceOrientationMask {
        ApplicationDelegateProxy.shared.application(application, supportedInterfaceOrientationsFor: window)
    }
}
