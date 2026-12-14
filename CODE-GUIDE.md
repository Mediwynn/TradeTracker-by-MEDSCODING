# Beginner's Guide to TradeTracker Code

This guide explains what the main code and JSON files do, how the app starts on each platform, and how the bundled data is shaped. Short comments are also placed beside important steps in the source files.

## What the app does

TradeTracker is a web app that can run in a browser, inside the desktop app, or inside a mobile app. The pages are HTML, their appearance is CSS, and JavaScript loads data and responds to clicks. There is no private server included in this repository.

The app tries to load public live feeds first. If a feed is unavailable, it can use the JSON snapshots in `data/`. Signed-out users see only records past the 150-day delay. Guest mode uses only a small selection of the bundled snapshots. These are display rules, not a way to make public data private.

## How the app starts

1. `index.html` describes the dashboard and loads its styles and JavaScript files.
2. `data-fetcher.js` checks access, requests live trade/news feeds, and falls back to local snapshots.
3. `app.js` puts the results into the dashboard, applies search and filters, and calculates charts.
4. `auth.js` controls the optional account dialog; `guest-mode.js` controls the limited guest view.
5. On desktop, `desktop/main.cjs` starts a local-only web server and opens the page in an Electron window.
6. On mobile, `scripts/build-mobile.mjs` copies the web files to `www/`; Capacitor packages that folder into Android or iOS.
7. GitHub Pages serves the same static web files for the hosted browser version.

## Common words used in code

- **Variable:** a named place to keep a value while the program runs.
- **Function:** a named set of steps that can be used again.
- **Parameter:** an input given to a function.
- **DOM:** the browser's in-memory representation of the HTML page; JavaScript uses it to find or change page elements.
- **Selector:** a pattern such as `#trade-rows` that tells the browser which element to find.
- **Event:** something the user or browser does, such as a click, page load, or key press.
- **Promise / `async` / `await`:** JavaScript's way to wait for work such as a network request without freezing the page.
- **Fallback:** an alternate value or file used when the preferred source is unavailable.
- **Origin:** a website identity made from its protocol, host, and port. Browser storage is kept separately for each origin.
- **Build output:** files generated from source code. The app can recreate these, so they are not normally committed.

## Source file map

| File | Plain-language purpose |
| --- | --- |
| `index.html` | Dashboard layout, navigation, trade table, charts, source links, and account dialog. |
| `news-list.html` | Layout and controls for searching and browsing news stories. |
| `news.html` | Layout for one selected news story. |
| `styles.css` | Colors, spacing, responsive layouts, charts, and light/dark themes. |
| `app.js` | Dashboard behavior: trade rows, search, filters, charts, risk summaries, tooltips, and refresh. |
| `data-fetcher.js` | Live-source requests, local snapshot fallback, date filtering, and data normalization. |
| `auth-config.js` | Public Supabase project URL/key and the hosted callback URL for email verification and password resets; never put a secret service-role key here. |
| `auth-state.js` | Supabase client setup and local-only test-session helpers. |
| `auth.js` | Account dialog, signup/sign-in/reset flows, and local UI-test login. |
| `guest-mode.js` | Guest-session storage and the banner that explains access limits. |
| `news-list.js` | News search, sorting, pagination, and list rendering. |
| `news-detail.js` | Loads and displays one selected news story. |
| `service-worker.js` | Caches the web app shell so it can still open when offline. Live sources bypass this cache. |
| `desktop/main.cjs` | Electron main process: local file server, desktop window, external links, and app lifecycle. |
| `desktop/preload.cjs` | Safely marks the page as running in the desktop app without exposing Node.js APIs. |
| `scripts/build-mobile.mjs` | Copies the web app and data snapshots into Capacitor's `www/` input folder. |
| `scripts/update-data.mjs` | The npm `update-data` script; downloads several feeds and writes snapshots. |
| `update-data.mjs` | The updater currently called by `.github/workflows/update-data.yml`. |
| `.github/workflows/update-data.yml` | Runs the root data updater on a schedule, on pushes to `main`, or manually. |
| `.github/workflows/deploy-pages.yml` | Publishes the site to GitHub Pages. |
| `update-data.yml` | A root-level workflow example; GitHub Actions only runs workflows stored in `.github/workflows/`. |
| `run-trade-tracker.bat` | Opens the local `index.html` in the default Windows browser. |
| `android/app/src/main/java/.../MainActivity.java` | Android entry screen that starts Capacitor's web view. |
| `android/app/src/main/AndroidManifest.xml` | Android app name, launcher activity, file provider, and internet permission. |
| `android/app/build.gradle` | Android app ID, SDK settings, and native library dependencies. |
| `android/build.gradle`, `android/variables.gradle`, `android/settings.gradle` | Shared Android build tools, versions, and module list. |
| `ios/App/App/App.swift`, `AppDelegate.swift`, `CapacitorView.swift`, `SceneDelegate.swift` | iOS app startup and the Capacitor view that hosts the web app. |
| `ios/App/App/Info.plist` | iOS display name, version placeholders, launch screen, and supported orientations. |
| `package.json` | Project scripts, dependencies, and desktop installer settings; see the JSON section below. |

