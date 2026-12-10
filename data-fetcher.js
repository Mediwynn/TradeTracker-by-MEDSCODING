/**
 * data-fetcher.js
 * Client-side data pipeline — fetches trade and news data directly from
 * public sources on every page load, on any device, with no server required.
 *
 * Strategy (each source tries in order):
 *   1. Live fetch from the original public source
 *   2. Fallback to the static data/ JSON committed to the repo
 *   3. Fallback to the hardcoded sample data in the calling script
 */

// These public URLs provide live information; no private server key is used.
const TRADE_SOURCE =
  "https://raw.githubusercontent.com/TattooedHead/house-stock-watcher-data/main/data/all_transactions.json";

// Each news entry identifies the feed, its display label, and the original RSS address.
const NEWS_FEEDS = [
  {
    id: "google-disclosures",
    source: "PUBLIC NEWS",
    url: "https://news.google.com/rss/search?q=congressional+stock+trades+OR+government+official+financial+disclosure&hl=en-US&gl=US&ceid=US:en",
  },
  {
    id: "sec-releases",
    source: "SEC",
    url: "https://www.sec.gov/news/pressreleases.rss",
  },
  {
    id: "white-house-news",
    source: "WHITE HOUSE",
    url: "https://www.whitehouse.gov/news/feed/",
  },
  {
    id: "google-deals",
    source: "PUBLIC NEWS",
    url: "https://news.google.com/rss/search?q=%22trade+deal%22+OR+%22deal+talks%22+OR+%22merger+offer%22+OR+%22acquisition+offer%22+OR+%22potential+deal%22&hl=en-US&gl=US&ceid=US:en",
  },
];
// rss2json.com converts RSS to JSON with CORS headers.
const NEWS_PROXY_PRIMARY = "https://api.rss2json.com/v1/api.json?rss_url=";
// allorigins.win wraps the original RSS XML in { contents: "..." }.
const NEWS_PROXY_FALLBACK = "https://api.allorigins.win/get?url=";

const DAYS = 365;
const SIGNED_OUT_DELAY_DAYS = 150;
const GUEST_TRADE_LIMIT = 10;
const GUEST_NEWS_LIMIT = 12;

// ─── helpers ────────────────────────────────────────────────────────────────

// Return the earliest date the public dashboard is willing to display.
function cutoffDate() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - DAYS);
  return d.toISOString().slice(0, 10);
}

// Calculate the date that is a chosen number of days before today.
function dateDaysAgo(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days - 1);
  return date.toISOString().slice(0, 10);
}

// Convert a common US date or date string into YYYY-MM-DD for safe comparisons.
function parseDisclosureDate(value) {
  const text = String(value || "").trim();
  const usDate = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (usDate) return `${usDate[3]}-${usDate[1].padStart(2, "0")}-${usDate[2].padStart(2, "0")}`;
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}

// Check the account and guest state before deciding which dates the user may see.
async function getDataAccess() {
  let authenticated = false;
  let localTest = false;
  try {
    // Dynamically load auth code so the dashboard still works without account setup.
    const { hasAuthenticatedSession, hasLocalAdminTestSession } = await import("./auth-state.js");
    authenticated = await hasAuthenticatedSession();
    localTest = hasLocalAdminTestSession();
  } catch (error) {
    // If account checking fails, log it and keep the safer delayed public view.
    console.error("[TradeTracker] Could not verify the account session; using delayed public data.", error);
  }
  // Return one object so every fetch and renderer applies the same access decisions.
  const guest = window.TradeTrackerGuest.isGuestMode();
  return {
    authenticated,
    localTest,
    guest,
    delayed: !authenticated,
    latestDate: authenticated ? new Date().toISOString().slice(0, 10) : dateDaysAgo(SIGNED_OUT_DELAY_DAYS),
  };
}

