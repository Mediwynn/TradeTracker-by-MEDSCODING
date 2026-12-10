// This key records guest mode only for the current browser tab.
const GUEST_MODE_KEY = "trade-tracker-guest-mode";

// Check whether the user selected the limited, no-login guest experience.
function isGuestMode() {
  try {
    return sessionStorage.getItem(GUEST_MODE_KEY) === "true";
  } catch (error) {
    console.error("[TradeTracker] Unable to read guest-mode session state.", error);
    return false;
  }
}

function enterGuestMode() {
  try {
    // Save the choice before reloading so the data loader sees guest mode immediately.
    sessionStorage.setItem(GUEST_MODE_KEY, "true");
    window.location.reload();
  } catch (error) {
    console.error("[TradeTracker] Unable to start a guest session.", error);
    throw new Error("Guest mode could not be started because browser session storage is unavailable.");
  }
}

function exitGuestMode() {
  try {
    // Remove the guest flag so the normal public data view loads after refresh.
    sessionStorage.removeItem(GUEST_MODE_KEY);
    window.location.reload();
  } catch (error) {
    console.error("[TradeTracker] Unable to end the guest session.", error);
    throw new Error("Guest mode could not be ended because browser session storage is unavailable.");
  }
}

function renderGuestNotice(snapshotAt, access = null) {
  // Pages without the shared banner need no guest-status message.
  const banner = document.querySelector("#guest-mode-banner");
  if (!banner) return;
  const guest = isGuestMode();
  const delayed = access?.delayed ?? true;

  // Format the snapshot timestamp, or explain when the app cannot determine its age.
  const date = snapshotAt && !Number.isNaN(new Date(snapshotAt).getTime())
    ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(snapshotAt))
    : "snapshot date unavailable";
  const latestDate = access?.latestDate
    ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${access.latestDate}T00:00:00Z`))
    : "at least 150 days ago";
  // Compose a different plain-language warning for guest, delayed, and signed-in users.
  banner.classList.toggle("access-current-banner", !delayed);
  banner.querySelector("[data-guest-copy]").textContent = !delayed
    ? access.localTest
      ? "Local admin1234 test session · mock sign-in only, not a real account or administrator · current available data is enabled."
      : "Signed-in mode · current available data is enabled."
    : guest
      ? `Guest mode shows up to 10 cached trade disclosures and 12 cached news stories published by ${latestDate}. Snapshot generated ${date}; information may be outdated.`
      : `Signed-out data is delayed by at least 150 days; only records published on or before ${latestDate} are shown. Sign in to see current data.`;
  // Show only the actions that make sense for the user's current access level.
  const exitButton = banner.querySelector("[data-exit-guest]");
  const signInLink = banner.querySelector("[data-signin-link]");
  exitButton.classList.toggle("hidden", !guest);
  signInLink.classList.toggle("hidden", guest || !delayed);
  banner.classList.remove("hidden");
}

window.TradeTrackerGuest = { isGuestMode, enterGuestMode, exitGuestMode, renderGuestNotice };

// The exit button is also present on pages where the account dialog is not open.
document.querySelectorAll("[data-exit-guest]").forEach((button) => {
  button.addEventListener("click", () => {
    try {
      exitGuestMode();
    } catch (error) {
      const copy = document.querySelector("[data-guest-copy]");
      if (copy) copy.textContent = error.message;
    }
  });
});
