// Admin panel only. The router checks the person is an admin before anything here runs.
import { col, get, list, newest, out, people, rulesLocked, transaction, batch } from "./firebase.mjs";
import { fail, str, int, email as readEmail, link, picture } from "./util.mjs";
import { bookingOut, courseContent, courseOut, foundingTaken, tastersTaken, journeyOf, purchaseId } from "./member.mjs";
import { createLogin, listAdmins } from "./auth.mjs";
import { stripeMode } from "./pay.mjs";
import { JOURNEYS } from "../../js/journeys-data.js";

const STATUSES = ["pending_payment", "paid", "confirmed", "completed", "cancelled"];
const courseId = (v) => /^[a-z0-9]{4,40}$/.test(v || "") ? v : fail(400, "bad_value");
const recordId = (v) => /^[\w-]{1,200}$/.test(v || "") ? v : fail(400, "bad_value");
// Changes a record that's already there.
const edit = async (name, id, values) => {
  await col(name).doc(recordId(id)).update(values).catch(e => { if (e.code === 5) fail(404, "not_found"); throw e; }); // 5: no such record
  return {};
};
const byEmail = async (address) => (await list(col("users").where("email", "==", address).limit(1)))[0];

export const admin = {
  async "admin.overview"() {
    const [members, bookings, testimonials, grants, paid, courses, founding, tasters, locked, admins] = await Promise.all([
      col("users").select("email", "displayName", "createdAt", "streak", "journeys", "enrolled", "enrolledPlan", "challengeProgress").get(),
      list(col("bookings")), list(col("testimonials")), list(col("grants")),
      list(col("payments").where("status", "==", "paid")), list(col("courses").select("title")),
      foundingTaken(), tastersTaken(), rulesLocked().catch(() => null), listAdmins()
    ]);
    const adminIds = new Set(admins.map(a => a.uid));
    const users = newest(members.docs.map(snap => {
      const u = out(snap), mine = Object.keys(u.journeys || {}).map(slug => journeyOf(u, slug)).filter(Boolean), days = Object.values(u.challengeProgress || {}).filter(d => d.completed);
      return {
        id: u.id, displayName: u.displayName || "", email: u.email || "", role: adminIds.has(u.id) ? "admin" : "member", createdAt: u.createdAt || snap.createTime.toDate().toISOString(),
        streak: u.streak || { current: 0, best: 0, lastDay: null }, journeysOwned: mine.length, journeysDone: mine.filter(j => j.completed).length,
        plan: u.enrolled ? u.enrolledPlan || "standard" : null, challengeDays: days.length, finished21: !!u.challengeProgress?.[21]?.completed
      };
    }));
    const who = Object.fromEntries(users.map(u => [u.id, u])), titles = Object.fromEntries(courses.map(c => [c.id, c.title]));
    return {
      users, bookings: newest(bookings).map(bookingOut), grants: newest(grants.map(({ id, ...g }) => ({ ...g, email: id }))),
      testimonials: newest(testimonials).map(t => ({ id: t.id, text: t.text, day: t.day, journeyTitle: t.journeyTitle || "", shareOk: !!t.shareOk, published: !!t.published, displayName: who[t.uid]?.displayName || t.name || "", email: who[t.uid]?.email || "" })),
      payments: paid.sort((a, b) => b.paidAt.localeCompare(a.paidAt)).map(p => ({ kind: p.kind, item: p.item, amount: p.amount, currency: p.currency, paymentId: p.paymentId, isTest: p.isTest, paidAt: p.paidAt, name: who[p.uid]?.displayName, email: who[p.uid]?.email, courseTitle: titles[p.item] })),
      foundingTaken: founding, tastersTaken: tasters,
      setup: { payments: stripeMode, locked }
    };
  },

  // ---- Free access ----
  async "admin.grant"(ctx, b) {
    const address = readEmail(b.email), ref = col("grants").doc(address.replaceAll("/", ""));
    await ref.set({
      journeys: b.journeys === true, challenge: b.challenge === true, expert: b.expert === true, skipOrder: b.skipOrder === true,
      note: str(b.note, 255), createdAt: (await get("grants", ref.id))?.createdAt || new Date().toISOString()
    });
    return b.createLogin === true ? await createLogin(address, str(b.name, 120)) : {};
  },
  async "admin.revoke"(ctx, b) {
    await col("grants").doc(readEmail(b.email).replaceAll("/", "")).delete();
    return {};
  },

  // ---- Bookings and testimonials ----
  async "admin.booking"(ctx, b) {
    if (b.free === true) return edit("bookings", b.id, { paid: true, free: true, status: "confirmed" });
    if (b.emailed === true) return edit("bookings", b.id, { status: "confirmed", confirmationEmailSentAt: new Date() });
    if (!STATUSES.includes(b.status)) fail(400, "bad_value");
    return edit("bookings", b.id, { status: b.status });
  },
  async "admin.testimonial"(ctx, b) {
    const on = b.publish === true;
    if (on && !(await get("testimonials", recordId(b.id)))?.shareOk) fail(404, "not_found");
    return edit("testimonials", b.id, { published: on, publishedAt: on ? new Date() : null });
  },

  // ---- Videos: days of the 7-day journeys and of the 21 days ("21-days"), and "7-days", the introduction shown with every 7-day journey ----
  async "admin.videos"() { return { videos: await list(col("videos")) }; },
  async "admin.video.save"(ctx, b) {
    const days = { "7-days": 1, "21-days": 21, ...Object.fromEntries(JOURNEYS.map(j => [j.slug, 7])) };
    const journey = Object.hasOwn(days, b.journey) ? b.journey : fail(400, "bad_value"), day = int(b.day, 1, days[journey]);
    await col("videos").doc(`${journey}_${day}`).set({ journey, day, url: link(b.url), updatedAt: new Date() });
    return {};
  },
  async "admin.video.remove"(ctx, b) {
    await col("videos").doc(recordId(`${str(b.journey, 64)}_${int(b.day, 1, 21)}`)).delete();
    return {};
  },

  // ---- Courses ----
  async "admin.courses"() {
    const [courses, bought] = await Promise.all([list(col("courses")), list(col("purchases"))]);
    const who = await people(bought.map(p => p.uid));
    return {
      courses: newest(courses).map(courseOut),
      members: newest(bought).filter(p => who[p.uid]).map(p => ({ uid: p.uid, courseId: p.courseId, active: !!p.active, createdAt: p.createdAt, name: who[p.uid].displayName, email: who[p.uid].email, amount: p.amount ?? null, currency: p.currency, paymentId: p.paymentId, isTest: p.isTest }))
    };
  },
  async "admin.course.content"(ctx, b) { return { content: await courseContent(courseId(b.id)) }; },
  // The whole course in one go. Lessons keep their id, so members keep their progress.
  async "admin.course.save"(ctx, b) {
    const id = courseId(b.id), now = new Date(), published = b.published === true;
    const price = Math.round(Number(b.price) * 100) / 100 || 0;
    const lessons = Array.isArray(b.lessons) && b.lessons.length <= 200 ? b.lessons : fail(400, "bad_value");
    if (price < 0 || price > 1e6 || !["GBP", "INR"].includes(b.currency)) fail(400, "bad_value");
    if (published && (!str(b.title) || price < 1 || !lessons.length)) fail(400, "missing_field");
    const content = Object.fromEntries(lessons.map(l => [courseId(l.id), {
      video: l.video ? link(l.video) : "", note: str(l.note, 5000),
      tasks: (Array.isArray(l.tasks) ? l.tasks.slice(0, 50) : []).map(t => ({ id: courseId(t.id), type: t.type === "write" ? "write" : "tick", text: str(t.text, 600) }))
    }]));
    const both = batch();
    both.set(col("courses").doc(id), {
      title: str(b.title, 120), summary: str(b.summary, 200), about: str(b.about, 5000), cover: picture(b.cover), price, currency: b.currency, published,
      lessons: lessons.map(l => ({ id: l.id, title: str(l.title, 160) })), createdAt: (await get("courses", id))?.createdAt || now.toISOString(), updatedAt: now
    });
    both.set(col("courseContent").doc(id), { lessons: content });
    await both.commit();
    return {};
  },
  async "admin.course.delete"(ctx, b) {
    const id = courseId(b.id);
    if (!(await col("purchases").where("courseId", "==", id).limit(1).get()).empty) fail(409, "has_members");
    const both = batch();
    both.delete(col("courses").doc(id));
    both.delete(col("courseContent").doc(id));
    await both.commit();
    return {};
  },
  async "admin.course.give"(ctx, b) {
    const user = await byEmail(readEmail(b.email)), id = courseId(b.course);
    if (!user) return { found: false };
    const ref = col("purchases").doc(purchaseId(user.id, id));
    // Access was removed before? Open it again and keep any payment details.
    await transaction(async (t) => (await t.get(ref)).exists ? t.update(ref, { active: true }) : t.set(ref, { uid: user.id, courseId: id, active: true, via: "admin", createdAt: new Date() }));
    return { found: true };
  },
  async "admin.course.access"(ctx, b) { return edit("purchases", purchaseId(str(b.uid, 128), courseId(b.course)), { active: b.active === true }); }
};
