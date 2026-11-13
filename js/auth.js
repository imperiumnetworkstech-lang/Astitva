// ===================== Auth helpers =====================
import {
  auth, db, isAdminEmail, CONSENT_VERSION, GOOGLE_ONE_TAP_CLIENT_ID,
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, updateProfile, sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup,
  signInWithRedirect, getRedirectResult, signInWithCredential,
  reauthenticateWithPopup, reauthenticateWithCredential, EmailAuthProvider, deleteUser,
  doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp
} from "./firebase-config.js";

export function watchAuth(cb) {
  return onAuthStateChanged(auth, cb);
}

function providerOf(user) {
  return (user.providerData && user.providerData[0] && user.providerData[0].providerId) || "password";
}

export async function ensureUserDoc(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      email: user.email,
      displayName: user.displayName || user.email.split("@")[0],
      // Google accounts bring their profile photo; email sign-ups can add one on profile.html.
      photoURL: user.photoURL || null,
      provider: providerOf(user),
      createdAt: serverTimestamp(),
      role: isAdminEmail(user.email) ? "admin" : "user",
      enrolled: false,
      enrolledPlan: null,
      challengeStart: null,
      challengeProgress: {},
      testimonials: [],
      expertSessionPaid: false,
      streak: { current: 0, best: 0, lastDay: null }
    });
    return await getDoc(ref);
  }
  // Older accounts: fill in what Google already knows rather than asking again.
  const d = snap.data();
  const patch = {};
  if (!d.photoURL && user.photoURL) patch.photoURL = user.photoURL;
  if (!d.displayName && user.displayName) patch.displayName = user.displayName;
  if (!d.provider) patch.provider = providerOf(user);
  if (Object.keys(patch).length) {
    await updateDoc(ref, patch);
    return await getDoc(ref);
  }
  return snap;
}

export async function getUserDoc(uid) {
  return await getDoc(doc(db, "users", uid));
}

export async function signUp(name, email, password) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  await ensureUserDoc({ ...cred.user, displayName: name });
  // The sign-up form's checkbox is the consent; record it so they aren't asked again.
  await recordConsent(cred.user, "signup-form");
  return cred.user;
}

export async function logIn(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserDoc(cred.user);
  return cred.user;
}

// ---------------- Google ----------------
function googleProvider() {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  return p;
}

// Instagram / Facebook / LinkedIn in-app browsers are blocked by Google sign-in.
export function isInAppBrowser() {
  return /FBAN|FBAV|Instagram|LinkedInApp|Line\/|; wv\)/i.test(navigator.userAgent || "");
}

// Google sign-in uses the pop-up window. We deliberately do NOT fall back to
// signInWithRedirect when a pop-up is blocked: this site (Vercel) and the Firebase
// auth handler (astitva-f4ace.firebaseapp.com) are different domains, and Chrome,
// Safari and Firefox now block the third-party storage the redirect result needs —
// the visitor would go to Google, come back and silently not be signed in.
// A blocked pop-up is instead reported so a second tap (a fresh gesture) opens it.
// Redirect is kept only where pop-ups can't exist at all (some app web views).
export async function googleAuth() {
  let cred;
  try {
    cred = await signInWithPopup(auth, googleProvider());
  } catch (err) {
    const code = err && err.code;
    if (code === "auth/operation-not-supported-in-environment") {
      await signInWithRedirect(auth, googleProvider());
      return null; // the page navigates away
    }
    throw err;
  }
  // They are signed in now. Every portal page creates the profile too, so a slow
  // or failed write here must not turn a successful sign-in into an error.
  try { await ensureUserDoc(cred.user); }
  catch (e) { console.warn("[ASTITVA] profile will be created on the dashboard:", e && e.code); }
  return cred.user;
}

export async function completeRedirectSignIn() {
  const cred = await getRedirectResult(auth);
  if (cred && cred.user) {
    await ensureUserDoc(cred.user);
    return cred.user;
  }
  return null;
}

