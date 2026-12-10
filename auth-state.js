// This module stores and checks authentication state shared by the other JavaScript files.
// A Promise is kept so all callers reuse one Supabase client instead of creating duplicates.
let clientPromise;
// This key is used only for the local-development mock login, not a real account.
const LOCAL_ADMIN_TEST_SESSION = "trade-tracker-local-admin-test";

// The mock login is allowed only in a local browser, never in the packaged desktop app.
function isLocalDevelopmentHost() {
  return !window.TRADE_TRACKER_DESKTOP &&
    ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

// Return whether this browser tab is currently using the local-only test login.
export function hasLocalAdminTestSession() {
  // Avoid exposing the test login on a public website or the desktop product.
  if (!isLocalDevelopmentHost()) return false;
  try {
    // sessionStorage keeps this mock limited to the current tab session.
    return sessionStorage.getItem(LOCAL_ADMIN_TEST_SESSION) === "true";
  } catch (error) {
    // Explain the storage problem in developer tools, then treat the mock as inactive.
    console.error("[TradeTracker] Could not read the local test session.", error);
    return false;
  }
}

// Start the local mock session after first checking that it is safe to use here.
export function startLocalAdminTestSession() {
  if (!isLocalDevelopmentHost()) {
    throw new Error("The local test login is only available on localhost.");
  }
  try {
    // Store a simple marker; this does not authenticate with Supabase.
    sessionStorage.setItem(LOCAL_ADMIN_TEST_SESSION, "true");
  } catch (error) {
    // Log the underlying browser error and give the user a clearer message.
    console.error("[TradeTracker] Could not start the local test session.", error);
    throw new Error("The local test session could not be started because browser session storage is unavailable.");
  }
}

// End the local mock session by removing its marker from this tab.
export function endLocalAdminTestSession() {
  try {
    sessionStorage.removeItem(LOCAL_ADMIN_TEST_SESSION);
  } catch (error) {
    // Report storage failures rather than pretending sign-out succeeded.
    console.error("[TradeTracker] Could not end the local test session.", error);
    throw new Error("The local test session could not be ended because browser session storage is unavailable.");
  }
}

// Return Supabase's browser client, or null when the project has no account config.
export function getAuthClient() {
  // The actual URL and public key come from auth-config.js.
  const config = window.TRADE_TRACKER_AUTH_CONFIG;
  if (!config?.url || !config?.anonKey) return Promise.resolve(null);

  if (!clientPromise) {
    // Download the Supabase library only when real authentication is configured.
    clientPromise = import("https://esm.sh/@supabase/supabase-js@2").then(({ createClient }) =>
      // Keep login sessions in browser storage and handle email links automatically.
      createClient(config.url, config.anonKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      })
    );
  }
  return clientPromise;
}

// Ask Supabase whether a real account session exists; local mock sessions are separate.
export async function hasAuthenticatedSession() {
  if (hasLocalAdminTestSession()) return true;
  const client = await getAuthClient();
  if (!client) return false;

  // Propagate Supabase errors so callers can log and handle them visibly.
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return Boolean(data.session?.user);
}
