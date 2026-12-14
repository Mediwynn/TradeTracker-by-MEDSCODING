// Import shared helpers for real Supabase authentication and the local test-only session.
import {
  endLocalAdminTestSession,
  getAuthClient,
  hasLocalAdminTestSession,
  startLocalAdminTestSession,
} from "./auth-state.js";

// Find the dialog's controls once so account actions can update them by name.
const dialog = document.querySelector("#account-dialog");
const form = document.querySelector("#account-form");
const title = document.querySelector("#account-title");
const description = document.querySelector("#account-description");
const emailInput = document.querySelector("#account-email");
const passwordInput = document.querySelector("#account-password");
const confirmInput = document.querySelector("#account-confirm-password");
const passwordToggle = document.querySelector("#account-password-toggle");
const confirmToggle = document.querySelector("#account-confirm-toggle");
const emailField = document.querySelector("#account-email-field");
const passwordField = document.querySelector("#account-password-field");
const confirmField = document.querySelector("#account-confirm-field");
const message = document.querySelector("#account-message");
const submitButton = document.querySelector("#account-submit");
const regularActions = document.querySelector("#account-actions");
const pendingActions = document.querySelector("#account-pending-actions");
const sessionActions = document.querySelector("#account-session-actions");
const guestActions = document.querySelector("#account-guest-actions");
const continueGuestButton = document.querySelector("#account-continue-guest");
const exitGuestButton = document.querySelector("#account-exit-guest");
const accountButton = document.querySelector("#account-button");
// These credentials are for local interface testing only; they do not create real accounts.
const demoCredentials = {
  email: "demo@tradetracker.local",
  password: "TradeTrackerDemo2026!",
};
const localAdminTestCredentials = {
  username: "admin1234",
  password: "admin1234",
};

// Each mode describes which fields, buttons, and explanations the dialog should display.
const modes = {
  signIn: {
    title: "Sign in",
    description: "Sign in to your TradeTracker account.",
    submit: "Sign in",
    email: true,
    password: true,
    confirm: false,
    actions: "regular",
  },
  signUp: {
    title: "Create account",
    description: "Create an account. We’ll email you a verification link before your account is confirmed.",
    submit: "Create account",
    email: true,
    password: true,
    confirm: true,
    actions: "regular",
  },
  resetRequest: {
    title: "Reset password",
    description: "Enter your email and we’ll send a password reset link.",
    submit: "Send reset link",
    email: true,
    password: false,
    confirm: false,
    actions: "regular",
  },
  updatePassword: {
    title: "Choose a new password",
    description: "Set a new password for your account.",
    submit: "Update password",
    email: false,
    password: true,
    confirm: true,
    actions: "none",
  },
  verificationPending: {
    title: "Verify your email",
    description: "Check your inbox for the verification link. You can request another email if needed.",
    submit: "",
    email: true,
    password: false,
    confirm: false,
    actions: "pending",
  },
  account: {
    title: "Your account",
    description: "",
    submit: "",
    email: false,
    password: false,
    confirm: false,
    actions: "session",
  },
  unavailable: {
    title: "Account sign-in unavailable",
    description: "Account access has not been configured for this deployment. The public dashboard is still available.",
    submit: "",
    email: false,
    password: false,
    confirm: false,
    actions: "none",
  },
};

// Keep the current dialog mode, account state, and pending email action in memory.
let currentMode = "signIn";
let verificationEmail = "";
let pendingAction = "signup";
let client = null;
let currentUser = null;
let demoSession = false;
let demoEnabled = false;

