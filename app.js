// Small, clearly labeled fallback records keep the dashboard usable if all sources fail.
// Each record uses the same fields as a normalized row returned by data-fetcher.js.
const sampleTrades = [
  { official: "Maya Chen", party: "Democrat", state: "CA", employment: "current", ticker: "NVDA", asset: "NVIDIA Corp.", type: "Purchase", range: "$15,001 – $50,000", amount: 32500, transactionDate: "2026-09-12", disclosureDate: "Sep 14, 2026", status: "Verified", initials: "MC" },
  { official: "Thomas Reed", party: "Republican", state: "OH", employment: "current", ticker: "LMT", asset: "Lockheed Martin", type: "Purchase", range: "$1,001 – $15,000", amount: 8000, transactionDate: "2026-09-11", disclosureDate: "Sep 13, 2026", status: "Verified", initials: "TR" },
  { official: "Elena Martinez", party: "Democrat", state: "NY", employment: "former", ticker: "MSFT", asset: "Microsoft Corp.", type: "Sale", range: "$50,001 – $100,000", amount: 75000, transactionDate: "2026-09-10", disclosureDate: "Sep 13, 2026", status: "Under review", initials: "EM" },
  { official: "James Whitfield", party: "Republican", state: "TX", employment: "current", ticker: "XOM", asset: "Exxon Mobil", type: "Sale", range: "$15,001 – $50,000", amount: 32500, transactionDate: "2026-09-10", disclosureDate: "Sep 12, 2026", status: "Verified", initials: "JW" },
  { official: "Priya Shah", party: "Democrat", state: "IL", employment: "current", ticker: "AMD", asset: "Advanced Micro Devices", type: "Purchase", range: "$1,001 – $15,000", amount: 8000, transactionDate: "2026-09-09", disclosureDate: "Sep 12, 2026", status: "Verified", initials: "PS" },
  { official: "Robert Hayes", party: "Republican", state: "FL", employment: "former", ticker: "JPM", asset: "JPMorgan Chase", type: "Purchase", range: "$50,001 – $100,000", amount: 75000, transactionDate: "2026-09-08", disclosureDate: "Sep 11, 2026", status: "Verified", initials: "RH" },
  { official: "Alicia Brooks", party: "Democrat", state: "MA", employment: "current", ticker: "GOOGL", asset: "Alphabet Inc.", type: "Sale", range: "$1,001 – $15,000", amount: 8000, transactionDate: "2026-09-08", disclosureDate: "Sep 10, 2026", status: "Verified", initials: "AB" },
  { official: "Daniel Kim", party: "Republican", state: "GA", employment: "current", ticker: "RTX", asset: "RTX Corporation", type: "Purchase", range: "$15,001 – $50,000", amount: 32500, transactionDate: "2026-09-07", disclosureDate: "Sep 10, 2026", status: "Under review", initials: "DK" },
  { official: "Sofia Patel", party: "Democrat", state: "WA", employment: "current", ticker: "AMZN", asset: "Amazon.com Inc.", type: "Purchase", range: "$1,001 – $15,000", amount: 8000, transactionDate: "2026-09-06", disclosureDate: "Sep 09, 2026", status: "Verified", initials: "SP" },
  { official: "Marcus Bell", party: "Republican", state: "NC", employment: "former", ticker: "META", asset: "Meta Platforms", type: "Sale", range: "$15,001 – $50,000", amount: 32500, transactionDate: "2026-09-05", disclosureDate: "Sep 08, 2026", status: "Verified", initials: "MB" },
  { official: "Grace Wilson", party: "Democrat", state: "OR", employment: "current", ticker: "AAPL", asset: "Apple Inc.", type: "Purchase", range: "$50,001 – $100,000", amount: 75000, transactionDate: "2026-09-04", disclosureDate: "Sep 07, 2026", status: "Verified", initials: "GW" },
  { official: "Victor Ortiz", party: "Republican", state: "AZ", employment: "current", ticker: "CVX", asset: "Chevron Corporation", type: "Sale", range: "$1,001 – $15,000", amount: 8000, transactionDate: "2026-09-03", disclosureDate: "Sep 06, 2026", status: "Under review", initials: "VO" },
  { official: "Hannah Lee", party: "Democrat", state: "VA", employment: "current", ticker: "TSLA", asset: "Tesla Inc.", type: "Purchase", range: "$15,001 – $50,000", amount: 32500, transactionDate: "2026-09-02", disclosureDate: "Sep 05, 2026", status: "Verified", initials: "HL" },
  { official: "Andrew Foster", party: "Republican", state: "PA", employment: "former", ticker: "JPM", asset: "JPMorgan Chase", type: "Sale", range: "$50,001 – $100,000", amount: 75000, transactionDate: "2026-09-01", disclosureDate: "Sep 04, 2026", status: "Verified", initials: "AF" },
  { official: "Nora Green", party: "Democrat", state: "CO", employment: "current", ticker: "CRM", asset: "Salesforce", type: "Purchase", range: "$1,001 – $15,000", amount: 8000, transactionDate: "2026-08-31", disclosureDate: "Sep 03, 2026", status: "Verified", initials: "NG" },
  { official: "Samuel Price", party: "Republican", state: "MI", employment: "current", ticker: "BA", asset: "Boeing Company", type: "Sale", range: "$15,001 – $50,000", amount: 32500, transactionDate: "2026-08-30", disclosureDate: "Sep 02, 2026", status: "Under review", initials: "SP" },
  { official: "Leah Turner", party: "Democrat", state: "MN", employment: "former", ticker: "V", asset: "Visa Inc.", type: "Purchase", range: "$50,001 – $100,000", amount: 75000, transactionDate: "2026-08-29", disclosureDate: "Sep 01, 2026", status: "Verified", initials: "LT" },
  { official: "Caleb Morgan", party: "Republican", state: "TN", employment: "current", ticker: "JNJ", asset: "Johnson & Johnson", type: "Purchase", range: "$1,001 – $15,000", amount: 8000, transactionDate: "2026-08-28", disclosureDate: "Aug 31, 2026", status: "Verified", initials: "CM" },
  { official: "Isabel Rivera", party: "Democrat", state: "NJ", employment: "current", ticker: "NFLX", asset: "Netflix Inc.", type: "Sale", range: "$15,001 – $50,000", amount: 32500, transactionDate: "2026-08-27", disclosureDate: "Aug 30, 2026", status: "Verified", initials: "IR" }
];

