// ===================== Talking to the server =====================
// call("name", { ...details }) runs one action from api/_lib/router.mjs. When it can't be
// done it throws an Error whose .code says why; friendlyError() turns that into a sentence.
import { CONTACT_EMAIL } from "./config.js";

export async function call(name, details = {}) {
  let res, data;
  try {
    res = await fetch("/api", {
      method: "POST", credentials: "same-origin",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ ...details, do: name })
    });
    data = await res.json();
  } catch (e) {
    // No JSON back: offline, or the pages were opened without the server (e.g. VS Code's Go Live).
    throw Object.assign(new Error("Couldn't reach the server"), { code: "offline" });
  }
  if (!res.ok) throw Object.assign(new Error(data.error), { code: data.error });
  return data;
}

const MESSAGES = {
  offline: "Couldn't reach ASTITVA. Check your connection and try again.",
  signed_out: "You've been signed out. Please log in again.",
  not_connected: "ASTITVA isn't connected to its accounts yet. Please try again later.",
  email_taken: "That email is already registered. Try logging in instead.",
  bad_email: "That doesn't look like a valid email address.",
  weak_password: "Please use at least 6 characters for your password.",
  wrong_login: "Incorrect email or password.",
  wrong_password: "We couldn't confirm it's you. Please try again.",
  too_many_tries: "Too many attempts. Please wait a few minutes and try again.",
  email_off: "Email and password sign-in isn't switched on yet. Please use Google.",
  google_off: "Google sign-in isn't switched on yet. Please use your email below.",
  google_closed: "The Google window was closed before finishing.",
  google_blocked: "Your browser stopped the Google window from opening. Tap the button again, or allow pop-ups for this site.",
  site_not_allowed: "Google sign-in isn't allowed on this web address yet. Please use your email below.",
  payments_off: "Online payment isn't switched on yet. Please check back soon.",
  not_for_sale: "This isn't on sale at the moment.",
  seats_gone: "Those places have just been taken. Reload the page to see what's available.",
  already_booked: "You already have a session request. Reload the page to see it.",
  missing_field: "Please fill in every field.",
  bad_picture: "That picture couldn't be used. Please try another."
};
// Firebase's own error names, in ours.
const FIREBASE = {
  "auth/email-already-in-use": "email_taken", "auth/invalid-email": "bad_email", "auth/weak-password": "weak_password",
  "auth/password-does-not-meet-requirements": "weak_password", "auth/invalid-credential": "wrong_login", "auth/wrong-password": "wrong_login",
  "auth/user-not-found": "wrong_login", "auth/user-mismatch": "wrong_password", "auth/too-many-requests": "too_many_tries",
  "auth/network-request-failed": "offline", "auth/popup-closed-by-user": "google_closed", "auth/cancelled-popup-request": "google_closed",
  "auth/popup-blocked": "google_blocked", "auth/unauthorized-domain": "site_not_allowed"
};
export const errorCode = (e) => FIREBASE[e && e.code] || (e && e.code);
export const friendlyError = (e) => MESSAGES[errorCode(e)] || "Something went wrong. Please try again.";
