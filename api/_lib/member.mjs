// What members (and visitors) can load and save.
import { rows, one, run, insert, updateById, json, transaction } from "./db.mjs";
import { fail, newId, str, need, int, answers, picture, localDay, dayBefore, email as readEmail } from "./util.mjs";
import { confirmIdentity, currentUser, endSession } from "./auth.mjs";
import { PRICING, CONSENT_VERSION } from "../../js/config.js";
import { getJourney, LIFE_AREAS } from "../../js/journeys-data.js";
import { PILLARS } from "../../js/life-assessment-data.js";

const iso = (d) => d ? d.toISOString() : null;
const marks = (list) => list.map(() => "?").join(",");

// ---------------- Who may open what ----------------
export async function accessOf(user) {
  const g = await one("SELECT * FROM free_access WHERE email = ?", [user.email]);
  const admin = user.role === "admin";
  return {
    admin, granted: !!g,
    freeJourneys: admin || !!g?.journeys, freeChallenge: admin || !!g?.challenge,
    freeExpert: admin || !!g?.expert, skipOrder: admin || !!g?.skip_order
  };
}
export async function challengeIsOpen(user, access) {
  return access.skipOrder || !!await one("SELECT 1 FROM journeys WHERE user_id = ? AND completed_at IS NOT NULL LIMIT 1", [user.id]);
}
// Counted from payments, so a seat stays taken even if that member later deletes their account.
export const foundingTaken = async () => (await one("SELECT COUNT(*) AS n FROM payments WHERE kind = 'challenge' AND item = 'founding' AND status = 'paid'")).n;
export const tastersTaken = async () => (await one("SELECT COUNT(*) AS n FROM bookings WHERE type = 'taster'")).n;
const ownsCourse = async (user, id) => user.role === "admin" || !!await one("SELECT 1 FROM course_members WHERE user_id = ? AND course_id = ? AND active = 1", [user.id, id]);

// ---------------- A member's whole record, as the pages use it ----------------
export function bookingOut(b) {
  return {
    id: b.id, uid: b.user_id, type: b.type, name: b.name, email: b.email, phone: b.phone, area: b.area,
    preferredDate: b.preferred_date, preferredTime: b.preferred_time, message: b.message, status: b.status,
    paid: !!b.paid, free: !!b.is_free, confirmationEmailSentAt: iso(b.confirmation_sent), createdAt: iso(b.created_at)
  };
}
export async function fullProfile(user) {
  const id = [user.id];
  const [access, js, jDays, member, cDays, lessons, life, bookings, waiting] = await Promise.all([
    accessOf(user),
    rows("SELECT * FROM journeys WHERE user_id = ?", id),
    rows("SELECT * FROM journey_days WHERE user_id = ?", id),
    one("SELECT * FROM challenge_members WHERE user_id = ?", id),
    rows("SELECT * FROM challenge_days WHERE user_id = ?", id),
    rows("SELECT p.*, l.course_id FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id WHERE p.user_id = ?", id),
    one("SELECT * FROM life_assessments WHERE user_id = ?", id),
    rows("SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC, id", id),
    rows("SELECT order_id FROM payments WHERE user_id = ? AND status = 'created' AND order_id LIKE 'order%' AND created_at > ? ORDER BY created_at DESC LIMIT 3", [user.id, new Date(Date.now() - 864e5)])
  ]);
  const journeys = {}, challengeProgress = {}, courses = {};
  for (const j of js) {
    journeys[j.journey] = {
      paid: true, started: !!j.started_at, startedAt: iso(j.started_at), completed: !!j.completed_at, completedAt: iso(j.completed_at),
      preAssessment: json(j.pre_assessment), postAssessment: json(j.post_assessment), days: {}
    };
  }
  for (const d of jDays) journeys[d.journey].days[d.day] = { ...json(d.answers), completed: true, completedAt: iso(d.completed_at) };
  for (const d of cDays) challengeProgress[d.day] = { ...json(d.answers), completed: true, completedAt: iso(d.completed_at) };
  for (const l of lessons) (courses[l.course_id] ||= { done: {} }).done[l.lesson_id] = { at: iso(l.completed_at), answers: json(l.answers) };
  return {
    uid: user.id, email: user.email, displayName: user.name, photoURL: user.photo, provider: user.google_id && !user.password_hash ? "google" : "password",
    phone: user.phone, city: user.city, about: user.about || "", createdAt: iso(user.created_at),
    nominee: user.nominee_name || user.nominee_email ? { name: user.nominee_name, email: user.nominee_email } : null,
    consent: user.consent_version ? { version: user.consent_version, at: iso(user.consent_at) } : null,
    streak: { current: user.streak_current, best: user.streak_best, lastDay: user.streak_last_day },
    affirmations: { days: user.affirm_days, lastDay: user.affirm_last_day },
    journeys, courses,
    enrolled: !!member, enrolledPlan: member && member.plan, challengeProgress, challengeCompleted: !!challengeProgress[21],
    lifeAssessment: life && { scores: json(life.scores), overall: life.overall, completedAt: iso(life.completed_at) },
    booking: bookings[0] ? bookingOut(bookings[0]) : null, usedFreeTaster: bookings.some(b => b.type === "taster"),
    waitingOrders: waiting.map(w => w.order_id), access
  };
}