// These variables hold the data and view state while this page remains open.
let trades = [];
let lastFetchTime = Date.now();
// Cache the page elements once so later functions can update them efficiently.
const rowContainer = document.querySelector("#trade-rows");
const searchInput = document.querySelector("#search-input");
const typeFilter = document.querySelector("#type-filter");
const partyFilter = document.querySelector("#party-filter");
const employmentFilter = document.querySelector("#employment-filter");
const emptyState = document.querySelector("#empty-state");
const recordCount = document.querySelector("#record-count");
const showingCount = document.querySelector("#showing-count");
let sortDirection = 1;
let sortKey = "transactionDate";
const tradePageSize = 10;
let tradePage = 1;

// Load trade data, choose a safe fallback, then refresh every dashboard section.
async function loadTrades() {
  lastFetchTime = Date.now();
  // The data module handles live data, cached snapshots, guest limits, and access delays.
  const { fetchTrades } = window.TradeTrackerData;
  const { trades: liveTrades, source, fetchedAt, snapshotAt, access } = await fetchTrades();

  // Use normalized records when available; otherwise use the sample only when access allows.
  if (liveTrades !== null) {
    trades = liveTrades;
    if (source === "cached") {
      notify("Showing cached trade data — live source temporarily unavailable.");
    }
  } else {
    trades = window.TradeTrackerData.filterTradesByAccess(sampleTrades, access);
    notify(access.delayed
      ? "Trade data is unavailable; no recent sample data is shown to signed-out users."
      : "Live trade data is unavailable; showing the bundled sample.");
  }

  // Tell the user whether these records are live, cached, delayed, or guest-limited.
  const liveStatus = document.querySelector(".live-status");
  if (liveStatus && fetchedAt) {
    const accessLabel = access.localTest
      ? "Local test · current data"
      : access.authenticated
        ? "Signed in · current data"
        : source === "guest"
          ? "Guest · 150-day delayed snapshot"
          : "Signed out · 150-day delay";
    const fetchTime = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(fetchedAt));
    // Find the latest real transaction date, ignoring future-dated bad source records.
    const today = new Date().toISOString().slice(0, 10);
    const latestDate = trades
      .map(t => t.transactionDate)
      .filter(d => d && d <= today)
      .sort()
      .at(-1);
    const dataAsOf = latestDate
      ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(latestDate + "T12:00:00"))
      : "—";
    liveStatus.innerHTML = `<i></i> ${accessLabel}<span class="live-status-date">${source === "guest" ? "Snapshot generated" : `Checked ${fetchTime}`} · Latest trade: ${dataAsOf}</span>`;
  }

  // Update the banner, metric cards, rows, risk cards, and related news.
  window.TradeTrackerGuest.renderGuestNotice(snapshotAt, access);
  updateDashboard();
  render();
  renderRiskAndDeals();
}

