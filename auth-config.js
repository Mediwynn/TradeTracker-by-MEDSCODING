// These browser credentials are public. Never use a Supabase service-role key here.
// The web pages read this object to decide whether real account sign-in is configured.
window.TRADE_TRACKER_AUTH_CONFIG = {
  // Fill this with the URL of the Supabase project that owns the accounts.
  url: "",
  // Fill this with the project's public anon/publishable key, never a secret admin key.
  anonKey: "",
};
