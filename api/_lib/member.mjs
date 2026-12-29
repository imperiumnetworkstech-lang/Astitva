// What members (and visitors) can load and save.
// A member's whole course record lives in one document, users/{their id}.
import { col, get, list, count, newest, plain, out, transaction, batch, changes } from "./firebase.mjs";
import { fail, newId, str, need, int, answers, picture, localDay, dayBefore, email as readEmail } from "./util.mjs";
import { confirmIdentity, currentUser, endSession, eraseAccount, saveConsent } from "./auth.mjs";
import { PRICING } from "../../js/config.js";
import { getJourney, LIFE_AREAS } from "../../js/journeys-data.js";
import { PILLARS } from "../../js/life-assessment-data.js";
import { JOURNALS } from "./journals.mjs";
import { RETIRED } from "./retired-journeys.mjs";
import { ACTIVITIES } from "./activities.mjs";
import { CHALLENGE } from "./challenge-days.mjs";
import * as resetDays from "./reset-days.mjs";
import * as resetAssessment from "./reset-assessment.mjs";

const own = (o, k) => o && Object.hasOwn(o, k) ? o[k] : null;

// ---------------- Who may open what ----------------
export async function accessOf(user) {
  // Gifts are by email, so they wait until the address is confirmed.
  const g = user.verified ? await get("grants", user.email) : null, admin = user.admin;
  return {
    admin, granted: !!g,
    freeJourneys: admin || !!g?.journeys, freeChallenge: admin || !!g?.challenge,
    freeExpert: admin || !!g?.expert, skipOrder: admin || !!g?.skipOrder
  };
}
export const challengeIsOpen = (user, access) => access.skipOrder || Object.values(user.data.journeys || {}).some(j => j.completed);
export const journeyOf = (data, slug) => { const j = own(data.journeys, slug); return j && (j.paid || j.started) ? j : null; };
// Counted from payments, so a seat stays taken even if that member later deletes their account.
export const foundingTaken = () => count(col("payments").where("kind", "==", "challenge").where("item", "==", "founding").where("status", "==", "paid"));
export const tastersTaken = () => count(col("bookings").where("type", "==", "taster"));
export const purchaseId = (uid, courseId) => `${uid}_${courseId}`;
const ownsCourse = async (user, id) => user.admin || !!(await get("purchases", purchaseId(user.id, id)))?.active;

// ---------------- A member's whole record, as the pages use it ----------------
export function bookingOut(b) {
  return {
    id: b.id, uid: b.uid, type: b.type || "standard", name: b.name, email: b.email, phone: b.phone, area: b.area || "",
    preferredDate: b.preferredDate || "", preferredTime: b.preferredTime || "", message: b.message, status: b.status,
    paid: !!b.paid, free: !!b.free, confirmationEmailSentAt: b.confirmationEmailSentAt || null, createdAt: b.createdAt || null
  };
}
const bookingsOf = async (user) => newest(await list(col("bookings").where("uid", "==", user.id)));

export async function fullProfile(user) {
  const u = user.data;
  const [access, bookings, waiting] = await Promise.all([
    accessOf(user), bookingsOf(user),
    list(col("payments").where("uid", "==", user.id).where("status", "==", "created"))
  ]);
  const yesterday = new Date(Date.now() - 864e5).toISOString();
  const journeys = Object.fromEntries(Object.entries(u.journeys || {}).filter(([slug]) => journeyOf(u, slug))
    .map(([slug, j]) => [slug, { started: false, completed: false, ...j, paid: true, days: j.days || {} }]));
  const courses = Object.fromEntries(Object.entries(u.courses || {}).map(([id, c]) => [id, { done: c.done || {} }]));
  return {
    uid: user.id, email: user.email, emailConfirmed: user.verified, displayName: u.displayName || user.email.split("@")[0], photoURL: u.photoURL || null,
    provider: user.google ? "google" : "password", phone: u.phone || "", city: u.city || "", about: u.about || "", createdAt: u.createdAt || null,
    nominee: u.nominee || null, consent: u.consent || null,
    streak: u.streak || { current: 0, best: 0, lastDay: null }, affirmations: u.affirmations || { days: 0, lastDay: null },
    journeys, courses,
    enrolled: !!u.enrolled, enrolledPlan: u.enrolledPlan || null, challengeProgress: u.challengeProgress || {}, challengeCompleted: !!u.challengeProgress?.[21],
    lifeAssessment: u.lifeAssessment || null,
    booking: bookings[0] ? bookingOut(bookings[0]) : null, usedFreeTaster: bookings.some(b => b.type === "taster"),
    waitingOrders: newest(waiting.filter(p => p.id.startsWith("order") && p.createdAt > yesterday)).slice(0, 3).map(p => p.id), access
  };
}

