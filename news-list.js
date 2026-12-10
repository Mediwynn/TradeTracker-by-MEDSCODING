// Example stories keep the list layout usable when live and cached feeds are unavailable.
const sampleNews = [

  { id: "defense", source: "REUTERS", date: "2026-09-14", category: "Policy & markets", relevance: 100, title: "Defense names rally as committee advances new spending bill", summary: "Policy changes could increase procurement activity across defense companies." },

  { id: "ethics", source: "AP NEWS", date: "2026-09-13", category: "Government", relevance: 96, title: "Senate ethics office updates financial disclosure guidance", summary: "New guidance explains how covered officials should report securities transactions." },

  { id: "chips", source: "BLOOMBERG", date: "2026-09-13", category: "Markets", relevance: 94, title: "Chip stocks lead a week of renewed congressional trading", summary: "Technology shares were among the most frequently mentioned names in recent disclosures." },

  { id: "energy", source: "REUTERS", date: "2026-08-24", category: "Markets", relevance: 82, title: "Energy shares react to shifting supply outlook", summary: "Oil and gas markets respond to updated supply and demand expectations." },

  { id: "filings", source: "AP NEWS", date: "2026-07-18", category: "Government", relevance: 78, title: "Financial disclosure filings bring renewed focus to reporting timelines", summary: "Experts review why transaction and filing dates can differ." },

  { id: "defense-review", source: "BLOOMBERG", date: "2026-05-02", category: "Policy & markets", relevance: 75, title: "Defense budget review puts contractors in focus", summary: "Investors weigh budget negotiations and potential procurement priorities." },

  { id: "tech-volatility", source: "REUTERS", date: "2026-02-11", category: "Markets", relevance: 70, title: "Technology shares face a volatile start to the year", summary: "Large-cap technology companies trade through changing rate expectations." },

  { id: "ethics-report", source: "AP NEWS", date: "2025-10-08", category: "Government", relevance: 66, title: "Annual ethics report highlights disclosure compliance", summary: "The report summarizes common filing issues and review procedures." }

];

// Hold the currently available story list and cache the page controls.
let news = [];



const resultContainer = document.querySelector("#news-results");

const search = document.querySelector("#news-search");

const sort = document.querySelector("#news-sort");

const category = document.querySelector("#news-category-filter");

const empty = document.querySelector("#news-empty");

const count = document.querySelector("#news-count");

const showing = document.querySelector("#news-showing");

const range = document.querySelector("#news-range");

const newsPageSize = 5;

let newsPage = 1;