// A local browser may use a mock login; the packaged desktop app is deliberately excluded.
function isLocalDevelopmentHost() {
  return !window.TRADE_TRACKER_DESKTOP &&
    ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

// Put a readable status or error message inside the account dialog.
function showMessage(text, kind = "") {
  message.textContent = text;
  message.dataset.kind = kind;
}

// Route email links through the hosted app so native clients do not need custom URL schemes.
function getAuthRedirectUrl(authState) {
  const baseUrl = window.TRADE_TRACKER_AUTH_CONFIG?.redirectUrl ||
    `${window.location.origin}${window.location.pathname}`;
  const redirectUrl = new URL(baseUrl);
  redirectUrl.searchParams.set("auth", authState);
  return redirectUrl.href;
}

// Keep password visibility controls in sync with their input fields.
function setPasswordVisibility(input, button, visible) {
  input.type = visible ? "text" : "password";
  button.textContent = visible ? "Hide" : "Show";
  button.setAttribute("aria-label", `${visible ? "Hide" : "Show"} password`);
  button.setAttribute("aria-pressed", String(visible));
}

// Switch the dialog between sign-in, sign-up, reset, guest, and account screens.
function setMode(modeName, { keepMessage = false } = {}) {
  // Stop immediately if a caller asks for a screen that has not been defined.
  const mode = modes[modeName];
  if (!mode) throw new Error(`Unknown account view: ${modeName}`);
  // Clear old passwords when changing screens so one form cannot leak into another.
  if (currentMode !== modeName) {
    passwordInput.value = "";
    confirmInput.value = "";
    setPasswordVisibility(passwordInput, passwordToggle, false);
    setPasswordVisibility(confirmInput, confirmToggle, false);
  }
  // Match each input's required/hidden state to the selected screen.
  currentMode = modeName;
  title.textContent = mode.title;
  description.textContent = mode.description;
  emailField.classList.toggle("hidden", !mode.email);
  passwordField.classList.toggle("hidden", !mode.password);
  confirmField.classList.toggle("hidden", !mode.confirm);
  emailInput.required = mode.email;
  passwordInput.required = mode.password;
  confirmInput.required = mode.confirm;
  emailInput.readOnly = modeName === "verificationPending";
  passwordInput.autocomplete = modeName === "signUp" || modeName === "updatePassword"
    ? "new-password"
    : "current-password";
  submitButton.classList.toggle("hidden", !mode.submit);
  submitButton.textContent = mode.submit;
  regularActions.classList.toggle("hidden", mode.actions !== "regular");
  pendingActions.classList.toggle("hidden", mode.actions !== "pending");
  sessionActions.classList.toggle("hidden", mode.actions !== "session");
  // Guest controls should not appear during password changes or email verification.
  const guestMode = window.TradeTrackerGuest.isGuestMode();
  guestActions.classList.toggle(
    "hidden",
    modeName === "verificationPending" ||
    modeName === "updatePassword" ||
    (modeName === "account" && currentUser && !guestMode),
  );
  continueGuestButton.classList.toggle("hidden", guestMode);
  exitGuestButton.classList.toggle("hidden", !guestMode);
  if (!keepMessage) showMessage("");
  // Explain who is signed in, including whether the account is verified or an admin.
  if (modeName === "account" && currentUser) {
    const verified = Boolean(currentUser.email_confirmed_at || currentUser.confirmed_at);
    const admin = currentUser.app_metadata?.role === "admin";
    description.textContent = demoSession
      ? `${currentUser.email} · local test session only; no real authentication or administrator privileges`
      : `${currentUser.email} · ${verified ? "Email verified" : "Email not yet verified"}${admin ? " · administrator role" : ""}`;
  }
  // Tell users which email operation is pending and let them request another message.
  if (modeName === "verificationPending" && verificationEmail) {
    if (pendingAction === "recovery") {
      description.textContent = `If an account exists for ${verificationEmail}, a password reset link has been sent. Open it in the hosted website, then return here to sign in.`;
      document.querySelector("#account-resend").textContent = "Resend reset link";
    } else {
      description.textContent = `A verification link was sent to ${verificationEmail}. Open it in the hosted website, then return here to sign in.`;
      document.querySelector("#account-resend").textContent = "Resend verification email";
    }
  }
  // Move keyboard focus to the first field the user should complete.
  if (mode.email) emailInput.focus();
  else if (mode.password) passwordInput.focus();
}

// Open the native browser dialog only when it is currently closed.
function openDialog() {
  if (!dialog.open) dialog.showModal();
}

// Show the hard-coded demo credentials on this development-only screen.
function showDemoSignIn() {
  setMode("signIn");
  description.textContent = `LOCAL DEMO ONLY — Email: ${demoCredentials.email} · Password: ${demoCredentials.password}. Temporary local test: username ${localAdminTestCredentials.username} · password ${localAdminTestCredentials.password}. Neither creates an account or grants real administrator privileges.`;
}

// Replace the account button text with initials, or restore its default label.
function updateAccountButton(user) {
  if (user) {
    accountButton.textContent = (user.email || "account").slice(0, 2).toUpperCase();
    accountButton.setAttribute("aria-label", `Account: ${user.email}`);
  } else {
    accountButton.textContent = "Account";
    accountButton.setAttribute("aria-label", "Open account");
  }
}

// Prevent repeat submissions while a network request is still in progress.
function setBusy(busy) {
  submitButton.disabled = busy;
  submitButton.textContent = busy ? "Please wait…" : modes[currentMode].submit;
}

// Log the full error for developers and show a short explanation to the user.
function displayAuthError(error) {
  console.error("[TradeTracker] Account action failed.", error);
  showMessage(error.message || "The account request failed. Please try again.", "error");
}

// Remove the auth query parameter after the callback has been handled.
function clearAuthCallback() {
  const url = new URL(window.location.href);
  if (url.searchParams.has("auth")) {
    url.searchParams.delete("auth");
    history.replaceState(null, "", url);
  }
}

// Validate the selected account action and call the matching Supabase method.
async function submitAccountForm(event) {
  event.preventDefault();
  // Without Supabase, accept only the two local UI-testing logins, never real sign-in.
  if (!client) {
    const username = emailInput.value.trim().toLowerCase();
    if (
      demoEnabled &&
      currentMode === "signIn" &&
      username === localAdminTestCredentials.username &&
      passwordInput.value === localAdminTestCredentials.password
    ) {
      try {
        startLocalAdminTestSession();
        sessionStorage.removeItem("trade-tracker-guest-mode");
        window.location.reload();
      } catch (error) {
        showMessage(error.message, "error");
      }
      return;
    }
    if (
      demoEnabled &&
      currentMode === "signIn" &&
      emailInput.value.trim().toLowerCase() === demoCredentials.email &&
      passwordInput.value === demoCredentials.password
    ) {
      demoSession = true;
      currentUser = {
        email: demoCredentials.email,
        email_confirmed_at: new Date().toISOString(),
      };
      updateAccountButton(currentUser);
      setMode("account");
      showMessage("Demo sign-in successful. This local session is not real authentication.", "success");
      return;
    }
    showMessage(
      demoEnabled
        ? "Use the displayed local demo credentials. Account creation and email verification require Supabase."
        : "Account access is not configured for this deployment.",
      "error",
    );
    return;
  }
  // Use browser validation first so missing or malformed form fields are caught.
  if (!form.reportValidity()) return;

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const confirmation = confirmInput.value;
  // Require the user to type the same password twice when creating or changing one.
  if ((currentMode === "signUp" || currentMode === "updatePassword") && password !== confirmation) {
    showMessage("The passwords do not match.", "error");
    confirmInput.focus();
    return;
  }

  setBusy(true);
  try {
    // Create a Supabase user and either sign them in or ask them to verify their email.
    if (currentMode === "signUp") {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: getAuthRedirectUrl("verified"),
        },
      });
      if (error) throw error;
      verificationEmail = email;
      if (data.session) {
        currentUser = data.user;
        updateAccountButton(currentUser);
        window.location.reload();
        return;
      } else {
        pendingAction = "signup";
        setMode("verificationPending");
        showMessage("Verification email sent. Open the link to confirm your account, then return here and sign in.", "success");
      }
    // Sign in with email and password, then reload to apply the session to all page data.
    } else if (currentMode === "signIn") {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      currentUser = data.user;
      updateAccountButton(currentUser);
      window.location.reload();
      return;
    // Email a password-recovery link that returns to this page in recovery mode.
    } else if (currentMode === "resetRequest") {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: getAuthRedirectUrl("recovery"),
      });
      if (error) throw error;
      verificationEmail = email;
      pendingAction = "recovery";
      setMode("verificationPending");
      showMessage("If an account exists for that email, a password reset link has been sent.", "success");
    // Save the new password, then return to the account screen or leave guest mode.
    } else if (currentMode === "updatePassword") {
      const { data, error } = await client.auth.updateUser({ password });
      if (error) throw error;
      currentUser = data.user;
      updateAccountButton(currentUser);
      clearAuthCallback();
      if (window.TradeTrackerGuest.isGuestMode()) {
        window.TradeTrackerGuest.exitGuestMode();
        return;
      }
      setMode("account");
      showMessage("Your password was updated. Return to your app and sign in with the new password.", "success");
    }
  } catch (error) {
    // Supabase reports unverified accounts specially so the dialog can offer a resend.
    if (
      currentMode === "signIn" &&
      typeof error.message === "string" &&
      error.message.toLowerCase().includes("email not confirmed")
    ) {
      verificationEmail = email;
      pendingAction = "signup";
      setMode("verificationPending");
      showMessage("Verify your email before signing in. You can resend the verification link here.", "error");
      return;
    }
    displayAuthError(error);
  } finally {
    // Re-enable the submit button even if the request failed.
    setBusy(false);
  }
}