// Build one risk summary card from plain text supplied by the calculations below.
function riskCard(title, value, detail, level) {
  const label = level === "high" ? "Higher" : level === "moderate" ? "Moderate" : level === "low" ? "Lower" : "Limited data";
  const card = document.createElement("article");
  card.className = "risk-card";
  const heading = document.createElement("div");
  heading.className = "risk-card-heading";
  const headingTitle = document.createElement("h3");
  headingTitle.textContent = title;
  const badge = document.createElement("span");
  badge.className = `risk-label ${level || "unknown"}`;
  badge.textContent = label;
  heading.append(headingTitle, badge);
  const metric = document.createElement("strong");
  metric.textContent = value;
  const description = document.createElement("p");
  description.textContent = detail;
  card.append(heading, metric, description);
  return card;
}

// Convert a date string to a Date object, or return null when it is missing or invalid.
function parsedDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Turn a numeric measurement into a simple label used by the risk-card color.
function riskLevel(value, moderateAt, highAt) {
  if (value === null) return "unknown";
  return value >= highAt ? "high" : value >= moderateAt ? "moderate" : "low";
}

// Calculate disclosure-quality summaries and show reports related to possible deals.
async function renderRiskAndDeals() {
  // Count occurrences of each usable ticker so concentration can be measured.
  const riskMetrics = document.querySelector("#risk-metrics");
  const tradeCount = trades.length;
  const assetCounts = new Map();
  trades.forEach((trade) => {
    const asset = String(trade.ticker || "").trim();
    if (asset && asset !== "—") assetCounts.set(asset, (assetCounts.get(asset) || 0) + 1);
  });
  const topAssetCount = Math.max(0, ...assetCounts.values());
  const concentration = tradeCount ? Math.round((topAssetCount / tradeCount) * 100) : null;

  // Compare each transaction date with its filing date to measure reporting delays.
  const delays = trades.map((trade) => {
    const transactionDate = parsedDate(trade.transactionDate);
    const disclosureDate = parsedDate(trade.disclosureDate);
    if (!transactionDate || !disclosureDate) return null;
    const days = Math.floor((disclosureDate - transactionDate) / 86400000);
    return days >= 0 ? days : null;
  }).filter((days) => days !== null).sort((a, b) => a - b);
  const medianDelay = delays.length
    ? delays[Math.floor(delays.length / 2)]
    : null;
  const identifiedAssets = trades.filter((trade) => trade.ticker && trade.ticker !== "—").length;
  const missingAssetShare = tradeCount
    ? Math.round(((tradeCount - identifiedAssets) / tradeCount) * 100)
    : null;
  const topAsset = [...assetCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

  // Replace old risk cards with cards built from the current set of trades.
  riskMetrics.replaceChildren(
    riskCard(
      "Trade-count concentration",
      concentration === null ? "No records" : `${concentration}%`,
      topAsset ? `${topAssetCount} of ${tradeCount} loaded records reference ${topAsset}.` : "No asset concentration can be calculated yet.",
      riskLevel(concentration, 25, 40)
    ),
    riskCard(
      "Median reporting lag",
      medianDelay === null ? "Not available" : `${medianDelay} days`,
      delays.length ? `Calculated from ${delays.length} records with both transaction and filing dates.` : "Filing and transaction dates are not available together.",
      riskLevel(medianDelay, 30, 60)
    ),
    riskCard(
      "Asset identification gap",
      missingAssetShare === null ? "No records" : `${missingAssetShare}%`,
      tradeCount ? `${tradeCount - identifiedAssets} of ${tradeCount} records lack a ticker or asset identifier.` : "No loaded records to assess.",
      riskLevel(missingAssetShare, 10, 25)
    )
  );

  // News items matching this text pattern are leads to verify, not confirmed deals.
  const dealContainer = document.querySelector("#deal-watch-list");
  dealContainer.replaceChildren();
  try {
    const { news } = await window.TradeTrackerData.fetchNews();
    renderNewsPreview(news || []);
    const dealPattern = /\b(trade deal|trade agreement|deal talks|merger|acquisition|takeover|buyout|offer|rumou?r|potential deal|pending deal)\b/i;
    // Keep only possible-deal headlines and show the five newest matching stories.
    const deals = (news || [])
      .filter((item) => dealPattern.test(`${item.title} ${item.summary}`))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5);

    if (deals.length === 0) {
      const emptyMessage = document.createElement("p");
      emptyMessage.className = "deal-empty";
      emptyMessage.textContent = "No recent deal-related reports matched the monitored feeds.";
      dealContainer.append(emptyMessage);
      return;
    }

    deals.forEach((item) => {
      // Build each card with safe text nodes, then link it only to an HTTPS source.
      const story = document.createElement("article");
      story.className = "deal-item";
      const heading = document.createElement("div");
      heading.className = "deal-meta";
      const source = document.createElement("span");
      source.textContent = `${item.source} · ${item.date}`;
      const status = document.createElement("span");
      status.className = "deal-status";
      status.textContent = "Unverified report";
      heading.append(source, status);

      const title = document.createElement("h3");
      title.textContent = item.title;
      const summary = document.createElement("p");
      summary.textContent = item.summary;
      story.append(heading, title, summary);
      try {
        const url = new URL(item.originalUrl);
        if (url.protocol === "https:") {
          const link = document.createElement("a");
          link.href = url.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.setAttribute("aria-label", `Read original report: ${item.title}`);
          link.append(story);
          dealContainer.append(link);
          return;
        }
      } catch {
        // Keep the report text visible when a feed provides no valid article URL.
      }
      dealContainer.append(story);
    });
  } catch (error) {
    console.error("[TradeTracker] Unable to load deal-watch news.", error);
    const errorMessage = document.createElement("p");
    errorMessage.className = "deal-empty";
    errorMessage.textContent = "Deal reports are temporarily unavailable. Please check the source feeds directly.";
    dealContainer.append(errorMessage);
  }
}

