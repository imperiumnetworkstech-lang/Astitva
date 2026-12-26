// Admin panel only. The router checks role = 'admin' before anything here runs.
import { rows, one, run, insert, transaction } from "./db.mjs";
import { fail, str, int, email as readEmail, link, picture } from "./util.mjs";
import { bookingOut, courseContent, coursesOut, foundingTaken, tastersTaken } from "./member.mjs";
import { createLogin } from "./auth.mjs";
import { mailReady } from "./mail.mjs";
import { JOURNEYS } from "../../js/journeys-data.js";

const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
const STATUSES = ["pending_payment", "paid", "confirmed", "completed", "cancelled"];
const courseId = (v) => /^[a-z0-9]{4,40}$/.test(v || "") ? v : fail(400, "bad_value");
const changed = (r) => r.affectedRows ? {} : fail(404, "not_found");

export const admin = {
  async "admin.overview"() {
    const [users, bookings, testimonials, grants, payments, founding, tasters] = await Promise.all([
      rows(`SELECT u.id, u.name AS displayName, u.email, u.role, u.created_at AS createdAt, u.streak_current, u.streak_best, u.streak_last_day,
          (SELECT COUNT(*) FROM journeys j WHERE j.user_id = u.id) AS journeysOwned,
          (SELECT COUNT(*) FROM journeys j WHERE j.user_id = u.id AND j.completed_at IS NOT NULL) AS journeysDone,
          (SELECT plan FROM challenge_members m WHERE m.user_id = u.id) AS plan,
          (SELECT COUNT(*) FROM challenge_days d WHERE d.user_id = u.id) AS challengeDays,
          EXISTS (SELECT 1 FROM challenge_days d WHERE d.user_id = u.id AND d.day = 21) AS finished21
        FROM users u ORDER BY u.created_at DESC`),
      rows("SELECT * FROM bookings ORDER BY created_at DESC"),
      rows("SELECT t.id, t.text, t.day, t.journey_title AS journeyTitle, t.share_ok AS shareOk, t.published_at IS NOT NULL AS published, u.name AS displayName, u.email FROM testimonials t JOIN users u ON u.id = t.user_id ORDER BY t.created_at DESC"),
      rows("SELECT email, journeys, challenge, expert, skip_order AS skipOrder, note, created_at AS createdAt FROM free_access ORDER BY created_at DESC"),
      rows(`SELECT p.kind, p.item, p.amount, p.currency, p.payment_id AS paymentId, p.is_test AS isTest, p.paid_at AS paidAt, u.name, u.email, c.title AS courseTitle
        FROM payments p LEFT JOIN users u ON u.id = p.user_id LEFT JOIN courses c ON p.kind = 'course' AND c.id = p.item WHERE p.status = 'paid' ORDER BY p.paid_at DESC`),
      foundingTaken(), tastersTaken()
    ]);
    return {
      users: users.map(({ streak_current, streak_best, streak_last_day, ...u }) => ({ ...u, streak: { current: streak_current, best: streak_best, lastDay: streak_last_day } })),
      bookings: bookings.map(bookingOut), testimonials, grants, payments, foundingTaken: founding, tastersTaken: tasters,
      setup: { razorpay: !RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET ? "off" : RAZORPAY_KEY_ID.startsWith("rzp_test") ? "test" : "live", email: mailReady(), google: !!process.env.GOOGLE_CLIENT_ID }
    };
  },

  // ---- Free access ----
  async "admin.grant"(ctx, b) {
    const address = readEmail(b.email), flag = (v) => v === true ? 1 : 0;
    const g = { journeys: flag(b.journeys), challenge: flag(b.challenge), expert: flag(b.expert), skip_order: flag(b.skipOrder), note: str(b.note, 255) };
    await insert("free_access", { email: address, ...g, created_at: new Date() }, undefined, g);
    return b.createLogin === true ? await createLogin(ctx, address, str(b.name, 120)) : {};
  },
  async "admin.revoke"(ctx, b) {
    await run("DELETE FROM free_access WHERE email = ?", [str(b.email, 190).toLowerCase()]);
    return {};
  },

  // ---- Bookings and testimonials ----
  async "admin.booking"(ctx, b) {
    const id = str(b.id, 32);
    if (b.free === true) return changed(await run("UPDATE bookings SET paid = 1, is_free = 1, status = 'confirmed' WHERE id = ?", [id]));
    if (b.emailed === true) return changed(await run("UPDATE bookings SET status = 'confirmed', confirmation_sent = ? WHERE id = ?", [new Date(), id]));
    if (!STATUSES.includes(b.status)) fail(400, "bad_value");
    return changed(await run("UPDATE bookings SET status = ? WHERE id = ?", [b.status, id]));
  },
  async "admin.testimonial"(ctx, b) {
    return changed(await run("UPDATE testimonials SET published_at = ? WHERE id = ? AND share_ok = 1", [b.publish === true ? new Date() : null, int(b.id, 1, 2 ** 31)]));
  },

  // ---- 7-day journey videos ----
  async "admin.videos"() { return { videos: await rows("SELECT CONCAT(journey, '_', day) AS id, journey, day, url, updated_at AS updatedAt FROM journey_videos") }; },
  async "admin.video.save"(ctx, b) {
    const slug = JOURNEYS.some(j => j.slug === b.journey) ? b.journey : fail(400, "bad_value");
    await run("INSERT INTO journey_videos (journey, day, url, updated_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE url = VALUES(url), updated_at = VALUES(updated_at)", [slug, int(b.day, 1, 7), link(b.url), new Date()]);
    return {};
  },
  async "admin.video.remove"(ctx, b) {
    await run("DELETE FROM journey_videos WHERE journey = ? AND day = ?", [str(b.journey, 64), int(b.day, 1, 7)]);
    return {};
  },

  // ---- Courses ----
  async "admin.courses"() {
    const [courses, members] = await Promise.all([
      rows("SELECT * FROM courses ORDER BY created_at DESC"),
      rows(`SELECT m.user_id AS uid, m.course_id AS courseId, m.active, m.created_at AS createdAt, u.name, u.email, p.amount, p.currency, p.payment_id AS paymentId, p.is_test AS isTest
        FROM course_members m JOIN users u ON u.id = m.user_id LEFT JOIN payments p ON p.order_id = m.order_id ORDER BY m.created_at DESC`)
    ]);
    return { courses: await coursesOut(courses), members };
  },
  async "admin.course.content"(ctx, b) { return { content: await courseContent(courseId(b.id)) }; },
  // The whole course in one go. Lessons keep their id, so members keep their progress.
  async "admin.course.save"(ctx, b) {
    const id = courseId(b.id), now = new Date(), published = b.published === true;
    const price = Math.round(Number(b.price) * 100) / 100 || 0;
    const lessons = Array.isArray(b.lessons) && b.lessons.length <= 200 ? b.lessons : fail(400, "bad_value");
    if (price < 0 || price > 1e6 || !["GBP", "INR"].includes(b.currency)) fail(400, "bad_value");
    if (published && (!str(b.title) || price < 1 || !lessons.length)) fail(400, "missing_field");
    const c = { title: str(b.title, 120), summary: str(b.summary, 200), about: str(b.about, 5000), cover: picture(b.cover), price, currency: b.currency, published: published ? 1 : 0, updated_at: now };
    await transaction(async (db) => {
      await insert("courses", { id, ...c, created_at: now }, db, c);
      const keep = lessons.map(l => courseId(l.id));
      await run(`DELETE FROM lessons WHERE course_id = ? ${keep.length ? `AND id NOT IN (${keep.map(() => "?").join(",")})` : ""}`, [id, ...keep], db);
      for (const [i, l] of lessons.entries()) {
        const other = await one("SELECT course_id FROM lessons WHERE id = ?", [l.id], db);
        if (other && other.course_id !== id) fail(400, "bad_value");
        const x = { position: i, title: str(l.title, 160), video_url: l.video ? link(l.video) : "", note: str(l.note, 5000) };
        await insert("lessons", { id: l.id, course_id: id, ...x }, db, x);
        await run("DELETE FROM lesson_tasks WHERE lesson_id = ?", [l.id], db);
        const tasks = Array.isArray(l.tasks) ? l.tasks.slice(0, 50) : [];
        for (const [k, t] of tasks.entries()) {
          await insert("lesson_tasks", { id: courseId(t.id), lesson_id: l.id, position: k, type: t.type === "write" ? "write" : "tick", text: str(t.text, 600) }, db);
        }
      }
    });
    return {};
  },
  async "admin.course.delete"(ctx, b) {
    const id = courseId(b.id);
    if (await one("SELECT 1 FROM course_members WHERE course_id = ?", [id])) fail(409, "has_members");
    return changed(await run("DELETE FROM courses WHERE id = ?", [id]));
  },
  async "admin.course.give"(ctx, b) {
    const user = await one("SELECT id FROM users WHERE email = ?", [readEmail(b.email)]);
    if (!user) return { found: false };
    await run("INSERT INTO course_members (user_id, course_id, active, created_at) VALUES (?, ?, 1, ?) ON DUPLICATE KEY UPDATE active = 1", [user.id, courseId(b.course), new Date()]);
    return { found: true };
  },
  async "admin.course.access"(ctx, b) {
    await run("UPDATE course_members SET active = ? WHERE user_id = ? AND course_id = ?", [b.active === true ? 1 : 0, str(b.uid, 32), courseId(b.course)]);
    return {};
  }
};
