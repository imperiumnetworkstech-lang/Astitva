// The one place that connects to Firebase: Authentication (accounts) and Firestore (the database).
// It needs the private key file from Firebase (README.md, section 2). On your computer that file sits
// in this folder; on Vercel its contents go in the FIREBASE_SERVICE_ACCOUNT setting.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { initializeFirestore, FieldPath, Timestamp } from "firebase-admin/firestore";
import { ApiError } from "./util.mjs";
import { firebaseConfig } from "../../js/firebase-config.js";

const { projectId } = firebaseConfig;
const emulated = !!process.env.FIRESTORE_EMULATOR_HOST; // only used when testing

function privateKey() {
  let text = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!text && !process.env.VERCEL) {
    const folder = join(import.meta.dirname, "..", "..");
    // ".firebase-key.json" comes first: its dot keeps VS Code's Go Live from sharing it.
    const names = readdirSync(folder), file = [".firebase-key.json", "firebase-key.json"].find(f => names.includes(f)) || names.find(f => /firebase-adminsdk.*\.json$/i.test(f));
    if (file) text = readFileSync(join(folder, file), "utf8");
  }
  if (!text) throw Object.assign(new ApiError(503, "not_connected"), { why: "The Firebase private key file is missing." });
  let key;
  try { key = JSON.parse(text); } catch { throw Object.assign(new ApiError(503, "not_connected"), { why: "The Firebase private key isn't complete. Copy the whole file, from { to }." }); }
  if (key.project_id !== projectId) throw Object.assign(new ApiError(503, "not_connected"), { why: `The private key belongs to "${key.project_id}" but js/firebase-config.js says "${projectId}".` });
  return key;
}

let ready = null;
export function connect() {
  if (!ready) {
    const app = initializeApp(emulated ? { projectId } : { credential: cert(privateKey()), projectId });
    ready = { auth: getAuth(app), db: initializeFirestore(app, { preferRest: !emulated }) };
    ready.db.settings({ ignoreUndefinedProperties: true });
  }
  return ready;
}
export const auth = () => connect().auth;
export const col = (name) => connect().db.collection(name);
export const transaction = (fn) => connect().db.runTransaction(fn);
export const batch = () => connect().db.batch();

// Firestore's own dates become ordinary text dates, however deep they are.
export function plain(v) {
  if (v instanceof Timestamp) return v.toDate().toISOString();
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  return v;
}
// A record as a simple object with its id, or null when there isn't one.
export const out = (snap) => snap.exists ? { ...plain(snap.data()), id: snap.id } : null;
export const get = async (name, id) => out(await col(name).doc(id).get());
export const list = async (query) => (await query.get()).docs.map(out);
export const count = async (query) => (await query.count().get()).data().count;
export const newest = (rows) => rows.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

// Several people by id: { id: record }
export async function people(ids) {
  const wanted = [...new Set(ids.filter(Boolean))];
  if (!wanted.length) return {};
  const snaps = await connect().db.getAll(...wanted.map(id => col("users").doc(id)), { fieldMask: ["displayName", "email"] });
  return Object.fromEntries(snaps.filter(s => s.exists).map(s => [s.id, s.data()]));
}

// update(ref, [["journeys", slug, "completed"], true], ...) changes only those parts of a record.
export const changes = (...pairs) => pairs.flatMap(([path, value]) => [new FieldPath(...path.map(String)), value]);

// Browsers must never reach the database directly (firestore.rules). true = locked, as it should be.
export async function rulesLocked() {
  if (emulated) return true;
  const res = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/meta/check`);
  return res.status === 403;
}