// Show the three newest news items in the dashboard's compact news panel.
function renderNewsPreview(news) {
  const container = document.querySelector("#news-preview-list");
  container.replaceChildren();
  // Sort a copy so displaying news does not mutate the caller's array.
  const stories = [...news].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  if (stories.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "news-empty";
    emptyMessage.textContent = "No current stories are available from the connected feeds.";
    container.append(emptyMessage);
    return;
  }
  stories.forEach((item) => {
    const link = document.createElement("a");
    link.className = "news-item";
    link.href = `news.html?id=${encodeURIComponent(item.id)}`;
    const source = document.createElement("span");
    source.className = "news-source";
    source.textContent = `${item.source} · ${item.date}`;
    const title = document.createElement("h3");
    title.textContent = item.title;
    const category = document.createElement("p");
    category.textContent = item.category;
    link.append(source, title, category);
    container.append(link);
  });
}

// ─── Sector classifier (mirrors data-fetcher.js logic) ──────────────────────
// Guess a broad industry from the asset name and ticker for the summary chart.
function sectorFor(asset, ticker) {
  const text = `${asset} ${ticker}`.toLowerCase();
  if (/nvidia|amd|intel|qualcomm|broadcom|tsmc|applied material|lam research|kla|micron|marvell|arm|chip|semi/.test(text)) return "Technology";
  if (/lockheed|raytheon|rtx|northrop|general dynamics|boeing|l3harris|bae|defense|aerospace/.test(text)) return "Defense";
  if (/johnson|pfizer|merck|abbvie|united health|cvs|humana|cigna|eli lilly|amgen|biogen|gilead|health|pharma|medical/.test(text)) return "Healthcare";
  if (/exxon|chevron|conocophillips|pioneer|schlumberger|halliburton|energy|oil|gas|petroleum/.test(text)) return "Energy";
  if (/jpmorgan|bank of america|wells fargo|citigroup|goldman|morgan stanley|visa|mastercard|blackrock|finance|financial|bank|insurance/.test(text)) return "Finance";
  if (/amazon|apple|microsoft|alphabet|google|meta|netflix|salesforce|oracle|adobe|software|cloud|tech/.test(text)) return "Technology";
  return "Other";
}

