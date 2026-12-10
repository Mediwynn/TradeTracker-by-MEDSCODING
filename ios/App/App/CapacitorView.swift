// SwiftUI hosts a UIKit controller supplied by Capacitor.
import SwiftUI
import Capacitor

// This adapter lets a UIKit view controller appear inside a SwiftUI view tree.
public struct CapacitorView: UIViewControllerRepresentable {
    // Create the Capacitor bridge controller that displays the local web assets.
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        CAPBridgeViewController()
    }

    // There are no changing SwiftUI values to synchronize into the controller.
    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