// ---------------- Courses ----------------
// courses/{id} is the shop window: never the videos or tasks. Those are in courseContent/{id}.
export const courseOut = (c) => ({
  id: c.id, title: c.title || "", summary: c.summary || "", about: c.about || "", cover: c.cover, price: c.price || 0, currency: c.currency || "GBP",
  published: !!c.published, createdAt: c.createdAt || null, lessons: (c.lessons || []).map(l => ({ id: l.id, title: l.title || "" }))
});
export const courseContent = async (id) => (await get("courseContent", id))?.lessons || {};

export const open = {
  async "me"(ctx) {
    const user = await currentUser(ctx);
    return { me: user ? await fullProfile(user) : null };
  },
  async "home"() {
    const [founding, tasters, quotes, welcome] = await Promise.all([foundingTaken(), tastersTaken(), list(col("testimonials").where("published", "==", true)), get("videos", "7-days_1")]);
    return {
      foundingTaken: founding, tastersTaken: tasters, video: welcome?.url || null,
      // First name only: that's what the member agreed to.
      testimonials: quotes.filter(t => t.shareOk).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 6)
        .map(t => ({ text: t.text, day: t.day, journeyTitle: t.journeyTitle || "", name: (t.name || "").trim().split(" ")[0] || "A founding member" }))
    };
  },
  async "courses.shelf"(ctx) {
    const user = await currentUser(ctx);
    const [published, bought] = await Promise.all([
      list(col("courses").where("published", "==", true)),
      user ? list(col("purchases").where("uid", "==", user.id)) : []
    ]);
    const owned = bought.filter(p => p.active).map(p => p.courseId);
    const hidden = await Promise.all(owned.filter(id => !published.some(c => c.id === id)).map(id => get("courses", id)));
    return { courses: newest([...published, ...hidden.filter(Boolean)]).map(courseOut), owned };
  },
  async "courses.open"(ctx, b) {
    const id = str(b.id, 40);
    if (!/^[a-z0-9]+$/.test(id)) return { course: null };
    const [user, c] = await Promise.all([currentUser(ctx), get("courses", id)]);
    const owned = !!(c && user && await ownsCourse(user, id));
    if (!c || !(c.published || owned)) return { course: null };
    return { course: courseOut(c), owned, content: owned ? await courseContent(id) : null };
  }
};

