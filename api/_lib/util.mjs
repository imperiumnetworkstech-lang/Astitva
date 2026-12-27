import crypto from "node:crypto";

// Errors the browser is allowed to see, by short code (js/api.js turns them into sentences).
export class ApiError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
export const fail = (status, code) => { throw new ApiError(status, code); };

export const newId = () => crypto.randomBytes(12).toString("hex");

// Everything from the browser goes through these before it reaches the database.
export function str(v, max = 200) { return typeof v === "string" ? v.trim().slice(0, max) : ""; }
export function need(v, max) { return str(v, max) || fail(400, "missing_field"); }
export function int(v, min, max) { return Number.isInteger(v) && v >= min && v <= max ? v : fail(400, "bad_value"); }
export function email(v) {
  const e = str(v, 191).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 190 ? e : fail(400, "bad_email");
}
export function link(v) {
  const u = str(v, 1000);
  return /^https?:\/\//i.test(u) ? u : fail(400, "bad_link");
}
// Small pictures made in the browser, or a file from asset/.
export function picture(v, max = 800_000) {
  if (typeof v === "string" && v.length <= max && /^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+|asset\/[\w-]+\.webp)$/.test(v)) return v;
  fail(400, "bad_picture");
}
// Answers are saved as they are, but must be a plain object of a sensible size that Firestore can
// keep: a whole member's record has to stay under 1 MB.
export function answers(v, max = 40_000) {
  if (!v || typeof v !== "object" || Array.isArray(v)) fail(400, "bad_value");
  const ok = (x, depth) => depth < 12 && (x === null || ["string", "number", "boolean"].includes(typeof x)
    || (Array.isArray(x) ? x.every(y => !Array.isArray(y) && ok(y, depth + 1)) : Object.entries(x).every(([k, y]) => k && !/^__.*__$/.test(k) && ok(y, depth + 1))));
  if (!ok(v, 0)) fail(400, "bad_value");
  return JSON.stringify(v).length <= max ? v : fail(413, "too_long");
}

// The member's own calendar day. Their clock is trusted only to within a day of ours.
export function localDay(v) {
  const now = Date.now();
  const ok = [-1, 0, 1].map(n => new Date(now + n * 864e5).toISOString().slice(0, 10));
  return ok.includes(v) ? v : ok[1];
}
export function dayBefore(day) { return new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10); }