// ---------------- Courses: the shop window never includes videos or tasks ----------------
export async function coursesOut(list) {
  if (!list.length) return [];
  const lessons = await rows(`SELECT id, course_id, title FROM lessons WHERE course_id IN (${marks(list)}) ORDER BY position`, list.map(c => c.id));
  return list.map(c => ({
    id: c.id, title: c.title, summary: c.summary, about: c.about || "", cover: c.cover, price: c.price, currency: c.currency,
    published: !!c.published, createdAt: iso(c.created_at), lessons: lessons.filter(l => l.course_id === c.id).map(l => ({ id: l.id, title: l.title }))
  }));
}
export async function courseContent(id) {
  const [lessons, tasks] = await Promise.all([
    rows("SELECT id, video_url, note FROM lessons WHERE course_id = ?", [id]),
    rows("SELECT t.* FROM lesson_tasks t JOIN lessons l ON l.id = t.lesson_id WHERE l.course_id = ? ORDER BY t.position", [id])
  ]);
  return Object.fromEntries(lessons.map(l => [l.id, {
    video: l.video_url, note: l.note || "", tasks: tasks.filter(t => t.lesson_id === l.id).map(t => ({ id: t.id, type: t.type, text: t.text }))
  }]));
}

export const open = {
  async "me"(ctx) {
    const user = await currentUser(ctx);
    return { me: user ? await fullProfile(user) : null };
  },
  async "site"() { return { googleClientId: process.env.GOOGLE_CLIENT_ID || "" }; },
  async "home"() {
    const quotes = await rows("SELECT t.text, t.day, t.journey_title, u.name FROM testimonials t JOIN users u ON u.id = t.user_id WHERE t.published_at IS NOT NULL AND t.share_ok = 1 ORDER BY t.published_at DESC LIMIT 6");
    return {
      foundingTaken: await foundingTaken(), tastersTaken: await tastersTaken(),
      // First name only: that's what the member agreed to.
      testimonials: quotes.map(t => ({ text: t.text, day: t.day, journeyTitle: t.journey_title, name: t.name.trim().split(" ")[0] || "A founding member" }))
    };
  },
  async "courses.shelf"(ctx) {
    const user = await currentUser(ctx);
    const owned = user ? (await rows("SELECT course_id FROM course_members WHERE user_id = ? AND active = 1", [user.id])).map(r => r.course_id) : [];
    const list = await rows(`SELECT * FROM courses WHERE published = 1 ${owned.length ? `OR id IN (${marks(owned)})` : ""} ORDER BY created_at DESC`, owned);
    return { courses: await coursesOut(list), owned };
  },
  async "courses.open"(ctx, b) {
    const user = await currentUser(ctx), id = str(b.id, 40);
    const row = await one("SELECT * FROM courses WHERE id = ?", [id]);
    const owned = !!(row && user && await ownsCourse(user, id));
    if (!row || !(row.published || owned)) return { course: null };
    return { course: (await coursesOut([row]))[0], owned, content: owned ? await courseContent(id) : null };
  }
};

