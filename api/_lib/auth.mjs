// Accounts: sign up, log in, Google, password links, sessions.
import crypto from "node:crypto";
import { promisify } from "node:util";
import { one, run, insert, transaction } from "./db.mjs";
import { ApiError, fail, newId, sha256, str, email as readEmail } from "./util.mjs";
import { mailReady, sendPasswordLink } from "./mail.mjs";
import { CONSENT_VERSION } from "../../js/config.js";

const DAY = 864e5, SESSION_DAYS = 60, COOKIE = "astitva_session";
const scrypt = promisify(crypto.scrypt);

// ---------------- Passwords ----------------
async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await scrypt(password, salt, 64)).toString("base64")}`;
}
const NOBODY = await hashPassword(newId()); // compared against when there's no account, so both cases take as long
async function passwordMatches(password, stored) {
  const [, salt, hash] = (stored || NOBODY).split("$");
  const same = crypto.timingSafeEqual(await scrypt(password, Buffer.from(salt, "base64"), 64), Buffer.from(hash, "base64"));
  return same && !!stored;
}
function readPassword(v) {
  if (typeof v !== "string" || v.length < 6) fail(400, "weak_password");
  return v.length <= 200 ? v : fail(400, "bad_value");
}

// Counts a try, and refuses once there have been too many in the time window.
async function throttle(key, max, minutes) {
  const now = new Date(), since = new Date(now - minutes * 6e4), id = sha256(key);
  await run(`INSERT INTO login_attempts (attempt_key, attempts, window_start) VALUES (?, 1, ?)
    ON DUPLICATE KEY UPDATE attempts = IF(window_start < ?, 1, attempts + 1), window_start = IF(window_start < ?, ?, window_start)`, [id, now, since, since, now]);
  if ((await one("SELECT attempts FROM login_attempts WHERE attempt_key = ?", [id])).attempts > max) fail(429, "too_many_tries");
}

// ---------------- Sessions ----------------
function setCookie(ctx, value, seconds) {
  ctx.cookie = `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${ctx.secure ? "; Secure" : ""}`;
}
async function startSession(ctx, userId) {
  const token = crypto.randomBytes(32).toString("base64url"), now = new Date();
  await run("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)", [sha256(token), userId, now, new Date(+now + SESSION_DAYS * DAY)]);
  await run("DELETE FROM sessions WHERE expires_at < ?", [now]);
  setCookie(ctx, token, SESSION_DAYS * 86400);
}
export async function currentUser(ctx) {
  const token = (ctx.cookies.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`)) || [])[1];
  if (!token) return null;
  const hash = sha256(token);
  const user = await one("SELECT u.*, s.expires_at AS session_ends FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?", [hash, new Date()]);
  // Regular visitors stay signed in.
  if (user && user.session_ends - Date.now() < SESSION_DAYS * DAY / 2) {
    await run("UPDATE sessions SET expires_at = ? WHERE token_hash = ?", [new Date(Date.now() + SESSION_DAYS * DAY), hash]);
    setCookie(ctx, token, SESSION_DAYS * 86400);
  }
  return user ? { ...user, session: hash } : null;
}

// ---------------- Signing in ----------------
async function addUser(u) {
  const row = { id: newId(), role: "member", created_at: new Date(), ...u };
  try {
    await insert("users", row);
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") fail(409, "email_taken");
    throw e;
  }
  return row.id;
}

// What Google says about the person holding this pass, once we're sure it was issued to this site.
async function googleProfile(accessToken) {
  const id = process.env.GOOGLE_CLIENT_ID;
  if (!id) fail(503, "google_off");
  const token = str(accessToken, 4000);
  if (!token) fail(400, "missing_field");
  const info = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`).then(r => r.ok ? r.json() : null);
  if (!info || info.aud !== id || !info.sub || !info.email || String(info.email_verified) !== "true") fail(401, "google_refused");
  const more = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${token}` } }).then(r => r.ok ? r.json() : {});
  return { googleId: info.sub, email: info.email.toLowerCase(), name: str(more.name, 120), photo: /^https:\/\//.test(more.picture || "") ? str(more.picture, 1000) : null };
}

