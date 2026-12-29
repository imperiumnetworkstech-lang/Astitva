// Accounts. Firebase Authentication keeps the passwords, does Google sign-in and sends the emails.
// After signing in, the browser swaps Firebase's pass for a cookie, which every request brings back.
import { auth, col, out } from "./firebase.mjs";
import { fail, str } from "./util.mjs";
import { CONSENT_VERSION } from "../../js/config.js";

const COOKIE = "astitva_session", DAYS = 14; // 14 is the longest Firebase allows; js/auth.js renews it

// Admins have the role "admin" on their Firebase account (make-admin.bat sets it). Only this server can change it.
const isAdmin = (account) => account.customClaims?.role === "admin";
export const listAdmins = async () => (await auth().listUsers(1000)).users.filter(isAdmin).map(a => ({ uid: a.uid, email: a.email || "" }));
export const setAdmin = (uid, on) => auth().setCustomUserClaims(uid, on ? { role: "admin" } : null);

// Confirming emails is switched off for now, at the owner's request. Switch it on before opening to the
// public: without it, whoever signs up first with a gifted member's email gets their free access.
export const confirmEmails = process.env.REQUIRE_EMAIL_CONFIRMATION === "1";

function setCookie(ctx, value, seconds) {
  ctx.cookie = `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${ctx.secure ? "; Secure" : ""}`;
}
export const endSession = (ctx) => setCookie(ctx, "", 0);

// "Not a valid pass" means signed out. Anything else (no internet, no key) is a real error.
const refused = (e) => { if (String(e.code).startsWith("auth/") && e.code !== "auth/internal-error") return null; throw e; };

async function addRecord(account, name) {
  const user = {
    email: account.email.toLowerCase(), displayName: str(name, 120) || account.displayName || account.email.split("@")[0],
    photoURL: account.photoURL || null, createdAt: new Date(), streak: { current: 0, best: 0, lastDay: null }
  };
  await col("users").doc(account.uid).create(user).catch(e => { if (e.code !== 6) throw e; }); // 6: another tab just made it
}

// Everything about one person: their Firebase account plus their record in the "users" collection.
async function load(uid, signedInAt, name) {
  const ref = col("users").doc(uid);
  const [account, first] = await Promise.all([auth().getUser(uid).catch(refused), ref.get()]);
  if (!account || account.disabled || !account.email) return null;
  // A new password signs everyone else out.
  if (account.tokensValidAfterTime && Date.parse(account.tokensValidAfterTime) > signedInAt * 1000) return null;
  let snap = first;
  if (!snap.exists) { await addRecord(account, name); snap = await ref.get(); }
  const verified = account.emailVerified || !confirmEmails;
  const email = account.email.toLowerCase(), has = (id) => account.providerData.some(p => p.providerId === id);
  if (snap.get("email") !== email) await ref.update({ email });
  return {
    ref, data: out(snap), id: uid, email, verified,
    google: has("google.com") && !has("password"),
    admin: isAdmin(account)
  };
}

export async function currentUser(ctx) {
  const cookie = (ctx.cookies.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w.-]+)`)) || [])[1];
  if (!cookie) return null;
  const pass = await auth().verifySessionCookie(cookie).catch(refused);
  return pass && load(pass.uid, pass.auth_time);
}

async function readPass(b) {
  const token = typeof b.idToken === "string" ? b.idToken.slice(0, 10_000) : "";
  return { token, pass: await auth().verifyIdToken(token || "none").catch(refused) || fail(401, "signed_out") };
}

export const open = {
  async "auth.session"(ctx, b) {
    const { token, pass } = await readPass(b);
    const user = await load(pass.uid, pass.auth_time, b.name) || fail(401, "signed_out");
    if (b.consent === true) await saveConsent(user, "signup-form");
    setCookie(ctx, await auth().createSessionCookie(token, { expiresIn: DAYS * 864e5 }), DAYS * 86400);
    return { admin: user.admin, confirmed: user.verified };
  },
  async "auth.logout"(ctx) {
    endSession(ctx);
    return {};
  }
};

export const saveConsent = (user, method) => user.ref.update({ consent: { version: CONSENT_VERSION, at: new Date(), adult: true, method } });

// Admin: make someone's account for them. The link lets them choose a password.
export async function createLogin(address, name) {
  if (await auth().getUserByEmail(address).catch(refused)) return { created: false };
  await addRecord(await auth().createUser({ email: address, displayName: name || address.split("@")[0] }), name);
  return { created: true, link: await auth().generatePasswordResetLink(address) };
}

// Asked again before an account is erased: they must have signed in within the last five minutes.
export async function confirmIdentity(user, b) {
  const { pass } = await readPass(b);
  if (pass.uid !== user.id || Date.now() / 1000 - pass.auth_time > 300) fail(403, "wrong_password");
}
export const eraseAccount = (id) => auth().deleteUser(id);
