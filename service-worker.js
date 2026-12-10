// Change this name whenever the cached app files change; old versions are then removed.
const CACHE_NAME = "tradetracker-v13";
// These files make up the app's offline shell, including local fallback data.
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./guest-mode.js",
  "./auth-state.js",
  "./auth.js",
  "./auth-config.js",
  "./data-fetcher.js",
  "./data/trades.json",
  "./data/news.json",
  "./data/metadata.json",
  "./news.html",
  "./news-detail.js?v=4",
  "./news-list.html",
  "./news-list.js?v=7",
  "./manifest.webmanifest",
  "./app-icon.svg"
];

// These origins must always go directly to the network — never served from cache.
const BYPASS_ORIGINS = [
  "raw.githubusercontent.com",
  "api.allorigins.win",
  "api.rss2json.com",
  "news.google.com",
  "www.sec.gov",
  "www.whitehouse.gov",
  "esm.sh",
];

self.addEventListener("install", (event) => {
  // Cache the app shell before marking this worker active, then take control promptly.
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // Delete caches from older versions so stale app files are not reused.
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  // Read the requested address so external live feeds can skip the offline cache.
  const requestUrl = new URL(event.request.url);

  // Always bypass cache for external live-data sources.
  if (
    BYPASS_ORIGINS.some((origin) => requestUrl.hostname === origin) ||
    requestUrl.hostname.endsWith(".supabase.co")
  ) {
    return;
  }

  // Network-first for everything: HTML, JS, CSS, JSON data.
  // Falls back to cache only when offline.
  // This ensures users always get the latest version on page load.
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (event.request.method === "GET" && response.ok) {
          // Save a successful response for offline use without delaying this page load.
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