// Resend the appropriate email after signup or password recovery.
async function resendVerification() {
  if (!client || !verificationEmail) {
    showMessage("Enter your email address and try again.", "error");
    return;
  }
  try {
    const result = pendingAction === "recovery"
      ? await client.auth.resetPasswordForEmail(verificationEmail, {
        redirectTo: getAuthRedirectUrl("recovery"),
      })
      : await client.auth.resend({
        type: "signup",
        email: verificationEmail,
        options: { emailRedirectTo: getAuthRedirectUrl("verified") },
      });
    const { error } = result;
    if (error) throw error;
    showMessage(
      pendingAction === "recovery"
        ? "If an account exists for that email, a new password reset link has been sent."
        : "If the address needs verification, a new email has been sent.",
      "success",
    );
  } catch (error) {
    displayAuthError(error);
  }
}

// Clear the remote Supabase session, or close the local mock session if one is active.
async function signOut() {
  if (!client) {
    if (demoSession) {
      try {
        if (hasLocalAdminTestSession()) {
          endLocalAdminTestSession();
          sessionStorage.removeItem("trade-tracker-guest-mode");
          window.location.reload();
          return;
        }
      } catch (error) {
        showMessage(error.message, "error");
        return;
      }
      demoSession = false;
      currentUser = null;
      updateAccountButton(null);
      setMode("signIn");
      showMessage("Demo session ended. No real account was signed out.", "success");
    }
    return;
  }
  try {
    const { error } = await client.auth.signOut();
    if (error) throw error;
    currentUser = null;
    updateAccountButton(null);
    window.location.reload();
  } catch (error) {
    displayAuthError(error);
  }
}