// ---------------- Saving progress ----------------
// A module or lesson finished today keeps the streak going. Runs inside the same transaction.
async function countToday(userId, today, c) {
  const u = await one("SELECT streak_current, streak_best, streak_last_day FROM users WHERE id = ? FOR UPDATE", [userId], c);
  if (u.streak_last_day === today) return;
  const current = u.streak_last_day === dayBefore(today) ? u.streak_current + 1 : 1;
  await run("UPDATE users SET streak_current = ?, streak_best = ?, streak_last_day = ? WHERE id = ?", [current, Math.max(u.streak_best, current), today, userId], c);
}
async function keepTestimonial(userId, t, c) {
  const text = str(t.text, 3000);
  if (!text) return;
  // Changed words need the admin's approval again.
  await run(`INSERT INTO testimonials (user_id, journey, journey_title, day, text, share_ok, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE published_at = NULL, text = VALUES(text), share_ok = VALUES(share_ok)`, [userId, t.journey || "", t.title || "", t.day, text, t.shareOk === true ? 1 : 0, new Date()], c);
}
const journeyRow = (user, slug) => one("SELECT * FROM journeys WHERE user_id = ? AND journey = ?", [user.id, slug]);
function checkIn(v) {
  if (!v || !Array.isArray(v.answers) || !v.answers.length || v.answers.length > 20 || !v.answers.every(n => Number.isInteger(n) && n >= 1 && n <= 5)) fail(400, "bad_value");
  return JSON.stringify({ answers: v.answers, avg: v.answers.reduce((a, n) => a + n, 0) / v.answers.length, output: str(v.output, 200), completedAt: new Date().toISOString() });
}