The desktop server currently chooses an available port at each launch. Because browser storage is separated by origin (including port), saved theme or Supabase session data may not be reused on a later launch.

Comments are placed near the code they explain. Blank lines, braces, and text inside long HTML/JavaScript strings are left uncommented where inserting a comment would change the displayed text or break the file.

## JSON files and what their fields mean

JSON is a strict data format: it does **not** allow comments. Adding `//` or `/* ... */` inside a JSON file would stop tools from reading it. This section explains the important JSON files instead.

### Project and app configuration

- `package.json` tells npm and the build tools about the project:
  - `name`, `version`, and `description` identify this project and desktop release.
  - `main` names Electron's starting file.
  - `scripts` gives short names to commands such as `npm run desktop` and `npm run build:desktop`.
  - `dependencies` are packages needed by the project's build tools; `devDependencies` are development/packaging tools.
  - `overrides` forces a particular version of a nested package when needed.
  - `build` contains Electron Builder settings: product name, files to package, Windows icon, one-click installer, shortcuts, and app-data cleanup on uninstall.
- `package-lock.json` is generated by npm. It records exact dependency versions so another computer can reproduce the install with `npm ci`; do not edit it by hand.
- `capacitor.config.json` gives Capacitor the unique app ID, display name, and web folder (`www`).
- `manifest.webmanifest` gives browsers the installed web-app name, start page, standalone display mode, colors, and icon.
- Android and iOS copies of `capacitor.config.json` are generated copies used by their native projects. Change the root config, then run Capacitor sync rather than editing the copies.
- `android/app/src/main/assets/capacitor.plugins.json` lists native plugins for Capacitor. It is generated and currently empty because no native plugins are registered.
- iOS `Assets.xcassets/**/Contents.json` files tell Xcode which image files are app icons or splash screens and what display scale each image uses.

### Snapshot data

- `data/metadata.json` describes when snapshots were made (`generatedAt`), their coverage dates, record counts, and source URLs.
- `data/trades.json` is a list of trade records. Each object uses:
  - `official`: official's displayed name.
  - `party`, `state`, and `employment`: political party, state abbreviation, and current/former status.
  - `ticker` and `asset`: market symbol and asset description.
  - `type`: `Purchase` or `Sale`.
  - `range`: the source's reported value range; `amount` is a numeric estimate used for totals.
  - `transactionDate` and `disclosureDate`: when the trade happened and when it was filed.
  - `status`, `initials`, and `sourceUrl`: display label, table avatar text, and original filing link.
- `data/news.json` is a list of news records. `id` identifies a story; `source`, `date`, `category`, and `relevance` drive labels and sorting; `title`, `summary`, and `originalUrl` are the displayed content and link.
- These snapshot files are generated data, not program code. Update them with the data updater instead of adding comments or hand-editing individual records.

## Native project files that are generated

Capacitor and Xcode create some files from configuration. Comments added to generated files may be erased the next time those tools run, so edit their source settings instead:

- `www/` and the `public/` copies inside Android/iOS are build/sync output. Edit the root web files, then run the build or sync command.
- `android/app/capacitor.build.gradle` and `android/capacitor.settings.gradle` contain a `DO NOT EDIT` notice and are regenerated by Capacitor.
- `android/capacitor-cordova-android-plugins/`, Android's Cordova `config.xml`, and iOS's Cordova `config.xml` are generated bridge/plugin support files.
- `android/gradlew`, `android/gradlew.bat`, and `android/gradle/wrapper/` are the Gradle wrapper that downloads/starts the correct Gradle version.
- `ios/App/App.xcodeproj/` and `ios/App/CapApp-SPM/Package.swift` are managed by Xcode/Capacitor. The package file explicitly says not to modify it.
- Android launcher XML and image files, iOS splash/icon catalogs, and test examples are scaffolding/assets rather than the main app logic.
- `node_modules/` contains third-party packages. Never add explanatory comments to dependencies.

## Useful commands

- `npm ci` installs the exact packages recorded in `package-lock.json`.
- `npm run desktop` starts the app in its own Electron window.
- `npm run build:desktop` creates a Windows installer in `dist/desktop/`.
- `npm run build:mobile` copies the web assets into `www/`.
- `npm run cap:sync` builds those assets and syncs them into the Android project.
- `npm run cap:sync:all` builds the assets and syncs all available Capacitor platforms.
- `npm run update-data` runs the multi-feed updater in `scripts/`.

The `dist/`, `www/`, and `node_modules/` folders are generated or installed locally and are intentionally not part of a normal source commit.
Building the iOS app or syncing its native project requires macOS and Xcode; a Windows computer can still edit the shared web files.
