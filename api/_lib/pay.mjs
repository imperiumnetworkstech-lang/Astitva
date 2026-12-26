// Payments for everything sold. The price always comes from here, never from the browser,
// and nothing opens until Razorpay itself says the money arrived.
import { one, run, transaction } from "./db.mjs";
import { fail, newId, str } from "./util.mjs";
import { accessOf, challengeIsOpen, foundingTaken } from "./member.mjs";
import { PRICING } from "../../js/config.js";
import { JOURNEYS } from "../../js/journeys-data.js";

const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
const live = !!(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
// Pretend payments are for your own computer only, whatever the settings say.
const pretend = !live && process.env.ALLOW_TEST_PAYMENTS === "1" && !process.env.VERCEL;

async function razorpay(path, body) {
  const res = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Basic ${Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64")}`, "content-type": "application/json" },
    body: body && JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`Razorpay ${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

// What this costs this person now, or null if they already have it.
async function priceOf(user, kind, item) {
  const gbp = (amount) => ({ amount, currency: "GBP" });
  if (kind === "journey") {
    if (!JOURNEYS.some(j => j.slug === item)) fail(404, "not_for_sale");
    return await one("SELECT 1 FROM journeys WHERE user_id = ? AND journey = ?", [user.id, item]) ? null : gbp(PRICING.journey.amount);
  }
  if (kind === "challenge") {
    if (await one("SELECT 1 FROM challenge_members WHERE user_id = ?", [user.id])) return null;
    if (!await challengeIsOpen(user, await accessOf(user))) fail(403, "not_open_yet");
    if (item === "standard") return gbp(PRICING.standard.amount);
    if (item !== "founding") fail(404, "not_for_sale");
    if (await foundingTaken() >= PRICING.founding.seatsTotal) fail(409, "seats_gone");
    return gbp(PRICING.founding.amount);
  }
  if (kind === "expert") {
    const b = await one("SELECT paid, status FROM bookings WHERE id = ? AND user_id = ?", [item, user.id]);
    if (!b) fail(404, "not_for_sale");
    if (b.paid) return null;
    if (b.status !== "pending_payment") fail(404, "not_for_sale");
    return gbp(PRICING.expertSession.amount);
  }
  if (kind === "course") {
    if (await one("SELECT 1 FROM course_members WHERE user_id = ? AND course_id = ? AND active = 1", [user.id, item])) return null;
    const c = await one("SELECT price, currency FROM courses WHERE id = ? AND published = 1 AND price > 0", [item]);
    return c ? { amount: c.price, currency: c.currency } : fail(404, "not_for_sale");
  }
  fail(400, "bad_value");
}

// Records the money and opens what was bought, together, and only once.
const complete = (orderId, paymentId) => transaction(async (c) => {
  const p = await one("SELECT * FROM payments WHERE order_id = ? FOR UPDATE", [orderId], c);
  if (p.status === "paid" || !p.user_id) return;
  const now = new Date();
  await run("UPDATE payments SET status = 'paid', payment_id = ?, paid_at = ? WHERE order_id = ?", [paymentId, now, orderId], c);
  if (p.kind === "journey") await run("INSERT IGNORE INTO journeys (user_id, journey, order_id, owned_at) VALUES (?, ?, ?, ?)", [p.user_id, p.item, orderId, now], c);
  if (p.kind === "challenge") await run("INSERT IGNORE INTO challenge_members (user_id, plan, order_id, started_at) VALUES (?, ?, ?, ?)", [p.user_id, p.item, orderId, now], c);
  if (p.kind === "expert") await run("UPDATE bookings SET paid = 1, order_id = ?, status = IF(status IN ('pending_payment','cancelled'), 'paid', status) WHERE id = ?", [orderId, p.item], c);
  if (p.kind === "course") await run("INSERT INTO course_members (user_id, course_id, active, order_id, created_at) VALUES (?, ?, 1, ?, ?) ON DUPLICATE KEY UPDATE active = 1, order_id = VALUES(order_id)", [p.user_id, p.item, orderId, now], c);
});

export const member = {
  async "pay.start"(ctx, b, user) {
    const kind = str(b.kind, 20), item = str(b.item, 64);
    const price = await priceOf(user, kind, item);
    if (!price) return { owned: true };
    if (!live && !pretend) fail(503, "payments_off");
    const orderId = live
      ? (await razorpay("orders", { amount: Math.round(price.amount * 100), currency: price.currency, notes: { user: user.id, kind, item } })).id
      : `test_${newId()}`;
    await run("INSERT INTO payments (order_id, user_id, kind, item, amount, currency, is_test, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [orderId, user.id, kind, item, price.amount, price.currency, pretend || (RAZORPAY_KEY_ID || "").startsWith("rzp_test") ? 1 : 0, new Date()]);
    return { orderId, amount: Math.round(price.amount * 100), currency: price.currency, key: live ? RAZORPAY_KEY_ID : null, pretend };
  },

  // Safe to call again: pages repeat it if someone closed the tab right after paying.
  async "pay.confirm"(ctx, b, user) {
    const p = await one("SELECT * FROM payments WHERE order_id = ? AND user_id = ?", [str(b.orderId, 64), user.id]);
    if (!p) fail(404, "not_your_order");
    if (p.status === "paid") return { paid: true };
    if (p.order_id.startsWith("test_")) {
      if (!pretend) fail(403, "not_allowed");
      await complete(p.order_id, p.order_id);
      return { paid: true };
    }
    if (!live) fail(503, "payments_off");
    const { items } = await razorpay(`orders/${p.order_id}/payments`);
    let payment = items.find(x => x.status === "captured");
    if (!payment) {
      const held = items.find(x => x.status === "authorized");
      if (held) payment = await razorpay(`payments/${held.id}/capture`, { amount: held.amount, currency: held.currency });
    }
    if (!payment || payment.status !== "captured") return { paid: false };
    await complete(p.order_id, payment.id);
    return { paid: true };
  }
};