export const member = {
  // ---- 7-day journeys ----
  async "journey.claim"(ctx, b, user) { // free access only; paying goes through pay.start
    const j = getJourney(str(b.journey, 64)) || fail(404, "unknown_journey");
    if (!(await accessOf(user)).freeJourneys) fail(403, "not_yours");
    await run("INSERT IGNORE INTO journeys (user_id, journey, owned_at) VALUES (?, ?, ?)", [user.id, j.slug, new Date()]);
    return {};
  },
  async "journey.start"(ctx, b, user) {
    const slug = str(b.journey, 64), row = await journeyRow(user, slug) || fail(403, "not_yours");
    if (!row.started_at) await run("UPDATE journeys SET started_at = ?, pre_assessment = ? WHERE user_id = ? AND journey = ?", [new Date(), checkIn(b.assessment), user.id, slug]);
    return {};
  },
  async "journey.day"(ctx, b, user) {
    const slug = str(b.journey, 64), day = int(b.day, 1, 7), row = await journeyRow(user, slug);
    if (!row?.started_at) fail(403, "not_yours");
    if (day > 1 && user.role !== "admin" && !await one("SELECT 1 FROM journey_days WHERE user_id = ? AND journey = ? AND day = ?", [user.id, slug, day - 1])) fail(403, "not_open_yet");
    const text = answers(b.answers), share = b.answers.activity?.share;
    await transaction(async (c) => {
      await run("INSERT INTO journey_days (user_id, journey, day, completed_at, answers) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE answers = VALUES(answers)", [user.id, slug, day, new Date(), text], c);
      await countToday(user.id, localDay(b.today), c);
      if (day === 7 && share) await keepTestimonial(user.id, { journey: slug, title: getJourney(slug)?.title, day, text: share.text, shareOk: share.shareOk }, c);
    });
    return {};
  },
  async "journey.finish"(ctx, b, user) {
    const slug = str(b.journey, 64);
    const { n } = await one("SELECT COUNT(*) AS n FROM journey_days WHERE user_id = ? AND journey = ?", [user.id, slug]);
    if (n < 7) fail(403, "not_open_yet");
    await run("UPDATE journeys SET completed_at = COALESCE(completed_at, ?), post_assessment = ? WHERE user_id = ? AND journey = ?", [new Date(), checkIn(b.assessment), user.id, slug]);
    return {};
  },
  // Video links go only to people who have the journey.
  async "journey.videos"(ctx, b, user) {
    const slug = str(b.journey, 64);
    if (user.role !== "admin" && !await journeyRow(user, slug)) return { videos: {} };
    return { videos: Object.fromEntries((await rows("SELECT day, url FROM journey_videos WHERE journey = ?", [slug])).map(v => [v.day, v.url])) };
  },

  // ---- 21 days ----
  async "challenge.claim"(ctx, b, user) {
    const access = await accessOf(user);
    if (!access.freeChallenge) fail(403, "not_yours");
    if (!await challengeIsOpen(user, access)) fail(403, "not_open_yet");
    await run("INSERT IGNORE INTO challenge_members (user_id, plan, started_at) VALUES (?, 'granted', ?)", [user.id, new Date()]);
    return {};
  },
  async "challenge.day"(ctx, b, user) {
    const day = int(b.day, 1, 21), isAdmin = user.role === "admin";
    if (isAdmin) await run("INSERT IGNORE INTO challenge_members (user_id, plan, started_at) VALUES (?, 'granted', ?)", [user.id, new Date()]);
    else if (!await one("SELECT 1 FROM challenge_members WHERE user_id = ?", [user.id])) fail(403, "not_yours");
    if (day > 1 && !isAdmin && !await one("SELECT 1 FROM challenge_days WHERE user_id = ? AND day = ?", [user.id, day - 1])) fail(403, "not_open_yet");
    const text = answers(b.answers);
    await transaction(async (c) => {
      await run("INSERT INTO challenge_days (user_id, day, completed_at, answers) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE answers = VALUES(answers)", [user.id, day, new Date(), text], c);
      await countToday(user.id, localDay(b.today), c);
      if (day === 21) await keepTestimonial(user.id, { day, text: b.answers.text, shareOk: b.answers.shareOk }, c);
    });
    return {};
  },

  // ---- Video courses ----
  async "lesson.done"(ctx, b, user) {
    const lesson = await one("SELECT * FROM lessons WHERE id = ?", [str(b.lesson, 40)]) || fail(404, "unknown_lesson");
    if (!await ownsCourse(user, lesson.course_id)) fail(403, "not_yours");
    const done = await one("SELECT 1 FROM lesson_progress WHERE user_id = ? AND lesson_id = ?", [user.id, lesson.id]);
    if (!done && user.role !== "admin" && await one("SELECT 1 FROM lessons l LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.user_id = ? WHERE l.course_id = ? AND l.position < ? AND p.user_id IS NULL LIMIT 1", [user.id, lesson.course_id, lesson.position])) fail(403, "not_open_yet");
    const given = b.answers && typeof b.answers === "object" ? b.answers : {}, kept = {};
    for (const t of await rows("SELECT id, type FROM lesson_tasks WHERE lesson_id = ?", [lesson.id])) {
      kept[t.id] = t.type === "tick" ? given[t.id] === true : str(given[t.id], 5000);
      if (!kept[t.id]) fail(400, "tasks_left");
    }
    await transaction(async (c) => {
      await run("INSERT INTO lesson_progress (user_id, lesson_id, completed_at, answers) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE answers = VALUES(answers)", [user.id, lesson.id, new Date(), JSON.stringify(kept)], c);
      if (!done) await countToday(user.id, localDay(b.today), c);
    });
    return {};
  },

  // ---- 1:1 sessions ----
  async "booking.create"(ctx, b, user) {
    const access = await accessOf(user), taster = b.type === "taster" && !access.freeExpert, free = taster || access.freeExpert;
    const last = await one("SELECT status FROM bookings WHERE user_id = ? ORDER BY created_at DESC, id LIMIT 1", [user.id]);
    if (last && !["completed", "cancelled"].includes(last.status)) fail(409, "already_booked");
    const row = {
      id: newId(), user_id: user.id, type: taster ? "taster" : "standard", name: need(b.name, 120), email: user.email, phone: need(b.phone, 40), message: need(b.message, 3000),
      area: "", preferred_date: "", preferred_time: "", is_free: free ? 1 : 0, paid: free ? 1 : 0, created_at: new Date(),
      status: access.admin ? "confirmed" : free ? "paid" : "pending_payment"
    };
    if (taster) {
      row.area = LIFE_AREAS.some(a => a.slug === b.area) ? b.area : fail(400, "missing_field");
      if (await one("SELECT 1 FROM bookings WHERE user_id = ? AND type = 'taster'", [user.id]) || await tastersTaken() >= PRICING.freeTaster.seatsTotal) fail(409, "seats_gone");
    } else {
      row.preferred_date = /^\d{4}-\d\d-\d\d$/.test(b.date) ? b.date : fail(400, "missing_field");
      row.preferred_time = /^\d\d:\d\d$/.test(b.time) ? b.time : fail(400, "missing_field");
    }
    await insert("bookings", row);
    return { id: row.id };
  },
  async "booking.cancel"(ctx, b, user) {
    const r = await run("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND user_id = ? AND status = 'pending_payment'", [str(b.id, 32), user.id]);
    return r.affectedRows ? {} : fail(409, "cant_cancel");
  },

  // ---- Profile ----
  async "profile.save"(ctx, b, user) {
    const u = { name: need(b.name, 120), phone: str(b.phone, 40), city: str(b.city, 120), about: str(b.about, 3000) };
    if (b.photo) u.photo = picture(b.photo, 400_000);
    await updateById("users", user.id, u);
    return {};
  },
  async "profile.nominee"(ctx, b, user) {
    await run("UPDATE users SET nominee_name = ?, nominee_email = ? WHERE id = ?", [str(b.name, 120), b.email ? readEmail(b.email) : "", user.id]);
    return {};
  },
  async "consent"(ctx, b, user) {
    await run("UPDATE users SET consent_version = ?, consent_at = ?, consent_method = 'in-app-notice' WHERE id = ?", [CONSENT_VERSION, new Date(), user.id]);
    return {};
  },
  async "affirm"(ctx, b, user) {
    const today = localDay(b.today);
    await run("UPDATE users SET affirm_days = affirm_days + 1, affirm_last_day = ? WHERE id = ? AND (affirm_last_day IS NULL OR affirm_last_day < ?)", [today, user.id, today]);
    const u = await one("SELECT affirm_days, affirm_last_day FROM users WHERE id = ?", [user.id]);
    return { days: u.affirm_days, lastDay: u.affirm_last_day };
  },
  async "assessment.save"(ctx, b, user) {
    const scores = Object.fromEntries(PILLARS.map(p => [p.slug, int(b.scores?.[p.slug], 0, 100)]));
    const overall = Math.round(Object.values(scores).reduce((a, n) => a + n, 0) / PILLARS.length);
    await run("INSERT INTO life_assessments (user_id, scores, overall, completed_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE scores = VALUES(scores), overall = VALUES(overall), completed_at = VALUES(completed_at)", [user.id, JSON.stringify(scores), overall, new Date()]);
    return {};
  },

  // ---- Data rights ----
  async "account.export"(ctx, b, user) {
    const { access, waitingOrders, booking, ...profileAndProgress } = await fullProfile(user);
    const [bookings, payments, courses, testimonials] = await Promise.all([
      rows("SELECT * FROM bookings WHERE user_id = ?", [user.id]),
      rows("SELECT order_id, kind, item, amount, currency, status, payment_id, is_test, created_at, paid_at FROM payments WHERE user_id = ?", [user.id]),
      rows("SELECT c.title, m.active, m.created_at FROM course_members m JOIN courses c ON c.id = m.course_id WHERE m.user_id = ?", [user.id]),
      rows("SELECT journey_title, day, text, share_ok, published_at, created_at FROM testimonials WHERE user_id = ?", [user.id])
    ]);
    return { exportedAt: new Date(), profileAndProgress, bookings: bookings.map(bookingOut), payments, courses, testimonials };
  },
  // Payment and booking records stay for accounting, with nothing in them that says who it was.
  async "account.delete"(ctx, b, user) {
    await confirmIdentity(user, b);
    await transaction(async (c) => {
      await run("UPDATE bookings SET name = 'Deleted account', email = '', phone = '', message = '' WHERE user_id = ?", [user.id], c);
      await run("DELETE FROM free_access WHERE email = ?", [user.email], c);
      await run("DELETE FROM users WHERE id = ?", [user.id], c);
    });
    endSession(ctx);
    return {};
  }
};
