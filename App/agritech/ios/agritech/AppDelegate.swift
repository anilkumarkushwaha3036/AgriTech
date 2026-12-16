import UIKit

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
  // Razorpay resolves its presenting controller through the app delegate.
  var window: UIWindow?

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    true
  }
}