// Google One Tap: a "Continue as <name>" card, no popup. Only runs when
// GOOGLE_ONE_TAP_CLIENT_ID is set in firebase-config.js.
export function initOneTap(onSignedIn) {
  if (!GOOGLE_ONE_TAP_CLIENT_ID || isInAppBrowser()) return;
  const start = () => {
    if (!window.google || !google.accounts || !google.accounts.id) return;
    google.accounts.id.initialize({
      client_id: GOOGLE_ONE_TAP_CLIENT_ID,
      cancel_on_tap_outside: true,
      use_fedcm_for_prompt: true,
      callback: async (resp) => {
        try {
          const cred = await signInWithCredential(auth, GoogleAuthProvider.credential(resp.credential));
          await ensureUserDoc(cred.user);
          onSignedIn && onSignedIn(cred.user);
        } catch (e) { /* user can still use the regular button */ }
      }
    });
    google.accounts.id.prompt();
  };
  const s = document.createElement("script");
  s.src = "https://accounts.google.com/gsi/client";
  s.async = true;
  s.onload = start;
  document.head.appendChild(s);
}

export async function logOut() {
  await signOut(auth);
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

// ---------------- Consent (DPDP Act 2023 / UK GDPR) ----------------
export async function recordConsent(user, method) {
  await updateDoc(doc(db, "users", user.uid), {
    consent: { version: CONSENT_VERSION, at: serverTimestamp(), adult: true, method }
  });
}

export function hasConsent(userData) {
  return !!(userData && userData.consent && userData.consent.version === CONSENT_VERSION);
}

/**
 * Resolves once the user has given consent. Shows a blocking notice the first
 * time (and whenever CONSENT_VERSION changes). Declining signs them out.
 */
export function ensureConsent(user, userData) {
  if (hasConsent(userData)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay open consent-overlay";
    overlay.innerHTML = `
      <div class="modal consent-modal" role="dialog" aria-modal="true" aria-labelledby="consentTitle">
        <div class="consent-icon"><img src="asset/logo-mark.webp" alt=""></div>
        <h2 id="consentTitle">Before you begin</h2>
        <p>ASTITVA keeps only what's needed to run your courses:</p>
        <ul class="consent-list">
          <li><i class="bi bi-person-fill"></i><span><strong>Your account</strong> — name, email, photo (from Google if you used it).</span></li>
          <li><i class="bi bi-journal-text"></i><span><strong>Your progress</strong> — modules completed, streak, and the reflections you write.</span></li>
          <li><i class="bi bi-credit-card-fill"></i><span><strong>Payments &amp; bookings</strong> — handled by Razorpay; we never see your card.</span></li>
        </ul>
        <p class="form-hint" style="margin-bottom:16px;">We never sell your data. You can download it or delete your account any time from your profile. Full details in our <a href="privacy.html" target="_blank" style="color:var(--terracotta);font-weight:700;">Privacy Notice</a>.</p>
        <label class="consent-check"><input type="checkbox" id="consentData"><span>I agree to ASTITVA using my data for the purposes above.</span></label>
        <label class="consent-check"><input type="checkbox" id="consentAdult"><span>I'm 18 or older.</span></label>
        <button class="btn btn-primary btn-block" id="consentAccept" type="button" disabled>Agree &amp; continue</button>
        <button class="btn btn-ghost btn-block" id="consentDecline" type="button" style="margin-top:6px;">No thanks — sign me out</button>
      </div>`;
    document.body.appendChild(overlay);
    document.body.classList.add("no-scroll");
    const a = overlay.querySelector("#consentData"), b = overlay.querySelector("#consentAdult");
    const accept = overlay.querySelector("#consentAccept");
    const sync = () => { accept.disabled = !(a.checked && b.checked); };
    a.addEventListener("change", sync);
    b.addEventListener("change", sync);
    accept.addEventListener("click", async () => {
      accept.disabled = true;
      accept.textContent = "Saving…";
      try { await recordConsent(user, "in-app-notice"); } catch (e) { /* retried next visit */ }
      overlay.remove();
      document.body.classList.remove("no-scroll");
      resolve(true);
    });
    overlay.querySelector("#consentDecline").addEventListener("click", async () => {
      await logOut();
      location.href = "index.html";
    });
  });
}