// Recalculate the summary cards and charts whenever trade data or date range changes.
function updateDashboard() {
  if (!trades.length) return;

  const rangeSelect = document.querySelector("#analytics-range");
  const rangeValue = rangeSelect ? rangeSelect.value : "Last 6 months";

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  // Convert the selected range into a date cutoff; null means use all available history.
  const analyticsCutoff = (() => {
    const d = new Date(now);
    if (rangeValue === "Last 6 months") d.setMonth(d.getMonth() - 6);
    else if (rangeValue === "Last 12 months") d.setMonth(d.getMonth() - 12);
    else return null; // All available history — no cutoff
    return d.toISOString().slice(0, 10);
  })();

  // Keep only trades inside the chosen range and never include future transactions.
  const analyticsTrades = analyticsCutoff
    ? trades.filter(t => t.transactionDate >= analyticsCutoff && t.transactionDate <= todayStr)
    : trades.filter(t => t.transactionDate <= todayStr);

  const fmt = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" });

  // Stamp today's date into the dashboard heading.
  const heroEyebrow = document.querySelector("#hero-eyebrow");
  if (heroEyebrow) heroEyebrow.textContent = `PUBLIC DISCLOSURES · ${fmt.format(now).toUpperCase()}`;

  // Compare the count of transactions in the latest seven days with the seven before.
  const weekStart = new Date(now); weekStart.setUTCDate(now.getUTCDate() - 7);
  const prevWeekStart = new Date(now); prevWeekStart.setUTCDate(now.getUTCDate() - 14);
  const weekStartStr = weekStart.toISOString().slice(0, 10);
  const prevWeekStartStr = prevWeekStart.toISOString().slice(0, 10);

  const thisWeek = trades.filter(t => t.transactionDate >= weekStartStr).length;
  const lastWeek = trades.filter(t => t.transactionDate >= prevWeekStartStr && t.transactionDate < weekStartStr).length;
  const weekDiff = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : 0;
  const weekUp = weekDiff >= 0;

  const weekCountEl = document.querySelector("#week-count");
  const weekVsEl = document.querySelector("#week-vs");
  const weekTrendEl = document.querySelector("#week-trend");
  if (weekCountEl) weekCountEl.textContent = thisWeek.toLocaleString();
  if (weekVsEl) weekVsEl.textContent = `vs. ${lastWeek.toLocaleString()} last week`;
  if (weekTrendEl) {
    weekTrendEl.textContent = `${weekUp ? "↑" : "↓"} ${Math.abs(weekDiff)}%`;
    weekTrendEl.className = `trend ${weekUp ? "up" : "down"}`;
  }

  // Add reported amount estimates and format the total as thousands, millions, or billions.
  const totalAmount = trades.reduce((sum, t) => sum + (t.amount || 0), 0);
  const volumeEl = document.querySelector("#volume-value");
  const volumeTrendEl = document.querySelector("#volume-trend");
  if (volumeEl) {
    if (totalAmount >= 1e9) volumeEl.textContent = `$${(totalAmount / 1e9).toFixed(1)}B`;
    else if (totalAmount >= 1e6) volumeEl.textContent = `$${(totalAmount / 1e6).toFixed(1)}M`;
    else volumeEl.textContent = `$${(totalAmount / 1e3).toFixed(0)}K`;
  }
  if (volumeTrendEl) { volumeTrendEl.textContent = "365-day range"; volumeTrendEl.className = "trend"; }

  // Count sectors across all loaded trades for the headline activity card.
  const sectorCounts = {};
  trades.forEach(t => {
    const s = sectorFor(t.asset || "", t.ticker || "");
    sectorCounts[s] = (sectorCounts[s] || 0) + 1;
  });

  // Separately count sectors inside the selected range for the detailed chart.
  const analyticsSectorCounts = {};
  analyticsTrades.forEach(t => {
    const s = sectorFor(t.asset || "", t.ticker || "");
    analyticsSectorCounts[s] = (analyticsSectorCounts[s] || 0) + 1;
  });
  const topSector = Object.entries(sectorCounts).sort((a, b) => b[1] - a[1])[0];
  const topSectorEl = document.querySelector("#top-sector");
  const topSectorPctEl = document.querySelector("#top-sector-pct");
  if (topSector && topSectorEl) {
    const pct = Math.round((topSector[1] / trades.length) * 100);
    topSectorEl.textContent = topSector[0];
    if (topSectorPctEl) topSectorPctEl.textContent = `${pct}% of reported activity`;
  }

  // Show the newest valid transaction, but protect the page from future dates in source data.
  const sorted = [...trades]
    .filter(t => t.transactionDate <= todayStr)
    .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
  const latest = sorted[0];
  const latestOfficialEl = document.querySelector("#latest-official");
  const latestFiledEl = document.querySelector("#latest-filed");
  if (latest && latestOfficialEl) {
    const nameParts = latest.official.split(" ");
    const shortName = nameParts.length >= 2 ? `${nameParts[0][0]}. ${nameParts[nameParts.length - 1]}` : latest.official;
    latestOfficialEl.textContent = shortName;
    const txDate = new Date(latest.transactionDate + "T12:00:00");
    const daysAgo = Math.floor((now - txDate) / 86400000);
    const timeLabel = daysAgo === 0 ? "today" : daysAgo === 1 ? "1 day ago" : `${daysAgo} days ago`;
    // Count transactions by this official on the same date
    const officialTxCount = trades.filter(t => t.official === latest.official && t.transactionDate === latest.transactionDate).length;
    if (latestFiledEl) latestFiledEl.textContent = `Filed ${timeLabel} · ${officialTxCount} transaction${officialTxCount !== 1 ? "s" : ""}`;
  }

  // Group selected transactions by year/month to draw the monthly bar chart.
  const monthCounts = {};
  analyticsTrades.forEach(t => {
    const month = t.transactionDate.slice(0, 7);
    monthCounts[month] = (monthCounts[month] || 0) + 1;
  });
  // Limit the chart to a useful number of recent months for each selected range.
  const maxMonths = rangeValue === "Last 6 months" ? 6 : rangeValue === "Last 12 months" ? 12 : 24;
  const months = Object.keys(monthCounts).sort().slice(-maxMonths);
  const maxCount = Math.max(...months.map(m => monthCounts[m]), 1);
  const total365 = analyticsTrades.length;
  const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  const barChart = document.querySelector("#bar-chart");
  const chartLabels = document.querySelector("#chart-labels");
  const analyticsTotalEl = document.querySelector("#analytics-total");
  const analyticsTotalFilingsEl = document.querySelector("#analytics-total-filings");
  if (analyticsTotalEl) analyticsTotalEl.textContent = total365.toLocaleString();
  if (analyticsTotalFilingsEl) analyticsTotalFilingsEl.textContent = total365.toLocaleString();

  if (barChart && months.length) {
    barChart.innerHTML = months.map((m, i) => {
      const count = monthCounts[m];
      const h = Math.round((count / maxCount) * 100);
      const label = monthNames[parseInt(m.slice(5), 10) - 1];
      const isCurrent = i === months.length - 1;
      return `<span tabindex="0" style="height:${h}%" ${isCurrent ? 'class="current-bar"' : ""} data-portrait="${count}" data-tooltip="${label} · ${count.toLocaleString()} filings|+ ${count} transactions recorded|- Volume does not imply intent"></span>`;
    }).join("");
  }
  if (chartLabels && months.length) {
    chartLabels.innerHTML = months.map(m => `<span>${monthNames[parseInt(m.slice(5), 10) - 1]}</span>`).join("");
  }

  // Count purchases and sales, then convert those counts to percentages.
  const purchases = analyticsTrades.filter(t => t.type === "Purchase").length;
  const sales = analyticsTrades.filter(t => t.type === "Sale").length;
  const buyPct = analyticsTrades.length > 0 ? Math.round((purchases / analyticsTrades.length) * 100) : 0;
  const sellPct = 100 - buyPct;

  const miniPiePct = document.querySelector("#mini-pie-pct");
  const miniBuyPct = document.querySelector("#mini-buy-pct");
  const miniSellPct = document.querySelector("#mini-sell-pct");
  const miniPieLabel = document.querySelector("#mini-pie-label");
  const buySellTitle = document.querySelector("#buy-sell-title");
  const donutEl = document.querySelector("#donut");
  const donutCount = document.querySelector("#donut-count");
  const legendBuyPct = document.querySelector("#legend-buy-pct");
  const legendSellPct = document.querySelector("#legend-sell-pct");
  const legendBuy = document.querySelector("#legend-buy");
  const legendSell = document.querySelector("#legend-sell");

  if (miniPiePct) miniPiePct.textContent = `${buyPct}%`;
  if (miniBuyPct) miniBuyPct.textContent = `${buyPct}%`;
  if (miniSellPct) miniSellPct.textContent = `${sellPct}%`;
  if (miniPieLabel) miniPieLabel.setAttribute("aria-label", `${buyPct} percent purchases, ${sellPct} percent sales`);
  if (buySellTitle) buySellTitle.innerHTML = `${buyPct}% <small>purchases</small>`;
  if (donutEl) { donutEl.dataset.portrait = `${buyPct}% / ${sellPct}%`; donutEl.dataset.tooltip = `Buy / sell mix|+ Purchases at ${buyPct}%|- Intent does not predict price`; }
  if (donutCount) donutCount.innerHTML = `${total365.toLocaleString()}<small>trades</small>`;
  if (legendBuyPct) legendBuyPct.textContent = `${buyPct}%`;
  if (legendSellPct) legendSellPct.textContent = `${sellPct}%`;
  if (legendBuy) { legendBuy.dataset.portrait = `${buyPct}%`; legendBuy.dataset.tooltip = `Purchases · ${buyPct}%|+ Buying leads|- Ranges are estimates`; }
  if (legendSell) { legendSell.dataset.portrait = `${sellPct}%`; legendSell.dataset.tooltip = `Sales · ${sellPct}%|+ Useful context|- May be rebalancing`; }

  // Draw up to four horizontal bars for the most active sectors in this range.
  const sectorChart = document.querySelector("#sector-chart");
  if (sectorChart) {
    const sectorEntries = Object.entries(analyticsSectorCounts).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const maxSector = sectorEntries[0]?.[1] || 1;
    const rows = sectorEntries.map(([name, count]) => {
      const pct = Math.round((count / analyticsTrades.length) * 100);
      const barWidth = Math.round((count / maxSector) * 100);
      return `<div class="sector-row" tabindex="0" data-portrait="${pct}%" data-tooltip="${name} · ${pct}%|+ ${count} transactions|- Volume is not quality"><span>${name}</span><div><i style="width:${barWidth}%"></i></div><b>${pct}%</b></div>`;
    }).join("");
    sectorChart.innerHTML = `<div class="chart-title"><span>Top sectors by volume</span><small>reported ranges</small></div>${rows}`;
  }

  // Attach tooltip behavior to chart elements that were just created.
  wireTooltips();
}