export const open = {
  async "auth.signup"(ctx, b) {
    await throttle(`signup:${ctx.ip}`, 20, 60);
    const address = readEmail(b.email), password = readPassword(b.password);
    if (b.consent !== true) fail(400, "consent_needed");
    const now = new Date();
    const id = await addUser({ email: address, name: str(b.name, 120) || address.split("@")[0], password_hash: await hashPassword(password), consent_version: CONSENT_VERSION, consent_at: now, consent_method: "signup-form" });
    await startSession(ctx, id);
    return {};
  },
  async "auth.login"(ctx, b) {
    const address = str(b.email, 190).toLowerCase(), key = `login:${address}:${ctx.ip}`;
    await throttle(`login-ip:${ctx.ip}`, 60, 15);
    await throttle(`login-email:${address}`, 100, 60);
    await throttle(key, 10, 15);
    const user = await one("SELECT id, role, password_hash FROM users WHERE email = ?", [address]);
    if (!await passwordMatches(typeof b.password === "string" ? b.password.slice(0, 200) : "", user && user.password_hash)) fail(401, "wrong_login");
    await run("DELETE FROM login_attempts WHERE attempt_key = ?", [sha256(key)]);
    await startSession(ctx, user.id);
    return { admin: user.role === "admin" };
  },
  async "auth.google"(ctx, b) {
    await throttle(`google:${ctx.ip}`, 60, 15);
    const g = await googleProfile(b.accessToken);
    let user = await one("SELECT * FROM users WHERE google_id = ?", [g.googleId]);
    if (!user) {
      user = await one("SELECT * FROM users WHERE email = ?", [g.email]);
      if (user) {
        // Google has proved who owns this address. If nobody had before, whoever set the
        // password may not be the owner, so that password and its sessions stop working.
        await transaction(async (c) => {
          if (!user.email_verified) await run("DELETE FROM sessions WHERE user_id = ?", [user.id], c);
          await run("UPDATE users SET google_id = ?, email_verified = 1, photo = COALESCE(photo, ?), password_hash = IF(?, password_hash, NULL) WHERE id = ?", [g.googleId, g.photo, user.email_verified ? 1 : 0, user.id], c);
        });
      }
    }
    await startSession(ctx, user ? user.id : await addUser({ email: g.email, google_id: g.googleId, email_verified: 1, name: g.name || g.email.split("@")[0], photo: g.photo }));
    return { admin: user?.role === "admin" };
  },
  async "auth.logout"(ctx) {
    const user = await currentUser(ctx);
    if (user) await run("DELETE FROM sessions WHERE token_hash = ?", [user.session]);
    setCookie(ctx, "", 0);
    return {};
  },
  // Always the same answer, so it can't be used to find out who has an account.
  async "auth.forgot"(ctx, b) {
    await throttle(`forgot:${ctx.ip}`, 10, 60);
    const address = readEmail(b.email);
    await throttle(`forgot-email:${address}`, 5, 60);
    if (!mailReady() && process.env.VERCEL) fail(503, "mail_off");
    const user = await one("SELECT id, email, name FROM users WHERE email = ?", [address]);
    if (user) {
      const url = await passwordLink(ctx, user.id, 1);
      if (mailReady()) await sendPasswordLink(user, url, "1 hour").catch(e => console.error("Email failed:", e.message));
      else console.log(`\nPassword link for ${user.email} (email isn't set up yet):\n${url}\n`);
    }
    return { emailed: mailReady() };
  },
  async "auth.reset"(ctx, b) {
    await throttle(`reset:${ctx.ip}`, 30, 60);
    const password = await hashPassword(readPassword(b.password));
    const hash = sha256(str(b.token, 100));
    const userId = await transaction(async (c) => {
      const r = await one("SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > ? FOR UPDATE", [hash, new Date()], c);
      if (!r) throw new ApiError(410, "link_expired");
      await run("UPDATE users SET password_hash = ?, email_verified = 1 WHERE id = ?", [password, r.user_id], c);
      await run("DELETE FROM password_resets WHERE user_id = ?", [r.user_id], c);
      await run("DELETE FROM sessions WHERE user_id = ?", [r.user_id], c);
      return r.user_id;
    });
    await startSession(ctx, userId);
    return { admin: (await one("SELECT role FROM users WHERE id = ?", [userId])).role === "admin" };
  }
};

async function passwordLink(ctx, userId, hours) {
  const token = crypto.randomBytes(32).toString("base64url");
  await run("DELETE FROM password_resets WHERE expires_at < ?", [new Date()]);
  await run("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)", [sha256(token), userId, new Date(Date.now() + hours * 36e5)]);
  return `${ctx.site}/login.html#reset-${token}`;
}

// Admin: make someone's account for them. If email isn't set up, the admin gets the link to pass on.
export async function createLogin(ctx, address, name) {
  if (await one("SELECT 1 FROM users WHERE email = ?", [address])) return { created: false };
  const id = await addUser({ email: address, name: name || address.split("@")[0], created_by_admin: 1 });
  const url = await passwordLink(ctx, id, 24 * 7);
  let emailed = false;
  if (mailReady()) emailed = await sendPasswordLink({ email: address, name }, url, "7 days").then(() => true, e => { console.error("Email failed:", e.message); return false; });
  return { created: true, emailed, link: emailed ? null : url };
}

// Asked again before an account is erased.
export async function confirmIdentity(user, b) {
  if (user.password_hash) {
    await throttle(`delete:${user.id}`, 10, 15);
    if (!await passwordMatches(typeof b.password === "string" ? b.password.slice(0, 200) : "", user.password_hash)) fail(403, "wrong_password");
  } else if ((await googleProfile(b.accessToken)).googleId !== user.google_id) fail(403, "google_refused");
}
export const endSession = (ctx) => setCookie(ctx, "", 0);