// ---------------- Data rights: export + erase ----------------
function plain(value) {
  if (value && typeof value.toDate === "function") return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === "object") {
    const out = {};
    Object.keys(value).forEach(k => { out[k] = plain(value[k]); });
    return out;
  }
  return value;
}

export async function exportMyData(user) {
  const snap = await getDoc(doc(db, "users", user.uid));
  const data = snap.exists() ? snap.data() : {};
  let booking = null;
  if (data.expertBookingId) {
    try {
      const b = await getDoc(doc(db, "bookings", data.expertBookingId));
      if (b.exists()) booking = b.data();
    } catch (e) { /* skip */ }
  }
  const payload = plain({ exportedAt: new Date(), account: { uid: user.uid, email: user.email }, profileAndProgress: data, booking });
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `astitva-my-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Erase the account: re-confirm identity, anonymise the booking (payment
 * records are kept for accounting), remove any published testimonial,
 * delete the user doc, then the sign-in itself.
 */
export async function deleteMyAccount(user, password) {
  if (providerOf(user) === "google.com") {
    await reauthenticateWithPopup(user, googleProvider());
  } else {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password || ""));
  }
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  const data = snap.exists() ? snap.data() : {};
  if (data.expertBookingId) {
    try {
      await updateDoc(doc(db, "bookings", data.expertBookingId), {
        name: "Deleted account", email: "", phone: "", message: "", erasedAt: serverTimestamp()
      });
    } catch (e) { /* booking may already be gone */ }
  }
  // Published quotes use the id format admin.js testimonialId() builds.
  const quoteIds = new Set([`${user.uid}_day21`]);
  (data.testimonials || []).forEach(t => quoteIds.add(`${user.uid}_day${t.day}${t.journey ? "_" + t.journey : ""}`));
  for (const id of quoteIds) {
    try { await deleteDoc(doc(db, "testimonials", id)); } catch (e) { /* not published */ }
  }
  await deleteDoc(ref);
  try {
    Object.keys(localStorage).filter(k => k.startsWith("astitva_")).forEach(k => localStorage.removeItem(k));
  } catch (e) { /* storage unavailable */ }
  await deleteUser(user);
}

export function friendlyAuthError(err) {
  const code = err && err.code ? err.code : "";
  const map = {
    "auth/email-already-in-use": "That email is already registered — try logging in instead.",
    "auth/invalid-email": "That doesn't look like a valid email address.",
    "auth/weak-password": "Please use at least 6 characters for your password.",
    "auth/user-not-found": "No account found with that email.",
    "auth/wrong-password": "Incorrect password. Try again or reset it.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/too-many-requests": "Too many attempts — please wait a moment and try again.",
    "auth/popup-blocked": "Your browser stopped the Google window from opening. Tap Continue with Google again — if it still doesn’t open, allow pop-ups for this site.",
    "auth/network-request-failed": "Couldn’t reach Google — check your connection and try again.",
    "auth/popup-closed-by-user": "Sign-in window was closed before finishing.",
    "auth/cancelled-popup-request": "Sign-in window was closed before finishing.",
    "auth/account-exists-with-different-credential": "This email already has an account with a password — log in with your email and password instead.",
    "auth/unauthorized-domain": "Google sign-in isn't enabled for this web address yet. The site owner needs to add it under Firebase → Authentication → Settings → Authorized domains.",
    "auth/requires-recent-login": "For your security, please sign in again and then retry.",
    "auth/configuration-not-found": "Sign-in isn't switched on for this site yet. The site owner needs to enable Email/Password (and Google) sign-in in the Firebase console — see README.md, section 2.",
    "auth/operation-not-allowed": "This sign-in method isn't enabled yet. The site owner needs to turn it on in the Firebase console — see README.md, section 2."
  };
  return map[code] || (err && err.message ? err.message : "Something went wrong. Please try again.");
}