// Filter, sort, and paginate the complete set of currently loaded trade records.
function render() {
  // Apply each dropdown filter and the free-text search before sorting.
  const query = searchInput.value.trim().toLowerCase();
  const filtered = trades
    .filter((trade) => (typeFilter.value === "all" || trade.type === typeFilter.value))
    .filter((trade) => (partyFilter.value === "all" || trade.party === partyFilter.value))
    .filter((trade) => (employmentFilter.value === "all" || trade.employment === employmentFilter.value))
    .filter((trade) => [trade.official, trade.ticker, trade.asset, trade.party, trade.employment].some((value) => value.toLowerCase().includes(query)))
    .sort((a, b) => {
      const first = sortKey === "amount" ? a.amount : a[sortKey];
      const second = sortKey === "amount" ? b.amount : b[sortKey];
      return (first > second ? 1 : first < second ? -1 : 0) * sortDirection;
    });
  // Work out which slice of the filtered results belongs on the current page.
  const totalPages = Math.max(1, Math.ceil(filtered.length / tradePageSize));
  tradePage = Math.min(tradePage, totalPages);
  const start = (tradePage - 1) * tradePageSize;
  const visibleTrades = filtered.slice(start, start + tradePageSize);

  // Convert the visible trade records into table rows.
  rowContainer.innerHTML = visibleTrades.map((trade) => `
    <tr>
      <td><div class="official-cell"><span class="official-initial">${trade.initials}</span><span class="official-name">${trade.official}<small>${trade.party} · ${trade.state} · ${trade.employment === "current" ? "Current" : "Former"}</small></span></div></td>
      <td><span class="asset-ticker">${trade.ticker}</span><span class="asset-name">${trade.asset}</span></td>
      <td><span class="action ${trade.type.toLowerCase()}">${trade.type}</span></td>
      <td><span class="amount">${trade.range}</span></td>
      <td><span class="date">${trade.transactionDate}</span><small class="disclosure-date">Filed ${trade.disclosureDate}</small></td>
      <td><span class="status ${trade.status === "Verified" ? "verified" : "review"}">${trade.status}</span></td>
      <td><a class="source-link" href="https://disclosures-clerk.house.gov/" target="_blank" rel="noreferrer" aria-label="View source for ${trade.official}">↗</a></td>
    </tr>
  `).join("");

  // Update empty-state text, page counts, and navigation-button disabled states.
  emptyState.classList.toggle("hidden", filtered.length > 0);
  recordCount.textContent = `${filtered.length} record${filtered.length === 1 ? "" : "s"}`;
  const rangeStart = filtered.length > 0 ? start + 1 : 0;
  const rangeEnd = start + visibleTrades.length;
  showingCount.textContent = `${rangeStart}–${rangeEnd} / ${filtered.length}`;
  document.querySelector("#trade-page").textContent = `${tradePage}/${totalPages}`;
  document.querySelector("#trade-prev").disabled = tradePage === 1;
  document.querySelector("#trade-next").disabled = tradePage === totalPages;
}

