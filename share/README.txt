TradeTracker native test builds

Windows desktop:
  Run TradeTracker Setup 1.0.1.exe to install the native desktop app.
  The installer creates a desktop shortcut. Windows may show a security
  prompt because this test build is not code-signed.

Android:
  Transfer TradeTracker-Android-debug.apk to the phone and open it to install
  the native app. Android may ask you to allow installs from the app used to
  open the APK. This is a debug-signed test build, not a Play Store release.

The installer and APK package the native app; the app still requires an
internet connection for live feeds and account sign-in. This share folder
contains no source code or private account configuration.
