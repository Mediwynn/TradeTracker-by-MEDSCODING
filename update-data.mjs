// This older one-feed updater is kept for reference; npm update-data uses scripts/update-data.mjs.
import { mkdir, writeFile } from "node:fs/promises";

// The legacy script also limits the output to one rolling year.
const DAYS = 365;
const tradeSource = "https://raw.githubusercontent.com/TattooedHead/house-stock-watcher-data/main/data/all_transactions.json";
const newsSource = "https://news.google.com/rss/search?q=congressional+stock+trades+OR+government+official+financial+disclosure&hl=en-US&gl=US&ceid=US:en";

// Normalize dates before comparing transactions with the snapshot cutoff.
function dateOnly(value) {
  const text = String(value || "");
  const match = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return match ? `${match[3]}-${match[1]}-${match[2]}` : text.slice(0, 10);
}

// Calculate the first day included in this older script's snapshot.
function cutoffDate() {
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - DAYS);
  return cutoff.toISOString().slice(0, 10);
}

// Convert the RSS description into readable plain text.
function escapeXml(value) {
  return String(value || "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, "").trim();
}

// Extract common text fields from RSS article elements.
function parseXmlItems(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((match) => {
    const item = match[1];
    const read = (tag) => escapeXml(item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`))?.[1]);
    return { title: read("title"), link: read("link"), description: read("description"), pubDate: read("pubDate") };
  });
}

// Use headline keywords to place each story in a broad category.
function categoryFor(text) {
  const value = text.toLowerCase();
  if (value.includes("ethic") || value.includes("disclosure") || value.includes("filing")) return "Government";
  if (value.includes("policy") || value.includes("congress") || value.includes("senate") || value.includes("house")) return "Policy & markets";
  return "Markets";
}

// Read the publisher from the end of the headline when available.
function sourceFor(title) {
  const match = title.match(/ - ([^-]+)$/);
  return match ? match[1].trim().toUpperCase() : "PUBLIC NEWS";
}

// Produce the short initials displayed beside an official's name.
function initials(name) {
  return name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

// Download one trade feed and one news feed, then save them as local snapshots.
async function main() {
  const cutoff = cutoffDate();
  // Fetch both source files at once because neither request depends on the other.
  const [tradeResponse, newsResponse] = await Promise.all([fetch(tradeSource), fetch(newsSource)]);
  if (!tradeResponse.ok) throw new Error(`Trade source returned ${tradeResponse.status}`);
  if (!newsResponse.ok) throw new Error(`News source returned ${newsResponse.status}`);

  // Map raw trade records into the field names used by the dashboard.
  const rawTrades = await tradeResponse.json();
  const trades = rawTrades.filter((item) => dateOnly(item.transaction_date || item.transactionDate) >= cutoff).map((item) => {
    const official = item.representative || item.member || item.owner || "Unknown official";
    const type = String(item.type || item.transaction_type || "").toLowerCase().includes("sale") ? "Sale" : "Purchase";
    const amount = Number(item.amount_mid || item.amount || 0);
    const state = String(item.district || "").match(/^[A-Z]{2}/)?.[0] || "";
    return {
      official,
      party: item.party || "Unknown",
      state,
      employment: "current",
      ticker: item.ticker || item.asset_description || "—",
      asset: item.asset_description || item.asset || item.ticker || "Unspecified asset",
      type,
      range: item.amount || "Not reported",
      amount,
      transactionDate: dateOnly(item.transaction_date || item.transactionDate),
      disclosureDate: item.disclosure_date || item.disclosureDate || "",
      status: "Verified",
      initials: initials(official),
      sourceUrl: item.source_url || "https://disclosures-clerk.house.gov/FinancialDisclosure"
    };
  }).filter((item) => item.transactionDate);

  // Parse and date-filter the news before building the local story records.
  const rawNews = parseXmlItems(await newsResponse.text());
  const news = rawNews.map((item, index) => {
    const date = new Date(item.pubDate);
    if (Number.isNaN(date.getTime())) return null;
    return {
      id: `feed-${date.getTime()}-${index}`,
      source: sourceFor(item.title),
      date: date.toISOString().slice(0, 10),
      category: categoryFor(`${item.title} ${item.description}`),
      relevance: Math.max(1, 100 - index),
      title: item.title.replace(/ - [^-]+$/, "").trim(),
      summary: item.description || "Publicly available news related to government disclosures and markets.",
      originalUrl: item.link
    };
  }).filter((item) => item && item.date >= cutoff);

  // Create the output folder and write formatted JSON files that can be inspected.
  await mkdir("data", { recursive: true });
  await writeFile("data/trades.json", JSON.stringify(trades, null, 2));
  await writeFile("data/news.json", JSON.stringify(news, null, 2));
  await writeFile("data/metadata.json", JSON.stringify({
    generatedAt: new Date().toISOString(),
    coverageStart: cutoff,
    coverageEnd: new Date().toISOString().slice(0, 10),
    tradeCount: trades.length,
    newsCount: news.length,
    tradeSource,
    newsSource
  }, null, 2));
  console.log(`Generated ${trades.length} trades and ${news.length} news stories covering ${cutoff} onward.`);
}

// Print the failure and signal it to the shell or automation runner.
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