// ---------------- Saving progress ----------------
// A module or lesson finished today keeps the streak going.
function countToday(data, today) {
  const s = data.streak || { current: 0, best: 0, lastDay: null };
  if (s.lastDay === today) return s;
  const current = s.lastDay === dayBefore(today) ? s.current + 1 : 1;
  return { current, best: Math.max(s.best || 0, current), lastDay: today };
}
// Reads the member's record, lets fn decide what changes, and saves it, with nothing in between.
const change = (user, fn) => transaction(async (t) => {
  const data = out(await t.get(user.ref));
  const pairs = await fn(data, t);
  if (pairs?.length) t.update(user.ref, ...changes(...pairs));
});
// What members say about their experience. Changed words need the admin's approval again.
async function saveTestimonial(user, t, { journey, title, day, text, shareOk }) {
  const words = str(text, 3000);
  if (words) t.set(col("testimonials").doc(`${user.id}_${journey || "21days"}_${day}`), {
    uid: user.id, name: user.data.displayName || "", journey: journey || "", journeyTitle: title || "", day, text: words,
    shareOk: shareOk === true, published: false, publishedAt: null, createdAt: new Date()
  });
}
function checkIn(v) {
  if (!v || !Array.isArray(v.answers) || !v.answers.length || v.answers.length > 20 || !v.answers.every(n => Number.isInteger(n) && n >= 1 && n <= 5)) fail(400, "bad_value");
  return { answers: v.answers, avg: v.answers.reduce((a, n) => a + n, 0) / v.answers.length, output: str(v.output, 200), completedAt: new Date() };
}
const isDone = (days, n) => !!days?.[n]?.completed;