// Hide a transaction if its filing date falls outside the user's allowed date window.
function isTradeVisible(trade, access) {
  if (!access.delayed) return true;
  const disclosureDate = parseDisclosureDate(trade.disclosureDate || trade.disclosure_date);
  return Boolean(disclosureDate && disclosureDate <= access.latestDate);
}

// Keep only the trade records that pass the access-window check.
function filterTradesByAccess(trades, access) {
  return trades.filter((trade) => isTradeVisible(trade, access));
}

// Apply the same publication-date limit to news stories.
function filterNewsByAccess(news, access) {
  if (!access.delayed) return news;
  return news.filter((item) => item.date && item.date <= access.latestDate);
}

// Normalize date values through the same parser used for trade records.
function dateOnly(value) {
  return parseDisclosureDate(value);
}

// Make a person's initials for the compact table avatar.
function initials(name) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

// Strip XML tags and CDATA wrappers so feed text can be displayed as plain text.
function escapeXml(value) {
  return String(value || "")
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

// Read the fields needed by the app from each RSS <item> block.
function parseXmlItems(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const item = m[1];
    const read = (tag) =>
      escapeXml(
        item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`))?.[1]
      );
    return {
      title: read("title"),
      link: read("link"),
      description: read("description"),
      pubDate: read("pubDate"),
    };
  });
}

// Assign a broad topic label by looking for simple keywords in the story text.
function categoryFor(text) {
  const v = text.toLowerCase();
  if (v.includes("ethic") || v.includes("disclosure") || v.includes("filing"))
    return "Government";
  if (
    v.includes("policy") ||
    v.includes("congress") ||
    v.includes("senate") ||
    v.includes("house")
  )
    return "Policy & markets";
  return "Markets";
}

// RSS titles often end in " - Publisher"; use that name when available.
function sourceFor(title, fallback) {
  const match = title.match(/ - ([^-]+)$/);
  return match ? match[1].trim().toUpperCase() : fallback;
}

// ─── trades ─────────────────────────────────────────────────────────────────

/**
 * Fetch and normalise trades from the live source.
 * Returns { trades: [...], source: "live" | "cached" | "sample" }
 */
async function fetchTrades() {
  const cutoff = cutoffDate();
  const access = await getDataAccess();
  if (access.guest) {
    try {
      // Guest mode reads only the bundled snapshot and caps how many records it returns.
      const [tradeResponse, metadata] = await Promise.all([
        fetch("data/trades.json", { cache: "no-store" }),
        fetchSnapshotMetadata(),
      ]);
      if (!tradeResponse.ok) throw new Error(`Cached trades returned ${tradeResponse.status}`);
      const cachedTrades = await tradeResponse.json();
      return {
        trades: filterTradesByAccess(cachedTrades, access)
          .sort((a, b) => String(b.transactionDate).localeCompare(String(a.transactionDate)))
          .slice(0, GUEST_TRADE_LIMIT),
        source: "guest",
        limited: true,
        access,
        snapshotAt: metadata?.generatedAt || null,
        fetchedAt: new Date().toISOString(),
      };
    } catch (err) {
      // Guest access has no live fallback, so report an empty limited snapshot.
      console.error("[TradeTracker] Guest trade snapshot is unavailable.", err);
      return { trades: [], source: "guest", limited: true, access, snapshotAt: null, fetchedAt: new Date().toISOString() };
    }
  }

  // 1. Try live source
  try {
    const res = await fetch(TRADE_SOURCE, { cache: "no-store" });
    if (!res.ok) throw new Error(`Source returned ${res.status}`);
    const raw = await res.json();
    const trades = normaliseTrades(raw, cutoff, access);
    if (trades.length > 0) return { trades, source: "live", access, fetchedAt: new Date().toISOString() };
  } catch (err) {
    // Continue to the repository snapshot if the public live feed is unavailable.
    console.warn("[TradeTracker] Live trade fetch failed, trying cache.", err.message);
  }

  // 2. Try static fallback in repo
  try {
    const res = await fetch("data/trades.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`Cache returned ${res.status}`);
    const trades = filterTradesByAccess(await res.json(), access);
    return { trades, source: "cached", access, fetchedAt: new Date().toISOString() };
  } catch (err) {
    // The calling page will use its own sample data if both sources fail.
    console.warn("[TradeTracker] Cached trade file unavailable.", err.message);
  }

  // 3. Caller provides sample data
  return { trades: null, source: "sample", access, fetchedAt: new Date().toISOString() };
}

function normaliseTrades(raw, cutoff, access) {
  // Use UTC dates so records are compared consistently in different time zones.
  const today = new Date().toISOString().slice(0, 10);
  return raw
    .map((item) => {
      // Drop malformed, old, future, or access-restricted transactions.
      const txDate = dateOnly(item.transaction_date || item.transactionDate);
      if (!txDate || txDate < cutoff || txDate > today) return null; // reject missing, too old, or future-dated
      const disclosureDate = parseDisclosureDate(item.disclosure_date || item.disclosureDate);
      if (access.delayed && (!disclosureDate || disclosureDate > access.latestDate)) return null;

      // Upstream feeds use different names; map them into one app-friendly shape.
      const official =
        item.representative || item.member || item.owner || "Unknown official";
      const type = String(
        item.type || item.transaction_type || ""
      ).toLowerCase().includes("sale")
        ? "Sale"
        : "Purchase";
      const amount = Number(item.amount_mid || item.amount || 0);
      const state =
        String(item.district || "").match(/^[A-Z]{2}/)?.[0] || "";

      return {
        official,
        party: item.party || "Unknown",
        state,
        employment: "current",
        ticker: item.ticker || item.asset_description || "—",
        asset:
          item.asset_description || item.asset || item.ticker || "Unspecified asset",
        type,
        range: item.amount || "Not reported",
        amount,
        transactionDate: txDate,
        disclosureDate,
        status: "Verified",
        initials: initials(official),
        sourceUrl:
          item.source_url ||
          "https://disclosures-clerk.house.gov/FinancialDisclosure",
      };
    })
    .filter(Boolean);
}

// ─── news ────────────────────────────────────────────────────────────────────

/**
 * Fetch and combine news from live RSS sources via CORS proxies.
 * Returns { news: [...], source: "live" | "cached" | "sample" }
 */
async function fetchNews() {
  const cutoff = cutoffDate();
  const access = await getDataAccess();
  if (access.guest) {
    try {
      // Guest mode sees only the cached news snapshot and a small fixed number of stories.
      const [newsResponse, metadata] = await Promise.all([
        fetch("data/news.json", { cache: "no-store" }),
        fetchSnapshotMetadata(),
      ]);
      if (!newsResponse.ok) throw new Error(`Cached news returned ${newsResponse.status}`);
      const cachedNews = await newsResponse.json();
      return {
        news: filterNewsByAccess(cachedNews, access)
          .sort((a, b) => String(b.date).localeCompare(String(a.date)))
          .slice(0, GUEST_NEWS_LIMIT),
        source: "guest",
        limited: true,
        access,
        snapshotAt: metadata?.generatedAt || null,
        fetchedAt: new Date().toISOString(),
      };
    } catch (err) {
      // Keep guest mode limited even when its bundled news file cannot be read.
      console.error("[TradeTracker] Guest news snapshot is unavailable.", err);
      return { news: [], source: "guest", limited: true, access, snapshotAt: null, fetchedAt: new Date().toISOString() };
    }
  }
  const feedResults = await Promise.all(NEWS_FEEDS.map(async (feed) => {
    try {
      // Each feed is independent, so one outage does not block the others.
      return await fetchNewsFeed(feed, cutoff, access);
    } catch (err) {
      console.warn(`[TradeTracker] ${feed.id} feed unavailable.`, err.message);
      return [];
    }
  }));
  const uniqueNews = new Map();
  // Remove duplicate stories by original URL, using title and date when no URL exists.
  feedResults.flat().forEach((item) => {
    const key = item.originalUrl || `${item.date}:${item.title.toLowerCase()}`;
    if (!uniqueNews.has(key)) uniqueNews.set(key, item);
  });
  const liveNews = [...uniqueNews.values()];

  // Supplement live feeds with previously gathered stories when available.
  try {
    const res = await fetch("data/news.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`Cache returned ${res.status}`);
    const cachedNews = filterNewsByAccess(await res.json(), access);
    const combined = new Map();
    [...liveNews, ...cachedNews].forEach((item) => {
      const key = item.originalUrl || `${item.date}:${item.title.toLowerCase()}`;
      if (!combined.has(key)) combined.set(key, item);
    });
    if (combined.size > 0) {
      return {
        news: [...combined.values()],
        source: liveNews.length > 0 ? "live" : "cached",
        access,
        fetchedAt: new Date().toISOString(),
      };
    }
  } catch (err) {
    if (liveNews.length === 0) {
      console.warn("[TradeTracker] Cached news file unavailable.", err.message);
    }
  }
  if (liveNews.length > 0) {
    return { news: liveNews, source: "live", access, fetchedAt: new Date().toISOString() };
  }

  // 3. Caller provides sample data
  return { news: null, source: "sample", access, fetchedAt: new Date().toISOString() };
}

async function fetchSnapshotMetadata() {
  try {
    // The metadata file supplies the timestamp shown beside cached snapshots.
    const response = await fetch("data/metadata.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`Snapshot metadata returned ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn("[TradeTracker] Snapshot date could not be loaded.", error);
    return null;
  }
}

async function fetchNewsFeed(feed, cutoff, access) {
  try {
    // First ask a service that converts RSS XML into browser-friendly JSON.
    const res = await fetch(`${NEWS_PROXY_PRIMARY}${encodeURIComponent(feed.url)}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`rss2json returned ${res.status}`);
    const json = await res.json();
    if (json.status !== "ok" || !Array.isArray(json.items)) throw new Error("rss2json bad response");
    return normaliseNews(json.items, cutoff, feed.source, feed.id, access);
  } catch (primaryError) {
    // If the first converter is down, ask the fallback proxy for the original XML.
    console.warn(`[TradeTracker] rss2json failed for ${feed.id}; trying allorigins.`, primaryError.message);
  }

  const res = await fetch(`${NEWS_PROXY_FALLBACK}${encodeURIComponent(feed.url)}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`allorigins returned ${res.status}`);
  const { contents } = await res.json();
  if (!contents) throw new Error("allorigins returned empty contents");
  return normaliseNews(parseXmlItems(contents), cutoff, feed.source, feed.id, access);
}

function normaliseNews(items, cutoff, fallbackSource, feedId, access) {
  return items
    .map((item, index) => {
      // Ignore stories with unreadable dates or dates outside the allowed window.
      const date = new Date(item.pubDate);
      if (Number.isNaN(date.getTime())) return null;
      const iso = date.toISOString().slice(0, 10);
      if (iso < cutoff || iso > access.latestDate) return null;
      return {
        id: `${feedId}-${date.getTime()}-${index}`,
        source: sourceFor(item.title || "", fallbackSource),
        date: iso,
        category: categoryFor(`${item.title || ""} ${item.description || ""}`),
        relevance: Math.max(1, 100 - index),
        title: (item.title || "").replace(/ - [^-]+$/, "").trim(),
        summary:
          item.description ||
          "Publicly available news related to government disclosures and markets.",
        originalUrl: item.link,
      };
    })
    .filter(Boolean);
}

// Expose the shared data functions to ordinary browser scripts on this page.
window.TradeTrackerData = { fetchTrades, fetchNews, filterTradesByAccess, filterNewsByAccess, getDataAccess };
