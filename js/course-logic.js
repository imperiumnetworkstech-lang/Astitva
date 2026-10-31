// ===================== Course rules shared by the portal, journey and 21-day pages =====================
// - One module per day: module N opens once module N-1 was completed on an earlier
//   calendar day (local time). Finish today's module and the next one opens at midnight.
// - Streak: consecutive calendar days on which at least one module was completed.
// - The 21-Day Alignment Journey opens after any 7-day journey is completed, then needs payment.
// - Free access: admins get everything; an admin can grant a friend's email free
//   journeys / 21-day / 1:1 sessions (grants/{email} in Firestore).
import { db, doc, getDoc, isAdminEmail } from "./firebase-config.js";

export const JOURNEY_MODULES = 7;
export const CHALLENGE_MODULES = 21;

export function toDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === "function") return ts.toDate();
  if (ts instanceof Date) return ts;
  const d = new Date(ts);
  return isNaN(d) ? null : d;
}

// "YYYY-MM-DD" in local time — string comparison orders correctly.
export function dayKey(date = new Date()) {
  const d = toDate(date);
  if (!d) return null;
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
}

export function msUntilMidnight() {
  const d = new Date();
  d.setHours(24, 0, 0, 0);
  return d - Date.now();
}

/**
 * State of every module in a course.
 * progress: { [n]: { completed, completedAt } } — keys may be numbers or strings.
 * Returns { states: ["done"|"open"|"tomorrow"|"locked"], done, current, currentState }
 * where `current` is the first module not yet done (null when finished).
 */
export function courseState(total, progress = {}, { unlockAll = false } = {}) {
  const today = dayKey();
  const states = [];
  for (let n = 1; n <= total; n++) {
    const p = progress[n] || progress[String(n)];
    if (p && p.completed) { states.push("done"); continue; }
    if (unlockAll || n === 1) { states.push("open"); continue; }
    const prev = progress[n - 1] || progress[String(n - 1)];
    if (!(prev && prev.completed)) { states.push("locked"); continue; }
    const prevDay = dayKey(prev.completedAt);
    states.push(prevDay && prevDay >= today ? "tomorrow" : "open");
  }
  const done = states.filter(s => s === "done").length;
  const idx = states.findIndex(s => s !== "done");
  return {
    states,
    done,
    current: idx === -1 ? null : idx + 1,
    currentState: idx === -1 ? "finished" : states[idx]
  };
}

// ---------------- Streak ----------------
// Stored on the user doc as { current, best, lastDay }.
export function nextStreak(streak) {
  const today = dayKey();
  const s = streak || { current: 0, best: 0, lastDay: null };
  if (s.lastDay === today) return s;
  const current = s.lastDay === yesterdayKey() ? (s.current || 0) + 1 : 1;
  return { current, best: Math.max(s.best || 0, current), lastDay: today };
}

// What to show right now: a streak survives until the end of the day after its last module.
export function liveStreak(streak) {
  if (!streak || !streak.lastDay) return 0;
  return streak.lastDay === dayKey() || streak.lastDay === yesterdayKey() ? (streak.current || 0) : 0;
}

// Calendar days (YYYY-MM-DD) on which the user completed any module — for the profile heatmap.
export function activeDays(userData) {
  const days = new Set();
  Object.values(userData.journeys || {}).forEach(j => {
    Object.values(j.days || {}).forEach(d => { if (d.completed) days.add(dayKey(d.completedAt)); });
  });
  Object.values(userData.challengeProgress || {}).forEach(d => { if (d.completed) days.add(dayKey(d.completedAt)); });
  days.delete(null);
  return days;
}

// ---------------- Access ----------------
export async function loadGrant(user) {
  if (!user || !user.email) return null;
  try {
    const snap = await getDoc(doc(db, "grants", user.email.toLowerCase()));
    return snap.exists() ? snap.data() : null;
  } catch (e) {
    return null; // no grant, or rules not deployed yet
  }
}

export function accessFor(user, grant) {
  const admin = isAdminEmail(user && user.email);
  const g = grant || {};
  return {
    admin,
    granted: !!grant,
    freeJourneys: admin || !!g.journeys,
    freeChallenge: admin || !!g.challenge,
    freeExpert: admin || !!g.expert,
    skipOrder: admin || !!g.skipOrder
  };
}

export function completedJourneySlugs(userData) {
  return Object.entries(userData.journeys || {}).filter(([, j]) => j && j.completed).map(([slug]) => slug);
}

// The 21-day course opens after any completed 7-day journey (or an admin/grant override).
export function challengeOpen(userData, access) {
  return access.skipOrder || !!userData.enrolled || completedJourneySlugs(userData).length > 0;
}

export function challengeEnrolled(userData, access) {
  return access.admin || !!userData.enrolled;
}
