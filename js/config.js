// ===================== Settings shared by the pages and the server =====================
// Nothing secret belongs here: anyone can read this file. The Firebase settings are in
// js/firebase-config.js; keys go in .env on your computer and in Vercel's Environment Variables (see README.md, section 2).

// ---- Links to replace before going live (README.md, section 4) ----
export const ZOOM_JOIN_URL = "https://zoom.us/wc/join/YOUR_MEETING_ID"; // Zoom web-client join link
export const CALENDLY_URL = "https://calendly.com/YOUR-HANDLE/1-1-session";

// Shown when something needs a person to sort it out.
export const CONTACT_EMAIL = "avanteiapvtltd@gmail.com";

// Bump when the privacy notice changes materially — everyone is asked to
// consent again on their next visit (DPDP Act 2023 / UK GDPR).
export const CONSENT_VERSION = "2026-12";

// The server charges these prices too. terms.html and login.html also mention them.
export const PRICING = {
  journey: { amount: 47, label: "7-Day Journey", duration: 7 },
  founding: { amount: 47, seatsTotal: 50, label: "Founding Cohort" },
  standard: { amount: 147, label: "Standard" },
  expertSession: { amount: 247, label: "1:1 Session with Murti", duration: 60 },
  freeTaster: { seatsTotal: 10, duration: 30, label: "Free 1:1 Taster Session" }
};