// Display a consistent short date, avoiding midnight time-zone shifts.
function formatDate(value) {

  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T12:00:00`));

}



// Load the news pipeline, choose its fallback, and label where the stories came from.
async function loadNews() {

  const { fetchNews } = window.TradeTrackerData;

  const { news: liveNews, source, fetchedAt, snapshotAt, access } = await fetchNews();



  if (liveNews !== null) {
    // Use the normalized results returned by the shared data pipeline.
    news = liveNews;
  } else {
    // Filter example stories with the same publication delay as real stories.
    news = window.TradeTrackerData.filterNewsByAccess(sampleNews, access);
  }

  // Show whether these items came from guest cache, delayed cache, or live feeds.

  const rangeEl = document.querySelector("#news-range");

  if (rangeEl && fetchedAt) {

    const label = source === "guest"
      ? "Guest cached snapshot"
      : access.delayed
        ? "Delayed · 150 days"
        : source === "live"
          ? "Live"
          : source === "cached"
            ? "Cached"
            : "Sample";
    const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(fetchedAt));
    rangeEl.dataset.fetchStatus = source === "guest"
      ? `${label} · snapshot ${snapshotAt ? formatDate(snapshotAt.slice(0, 10)) : "date unavailable"}`
      : access.delayed
        ? `${label} · through ${formatDate(access.latestDate)}`
        : `${label} · fetched ${time}`;
  }

  window.TradeTrackerGuest.renderGuestNotice(snapshotAt, access);
  renderNews();
}



// Filter, sort, paginate, and draw the visible stories.
function renderNews() {

  // Normalize search text so upper/lowercase differences do not matter.
  const query = search.value.trim().toLowerCase();

  // Keep category/search matches, then sort them according to the selected option.
  const filtered = news.filter((item) => {

    const matchesCategory = category.value === "all" || item.category === category.value;

    const matchesQuery = [item.title, item.summary, item.source, item.category].some((value) => value.toLowerCase().includes(query));

    return matchesCategory && matchesQuery;

  }).sort((a, b) => {

    if (sort.value === "oldest") return a.date.localeCompare(b.date);

    if (sort.value === "source") return a.source.localeCompare(b.source) || b.date.localeCompare(a.date);

    if (sort.value === "newest") return b.date.localeCompare(a.date);

    return b.relevance - a.relevance || b.date.localeCompare(a.date);

  });



  // Calculate the page count and select only the stories for the current page.
  const totalPages = Math.max(1, Math.ceil(filtered.length / newsPageSize));

  newsPage = Math.min(newsPage, totalPages);

  const pageItems = filtered.slice((newsPage - 1) * newsPageSize, newsPage * newsPageSize);

  // Build one clickable story summary for each item on this page.
  resultContainer.innerHTML = pageItems.map((item) => `

    <a class="news-result" href="news.html?id=${item.id}">

      <span class="news-source">${item.source} · ${formatDate(item.date)}</span>

      <h2>${item.title}</h2>

      <p>${item.summary}</p>

      <small>${item.category}</small>

    </a>

  `).join("");

  // Show matching counts and update the available date range and page controls.
  empty.classList.toggle("hidden", filtered.length > 0);

  count.textContent = `${filtered.length} stor${filtered.length === 1 ? "y" : "ies"}`;

  showing.textContent = filtered.length > 0

    ? `Showing ${pageItems.length} of ${filtered.length} stor${filtered.length === 1 ? "y" : "ies"}`

    : "Showing 0 stories";

  document.querySelector("#news-page").textContent = `${newsPage}/${totalPages}`;

  document.querySelector("#news-prev").disabled = newsPage === 1;

  document.querySelector("#news-next").disabled = newsPage === totalPages;

  if (filtered.length > 0) {

    const dates = filtered.map((item) => item.date).sort();

    const status = range.dataset.fetchStatus ? ` · ${range.dataset.fetchStatus}` : "";

    range.textContent = `Available news: ${formatDate(dates[0])} – ${formatDate(dates[dates.length - 1])}${status}`;

  } else {

    range.textContent = "Available news: no matching dates";

  }

}



// Restart at page one whenever the user changes a search, sort, or category field.
[search, sort, category].forEach((control) => control.addEventListener("input", () => {

  newsPage = 1;

  loadNews();

}));

// Move between pages, then redraw the same filtered story list.
document.querySelector("#news-prev").addEventListener("click", () => {

  newsPage -= 1;

  renderNews();

});

document.querySelector("#news-next").addEventListener("click", () => {

  newsPage += 1;

  renderNews();

});

const themeToggle = document.querySelector("#news-theme-toggle");
// Apply the theme to the whole page and remember the choice in browser storage.
function setTheme(isDark) {

  document.body.classList.toggle("dark-mode", isDark);

  document.documentElement.classList.toggle("dark-mode", isDark);

  themeToggle.textContent = isDark ? "☀" : "☾";

  themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");

  themeToggle.setAttribute("title", isDark ? "Switch to light mode" : "Switch to dark mode");

  localStorage.setItem("public-ledger-theme", isDark ? "dark" : "light");

}

// The list page and dashboard share the same saved light/dark theme.
themeToggle.addEventListener("click", () => setTheme(!document.body.classList.contains("dark-mode")));

setTheme(localStorage.getItem("public-ledger-theme") === "dark");

renderNews();
loadNews();