export const member = {
  // ---- 7-day journeys ----
  async "journey.claim"(ctx, b, user) { // free access only; paying goes through pay.start
    const j = getJourney(str(b.journey, 64)) || fail(404, "unknown_journey");
    if (!(await accessOf(user)).freeJourneys) fail(403, "not_yours");
    await change(user, (d) => journeyOf(d, j.slug) ? [] : [[["journeys", j.slug, "paid"], true], [["journeys", j.slug, "paymentId"], "granted"], [["journeys", j.slug, "purchasedAt"], new Date()]]);
    return {};
  },
  async "journey.start"(ctx, b, user) {
    const slug = str(b.journey, 64);
    await change(user, (d) => {
      const j = journeyOf(d, slug) || fail(403, "not_yours");
      return j.started ? [] : [[["journeys", slug, "started"], true], [["journeys", slug, "startedAt"], new Date()], [["journeys", slug, "preAssessment"], checkIn(b.assessment)]];
    });
    return {};
  },
  async "journey.day"(ctx, b, user) {
    const slug = str(b.journey, 64), day = int(b.day, 1, 7), given = answers(b.answers), share = given.activity?.share;
    await change(user, async (d, t) => {
      const j = journeyOf(d, slug);
      if (!j?.started) fail(403, "not_yours");
      if (day > 1 && !user.admin && !isDone(j.days, day - 1)) fail(403, "not_open_yet");
      if (day === 7 && share) await saveTestimonial(user, t, { journey: slug, title: getJourney(slug)?.title, day, text: share.text, shareOk: share.shareOk });
      return [[["journeys", slug, "days", day], { ...given, completed: true, completedAt: j.days?.[day]?.completedAt || new Date() }], [["streak"], countToday(d, localDay(b.today))]];
    });
    return {};
  },
  async "journey.finish"(ctx, b, user) {
    const slug = str(b.journey, 64);
    await change(user, (d) => {
      const j = journeyOf(d, slug);
      if (![1, 2, 3, 4, 5, 6, 7].every(n => isDone(j?.days, n))) fail(403, "not_open_yet");
      return [[["journeys", slug, "completed"], true], [["journeys", slug, "completedAt"], j.completedAt || new Date()], [["journeys", slug, "postAssessment"], checkIn(b.assessment)]];
    });
    return {};
  },
  // The lessons themselves: only for people who have the journey.
  async "journey.content"(ctx, b, user) {
    const slug = str(b.journey, 64);
    if (!user.admin && !journeyOf(user.data, slug)) fail(403, "not_yours");
    const { days, before, quote, review, area } = [...JOURNALS, ...RETIRED].find(j => j.slug === slug) || fail(404, "unknown_journey");
    return { days, before, quote, review, activities: ACTIVITIES[area] };
  },
  // Video links go only to people who have the journey, or the 21 days.
  async "journey.videos"(ctx, b, user) {
    const slug = str(b.journey, 64);
    if (!user.admin && !(slug === "21-days" ? user.data.enrolled : journeyOf(user.data, slug))) return { videos: {} };
    return { videos: Object.fromEntries((await list(col("videos").where("journey", "==", slug))).map(v => [v.day, v.url])) };
  },

  // ---- 21 days ----
  async "challenge.claim"(ctx, b, user) {
    const access = await accessOf(user);
    if (!access.freeChallenge) fail(403, "not_yours");
    if (!challengeIsOpen(user, access)) fail(403, "not_open_yet");
    await change(user, (d) => d.enrolled ? [] : [[["enrolled"], true], [["enrolledPlan"], "granted"], [["challengeStart"], new Date()]]);
    return {};
  },
  async "challenge.day"(ctx, b, user) {
    const day = int(b.day, 1, 21), given = answers(b.answers);
    await change(user, async (d, t) => {
      if (!d.enrolled && !user.admin) fail(403, "not_yours");
      if (day > 1 && !user.admin && !isDone(d.challengeProgress, day - 1)) fail(403, "not_open_yet");
      if (day === 21) await saveTestimonial(user, t, { day, text: given.text, shareOk: given.shareOk });
      return [[["challengeProgress", day], { ...given, completed: true, completedAt: d.challengeProgress?.[day]?.completedAt || new Date() }], [["streak"], countToday(d, localDay(b.today))]];
    });
    return {};
  },
  async "challenge.content"(ctx, b, user) {
    if (!user.data.enrolled && !user.admin) fail(403, "not_yours");
    return { days: CHALLENGE };
  },
  // The Digital Life Reset comes with the 21 days. Its words are only ever sent to people who have them.
  async "reset.content"(ctx, b, user) {
    if (!user.data.enrolled && !user.admin) fail(403, "not_yours");
    return { ...resetDays, ...resetAssessment };
  },

  // ---- Video courses ----
  async "lesson.done"(ctx, b, user) {
    const id = str(b.course, 40), lesson = str(b.lesson, 40);
    if (!/^[a-z0-9]+$/.test(id) || !/^[a-z0-9]+$/.test(lesson)) fail(400, "bad_value");
    if (!await ownsCourse(user, id)) fail(403, "not_yours");
    const [course, content] = await Promise.all([get("courses", id), courseContent(id)]);
    const at = (course?.lessons || []).findIndex(l => l.id === lesson);
    if (at < 0) fail(404, "unknown_lesson");
    const given = b.answers && typeof b.answers === "object" ? b.answers : {}, kept = {};
    for (const t of own(content, lesson)?.tasks || []) {
      kept[t.id] = t.type === "tick" ? given[t.id] === true : str(given[t.id], 5000);
      if (!kept[t.id]) fail(400, "tasks_left");
    }
    await change(user, (d) => {
      const done = d.courses?.[id]?.done || {}, before = own(done, lesson);
      if (!before && !user.admin && course.lessons.slice(0, at).some(l => !own(done, l.id))) fail(403, "not_open_yet");
      return [[["courses", id, "done", lesson], { at: before?.at || new Date(), answers: kept }], ...(before ? [] : [[["streak"], countToday(d, localDay(b.today))]])];
    });
    return {};
  },

  // ---- 1:1 sessions ----
  async "booking.create"(ctx, b, user) {
    const access = await accessOf(user), taster = b.type === "taster" && !access.freeExpert, free = taster || access.freeExpert;
    const row = {
      uid: user.id, type: taster ? "taster" : "standard", name: need(b.name, 120), email: user.email, phone: need(b.phone, 40), message: need(b.message, 3000),
      area: "", preferredDate: "", preferredTime: "", free, paid: free, createdAt: new Date(),
      status: access.admin ? "confirmed" : free ? "paid" : "pending_payment"
    };
    if (taster) row.area = LIFE_AREAS.some(a => a.slug === b.area) ? b.area : fail(400, "missing_field");
    else {
      row.preferredDate = /^\d{4}-\d\d-\d\d$/.test(b.date) ? b.date : fail(400, "missing_field");
      row.preferredTime = /^\d\d:\d\d$/.test(b.time) ? b.time : fail(400, "missing_field");
    }
    const id = newId();
    await transaction(async (t) => {
      const mine = newest((await t.get(col("bookings").where("uid", "==", user.id))).docs.map(out));
      if (mine[0] && !["completed", "cancelled"].includes(mine[0].status)) fail(409, "already_booked");
      if (taster && (mine.some(x => x.type === "taster") || (await t.get(col("bookings").where("type", "==", "taster"))).size >= PRICING.freeTaster.seatsTotal)) fail(409, "seats_gone");
      t.create(col("bookings").doc(id), row);
    });
    return { id };
  },
  async "booking.cancel"(ctx, b, user) {
    const ref = col("bookings").doc(need(b.id, 40).replaceAll("/", ""));
    await transaction(async (t) => {
      const x = out(await t.get(ref));
      if (x?.uid !== user.id || x.status !== "pending_payment") fail(409, "cant_cancel");
      t.update(ref, { status: "cancelled" });
    });
    return {};
  },

  // ---- Profile ----
  async "profile.save"(ctx, b, user) {
    const u = { displayName: need(b.name, 120), phone: str(b.phone, 40), city: str(b.city, 120), about: str(b.about, 3000) };
    if (b.photo) u.photoURL = picture(b.photo, 200_000);
    await user.ref.update(u);
    return {};
  },
  async "profile.nominee"(ctx, b, user) {
    const n = { name: str(b.name, 120), email: b.email ? readEmail(b.email) : "" };
    await user.ref.update({ nominee: n.name || n.email ? n : null });
    return {};
  },
  async "consent"(ctx, b, user) {
    await saveConsent(user, "in-app-notice");
    return {};
  },
  async "affirm"(ctx, b, user) {
    const today = localDay(b.today);
    let now;
    await change(user, (d) => {
      now = d.affirmations || { days: 0, lastDay: null };
      if (now.lastDay && now.lastDay >= today) return [];
      now = { days: (now.days || 0) + 1, lastDay: today };
      return [[["affirmations"], now]];
    });
    return now;
  },
  async "assessment.save"(ctx, b, user) {
    const scores = Object.fromEntries(PILLARS.map(p => [p.slug, int(b.scores?.[p.slug], 0, 100)]));
    const overall = Math.round(Object.values(scores).reduce((a, n) => a + n, 0) / PILLARS.length);
    await user.ref.update({ lifeAssessment: { scores, overall, completedAt: new Date() } });
    return {};
  },

  // ---- Data rights ----
  async "account.export"(ctx, b, user) {
    const mine = (name) => list(col(name).where("uid", "==", user.id));
    const [{ access, waitingOrders, booking, ...profileAndProgress }, bookings, payments, courses, testimonials] = await Promise.all([
      fullProfile(user), mine("bookings"), mine("payments"), mine("purchases"), mine("testimonials")
    ]);
    return { exportedAt: new Date(), profileAndProgress, bookings: bookings.map(bookingOut), payments, courses, testimonials };
  },
  // Payment and booking records stay for accounting, with nothing in them that says who it was.
  async "account.delete"(ctx, b, user) {
    await confirmIdentity(user, b);
    const mine = async (name) => (await col(name).where("uid", "==", user.id).get()).docs;
    const [bookings, payments, purchases, testimonials] = await Promise.all(["bookings", "payments", "purchases", "testimonials"].map(mine));
    const all = batch();
    bookings.forEach(d => all.update(d.ref, { uid: null, name: "Deleted account", email: "", phone: "", message: "" }));
    payments.forEach(d => all.update(d.ref, { uid: null }));
    [...purchases, ...testimonials].forEach(d => all.delete(d.ref));
    all.delete(col("grants").doc(user.email));
    all.delete(user.ref);
    await all.commit();
    await eraseAccount(user.id);
    endSession(ctx);
    return {};
  }
};