// Clicking a table heading changes the sort field and reloads the table.
document.querySelectorAll(".sort-button").forEach((button) => {
  button.addEventListener("click", () => {
    const nextKey = button.dataset.sort;
    sortDirection = sortKey === nextKey ? sortDirection * -1 : 1;
    sortKey = nextKey;
    loadTrades();
  });
});
// Any changed filter starts the result list again at page one.
[searchInput, typeFilter, partyFilter, employmentFilter].forEach((control) => control.addEventListener("input", () => {
  tradePage = 1;
  render();
}));
document.querySelector("#clear-filters").addEventListener("click", () => {
  // Restore every filter to its default value and show the first result page.
  searchInput.value = "";
  typeFilter.value = "all";
  partyFilter.value = "all";
  employmentFilter.value = "all";
  tradePage = 1;
  render();
});

const toast = document.querySelector("#toast");
// Display a short-lived status message without interrupting the user's current task.
function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2400);
}
// The export button currently explains that a download provider is not connected.
document.querySelector("#export-button").addEventListener("click", () => notify("Export prepared — connect a data provider to download live records."));
// Expand or collapse the educational signal cards and update the button label.
document.querySelector("#signals-toggle").addEventListener("click", () => {
  const signals = document.querySelector("#signals");
  const visible = signals.classList.toggle("hidden") === false;
  document.querySelector("#signals-toggle").textContent = visible ? "Hide signals" : "View signals";
  if (visible) signals.scrollIntoView({ behavior: "smooth", block: "start" });
});
// Move one page backward or forward through the filtered table.
document.querySelector("#trade-prev").addEventListener("click", () => {
  tradePage -= 1;
  render();
});
document.querySelector("#trade-next").addEventListener("click", () => {
  tradePage += 1;
  render();
});
document.querySelector("#watchlist-see-all").addEventListener("click", () => {
  // Clear filters before jumping to the disclosure table from the watchlist.
  searchInput.value = "";
  typeFilter.value = "all";
  partyFilter.value = "all";
  employmentFilter.value = "all";
  tradePage = 1;
  render();
  document.querySelector("#officials").scrollIntoView({ behavior: "smooth", block: "start" });
});
document.querySelector("#theme-toggle").addEventListener("click", () => {
  // Switch the theme, update the button's accessible label, and remember the choice.
  const dark = document.body.classList.toggle("dark-mode");
  document.querySelector("#theme-toggle").textContent = dark ? "☀" : "☾";
  document.querySelector("#theme-toggle").setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  localStorage.setItem("public-ledger-theme", dark ? "dark" : "light");
});
if (localStorage.getItem("public-ledger-theme") === "dark") {
  // Restore the last selected dark theme when the page loads again.
  document.body.classList.add("dark-mode");
  document.querySelector("#theme-toggle").textContent = "☀";
}
// Recalculate charts immediately after the user chooses a different time range.
document.querySelector("#analytics-range").addEventListener("change", () => updateDashboard());

