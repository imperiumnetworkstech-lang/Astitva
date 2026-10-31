// ===================== Firebase Setup =====================
// This is the config the user supplied for the "astitva-f4ace" project.
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
  reauthenticateWithPopup,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  where,
  increment,
  arrayUnion
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA3JIi02KO1kYYV1FjuaevPINLEGtsmtLA",
  authDomain: "astitva-f4ace.firebaseapp.com",
  projectId: "astitva-f4ace",
  storageBucket: "astitva-f4ace.firebasestorage.app",
  messagingSenderId: "847180956345",
  appId: "1:847180956345:web:8a656832a10effecbcd168"
};

export const app = initializeApp(firebaseConfig);

// A second Firebase instance so an admin can create someone else's account
// (admin.html) without being signed out of their own.
let helperApp = null;
export function helperAuthAndDb() {
  if (!helperApp) helperApp = initializeApp(firebaseConfig, "admin-helper");
  return { auth: getAuth(helperApp), db: getFirestore(helperApp) };
}
export const auth = getAuth(app);
export const db = getFirestore(app);

export {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
  reauthenticateWithPopup,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  where,
  increment,
  arrayUnion
};

// Emails in this list get free, unlocked access to everything (no payment gates)
// and can open admin.html. Add more emails as needed.
export const ADMIN_EMAILS = [
  "avanteiapvtltd@gmail.com"
];

export function isAdminEmail(email) {
  if (!email) return false;
  return ADMIN_EMAILS.map(e => e.toLowerCase()).includes(email.toLowerCase());
}

// ---- Payment / integration placeholders ----
// Replace these before going live. See README.md for setup steps.
export const RAZORPAY_KEY_ID = "YOUR_RAZORPAY_KEY_ID";
export const ZOOM_JOIN_URL = "https://zoom.us/wc/join/YOUR_MEETING_ID"; // Zoom web-client join link
export const CALENDLY_URL = "https://calendly.com/YOUR-HANDLE/1-1-session";
// Optional: Google One Tap on the login page and homepage. Paste the *Web client ID*
// from Firebase Console -> Authentication -> Sign-in method -> Google -> Web SDK
// configuration (it ends in .apps.googleusercontent.com). Leave empty to disable.
export const GOOGLE_ONE_TAP_CLIENT_ID = "";

// Bump when the privacy notice changes materially — everyone is asked to
// consent again on their next visit (DPDP Act 2023 / UK GDPR).
export const CONSENT_VERSION = "2026-11";

export const PRICING = {
  journey: { amount: 47, label: "7-Day Journey", duration: 7 },
  founding: { amount: 47, seatsTotal: 50, label: "Founding Cohort" },
  standard: { amount: 147, label: "Standard" },
  expertSession: { amount: 247, label: "1:1 Session with Murti", duration: 60 },
  freeTaster: { seatsTotal: 10, duration: 30, label: "Free 1:1 Taster Session" }
};