// Wire each visible account action to the function that implements it.
accountButton.addEventListener("click", () => {
  if (!client && !demoEnabled) setMode("unavailable");
  else if (currentUser) setMode("account");
  else if (demoEnabled) showDemoSignIn();
  else setMode("signIn");
  openDialog();
});
document.querySelector("#account-close").addEventListener("click", () => dialog.close());
passwordToggle.addEventListener("click", () => {
  setPasswordVisibility(passwordInput, passwordToggle, passwordInput.type === "password");
});
confirmToggle.addEventListener("click", () => {
  setPasswordVisibility(confirmInput, confirmToggle, confirmInput.type === "password");
});
document.querySelector("#account-switch").addEventListener("click", () => {
  if (currentMode === "signUp" && demoEnabled) showDemoSignIn();
  else setMode(currentMode === "signUp" ? "signIn" : "signUp");
});
document.querySelector("#account-forgot").addEventListener("click", () => setMode("resetRequest"));
document.querySelector("#account-back-signin").addEventListener("click", () => setMode("signIn"));
document.querySelector("#account-resend").addEventListener("click", resendVerification);
document.querySelector("#account-signout").addEventListener("click", signOut);
continueGuestButton.addEventListener("click", () => {
  try {
    window.TradeTrackerGuest.enterGuestMode();
  } catch (error) {
    showMessage(error.message, "error");
  }
});
exitGuestButton.addEventListener("click", () => {
  try {
    window.TradeTrackerGuest.exitGuestMode();
  } catch (error) {
    showMessage(error.message, "error");
  }
});
form.addEventListener("submit", submitAccountForm);
// Clicking the backdrop closes the dialog; clicking inside it does not.
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

// Read the public account config, initialize Supabase if available, and restore callbacks.
const config = window.TRADE_TRACKER_AUTH_CONFIG;
if (config?.url && config?.anonKey) {
  try {
    // Load the account client and keep the account button updated when auth changes.
    client = await getAuthClient();
    client.auth.onAuthStateChange((event, session) => {
      currentUser = session?.user || null;
      updateAccountButton(currentUser);
      if (event === "PASSWORD_RECOVERY") {
        setMode("updatePassword");
        openDialog();
      }
    });
    // Restore any existing session and handle links that returned from an email.
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    currentUser = data.session?.user || null;
    const authCallback = new URLSearchParams(window.location.search).get("auth");
    if (authCallback === "recovery") {
      setMode("updatePassword");
      openDialog();
    }
    if (authCallback === "verified") {
      clearAuthCallback();
      setMode(currentUser ? "account" : "signIn");
      openDialog();
      showMessage(
        currentUser
          ? "Your email was verified. You can return to your app and sign in."
          : "Email verification completed. Return to your app and sign in, or sign in here.",
        "success",
      );
    }
    if (authCallback === "signin") {
      clearAuthCallback();
      setMode("signIn");
      openDialog();
    }
    updateAccountButton(currentUser);
  } catch (error) {
    // Keep the dashboard usable even if the optional account service is unavailable.
    client = null;
    console.error("[TradeTracker] Unable to initialize Supabase Auth.", error);
    setMode("unavailable");
    showMessage("Could not connect to the account service. Check the Auth configuration and try again.", "error");
  }
} else {
  // Without Supabase config, show demo screens only on local development hosts.
  demoEnabled = isLocalDevelopmentHost();
  if (demoEnabled && hasLocalAdminTestSession()) {
    demoSession = true;
    currentUser = { email: "admin1234 (local test)", email_confirmed_at: "local-test" };
    updateAccountButton(currentUser);
  }
  if (demoEnabled) {
    if (demoSession) setMode("account");
    else showDemoSignIn();
  } else {
    setMode("unavailable");
  }
  if (new URLSearchParams(window.location.search).get("auth") === "signin") {
    if (demoEnabled) showDemoSignIn();
    else setMode("unavailable");
    openDialog();
  }
}