// Attach the same mouse, keyboard, and click behavior to all current or new chart tips.
function wireTooltips(root) {
  (root || document).querySelectorAll("[data-tooltip]").forEach((element) => {
    if (element.dataset.tooltipWired) return; // avoid double-wiring
    element.dataset.tooltipWired = "1";
    const tooltipText = element.dataset.tooltip.replaceAll("|", "\\A");
    element.style.setProperty("--tooltip-text", `"${tooltipText}"`);
    element.style.setProperty("--tooltip-portrait", `"${element.dataset.portrait || ""}"`);
    element.addEventListener("click", () => {
      const analytics = document.querySelector("#analytics");
      const detailMode = analytics.classList.toggle("analytics-detail-mode");
      document.querySelector("#analytics-mode").textContent = detailMode ? "Landscape · more detail" : "Portrait · numbers only";
      showAnalyticsTooltip(element);
    });
    element.addEventListener("mouseenter", () => showAnalyticsTooltip(element));
    element.addEventListener("focus", () => showAnalyticsTooltip(element));
    element.addEventListener("mouseleave", hideAnalyticsTooltip);
    element.addEventListener("blur", hideAnalyticsTooltip);
  });
}
wireTooltips();

const analyticsTooltip = document.querySelector("#analytics-tooltip");
document.body.classList.add("analytics-custom-tooltip");
// Position and populate the floating tooltip beside the chart item being inspected.
function showAnalyticsTooltip(element) {
  const detail = document.querySelector("#analytics").classList.contains("analytics-detail-mode");
  const [title, positive, caution] = element.dataset.tooltip.split("|");
  analyticsTooltip.className = `analytics-tooltip show${detail ? " detail" : ""}`;
  analyticsTooltip.innerHTML = detail
    ? `<strong>${title}</strong><div class="tooltip-detail"><b>${positive}</b><br>${caution}</div>`
    : `<strong>${element.dataset.portrait || "—"}</strong><div class="tooltip-mini-graph"><i style="height:35%"></i><i style="height:55%"></i><i style="height:42%"></i><i style="height:72%"></i><i style="height:58%"></i><i style="height:84%"></i></div><div class="tooltip-mini-pie"><span>61%</span></div><small>61% buy · 39% sell</small>`;
  const bounds = element.getBoundingClientRect();
  const width = detail ? 150 : 120;
  const left = Math.min(Math.max(8, bounds.left + bounds.width / 2 - width / 2), window.innerWidth - width - 8);
  analyticsTooltip.style.left = `${left}px`;
  analyticsTooltip.style.top = `${Math.max(8, bounds.top - analyticsTooltip.offsetHeight - 12)}px`;
}
// Hide the floating tooltip after the pointer or keyboard focus leaves its chart item.
function hideAnalyticsTooltip() {
  analyticsTooltip.classList.remove("show");
}

// Draw the initial empty table, then load real or cached trade data.
render();
loadTrades();

// ── Background auto-refresh ───────────────────────────────────────────────
// Re-fetches live data every 2 hours while the page is open.
const REFRESH_MS = 2 * 60 * 60 * 1000;

setInterval(() => {
  // Do not refresh hidden pages or guest sessions, which are limited to bundled snapshots.
  if (!document.hidden && !window.TradeTrackerGuest.isGuestMode()) loadTrades();
}, REFRESH_MS);

// Also refresh when the user returns to the tab if 2+ hours have passed.
document.addEventListener("visibilitychange", () => {
  // Refresh once when returning to the tab if the normal two-hour timer has elapsed.
  if (!document.hidden && !window.TradeTrackerGuest.isGuestMode() && Date.now() - lastFetchTime >= REFRESH_MS) loadTrades();
});
