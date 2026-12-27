// ===================== Who is signed in, consent, and data rights =====================
// The signed-in member ("me") is one object with everything about them: details, progress,
// bookings and what they can open. api/_lib/member.mjs fullProfile() builds it.
import { call, friendlyError } from "./api.js";
import { CONSENT_VERSION } from "./config.js";
import { firebaseConfig } from "./firebase-config.js";

export { friendlyError };

let current; // promise of the member, or of null when signed out
export async function refreshMe() {
  current = call("me").then(r => r.me);
  current.catch(() => { current = null; }); // try again next time it's asked for
  return current;
}

// Paid, but the tab closed before we could confirm it? Ask again, at most every few minutes.
async function settle(me) {
  if (!me || !me.waitingOrders.length) return me;
  let changed = false;
  for (const orderId of me.waitingOrders) {
    try {
      const key = `astitva_checked_${orderId}`;
      if (Date.now() - Number(sessionStorage.getItem(key)) < 3 * 6e4) continue;
      sessionStorage.setItem(key, Date.now());
      changed = (await call("pay.confirm", { orderId })).paid || changed;
    } catch (e) { console.warn("Couldn't check a payment", e.code); }
  }
  return changed ? refreshMe() : me;
}
let first;
export const getMe = () => (first ||= refreshMe().then(settle));

// Calls cb(me) once we know who this is: me is null when signed out. If the server can't be
// reached, the page's loading screen says so (js/boot.js), unless the page handles it itself.
export function watchAuth(cb, onError) {
  const p = getMe().then(cb);
  if (onError) p.catch(onError);
}

// ---------------- Firebase Authentication ----------------
// Loaded only when it's needed (signing in or out, emails), so ordinary pages stay light.
const SDK = "https://www.gstatic.com/firebasejs/12.17.1";
let loading = null;
function firebase() {
  loading ||= Promise.all([import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`)]).then(async ([app, fb]) => {
    const auth = fb.getAuth(app.initializeApp(firebaseConfig));
    await auth.authStateReady();
    return { fb, auth };
  });
  loading.catch(() => { loading = null; });
  return loading.catch(() => { throw Object.assign(new Error("Couldn't load Firebase"), { code: "offline" }); });
}
// Hands Firebase's pass to our server, which answers with the sign-in cookie.
const startSession = async (person, extra = {}) => call("auth.session", { idToken: await person.getIdToken(), ...extra });

export async function signUp(name, email, password) {
  const { fb, auth } = await firebase();
  const { user } = await fb.createUserWithEmailAndPassword(auth, email, password);
  fb.sendEmailVerification(user).catch(e => console.warn("Couldn't send the confirmation email", e.code));
  return startSession(user, { name, consent: true });
}
export async function logIn(email, password) {
  const { fb, auth } = await firebase();
  return startSession((await fb.signInWithEmailAndPassword(auth, email, password)).user);
}
export async function logOut() {
  await call("auth.logout");
  const { fb, auth } = await firebase();
  await fb.signOut(auth);
}
// Our cookie lasts two weeks. If this browser still knows them, sign them in again without asking.
export async function resume() {
  const { auth } = await firebase();
  return auth.currentUser ? startSession(auth.currentUser) : null;
}
export async function forgotPassword(email) {
  const { fb, auth } = await firebase();
  // Never says whether the address has an account.
  await fb.sendPasswordResetEmail(auth, email).catch(e => { if (e.code !== "auth/user-not-found") throw e; });
}
export async function sendConfirmation() {
  const { fb, auth } = await firebase();
  if (!auth.currentUser) throw Object.assign(new Error("Signed out"), { code: "signed_out" });
  await fb.sendEmailVerification(auth.currentUser);
}

// Instagram / Facebook / LinkedIn in-app browsers are blocked by Google sign-in.
export function isInAppBrowser() {
  return /FBAN|FBAV|Instagram|LinkedInApp|Line\/|; wv\)/i.test(navigator.userAgent || "");
}
// Browsers only allow Google's window straight after a click, so have everything loaded before it.
export const prepareGoogle = () => firebase();
function googleProvider(fb) {
  const p = new fb.GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  return p;
}
export async function googleAuth() {
  const { fb, auth } = await firebase();
  const { user } = await fb.signInWithPopup(auth, googleProvider(fb))
    .catch(e => { throw e.code === "auth/operation-not-allowed" ? Object.assign(e, { code: "google_off" }) : e; });
  return startSession(user);
}

// ---------------- Consent (DPDP Act 2023 / UK GDPR) ----------------
/**
 * Resolves once the member has given consent. Shows a blocking notice the first
 * time (and whenever CONSENT_VERSION changes). Declining signs them out.
 */
export function ensureConsent(me) {
  if (me.consent && me.consent.version === CONSENT_VERSION) return Promise.resolve(true);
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
        <button class="btn btn-block" id="consentAccept" type="button" disabled>Agree &amp; continue</button>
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
      try { await call("consent"); } catch (e) { /* asked again next visit */ }
      overlay.remove();
      document.body.classList.remove("no-scroll");
      resolve(true);
    });
    overlay.querySelector("#consentDecline").addEventListener("click", async () => {
      await logOut().catch(() => {});
      location.href = "index.html";
    });
  });
}

// ---------------- Data rights: export + erase ----------------
export async function exportMyData() {
  const blob = new Blob([JSON.stringify(await call("account.export"), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `astitva-my-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Asks for their password or Google account again, then the server erases everything in one go.
export async function deleteMyAccount(me, password) {
  const { fb, auth } = await firebase();
  const { user } = me.provider === "google" ? await fb.signInWithPopup(auth, googleProvider(fb))
    : await fb.signInWithEmailAndPassword(auth, me.email, password);
  await call("account.delete", { idToken: await user.getIdToken(true) });
  await fb.signOut(auth).catch(() => {});
  try {
    Object.keys(localStorage).filter(k => k.startsWith("astitva_")).forEach(k => localStorage.removeItem(k));
  } catch (e) { /* storage unavailable */ }
}
