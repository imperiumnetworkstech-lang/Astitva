// Payments for everything sold. The price always comes from here, never from the browser,
// and nothing opens until Razorpay itself says the money arrived.
import { col, get, out, transaction, changes } from "./firebase.mjs";
import { fail, newId, str } from "./util.mjs";
import { accessOf, challengeIsOpen, foundingTaken, journeyOf, purchaseId } from "./member.mjs";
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
    return journeyOf(user.data, item) ? null : gbp(PRICING.journey.amount);
  }
  if (kind === "challenge") {
    if (user.data.enrolled) return null;
    if (!challengeIsOpen(user, await accessOf(user))) fail(403, "not_open_yet");
    if (item === "standard") return gbp(PRICING.standard.amount);
    if (item !== "founding") fail(404, "not_for_sale");
    if (await foundingTaken() >= PRICING.founding.seatsTotal) fail(409, "seats_gone");
    return gbp(PRICING.founding.amount);
  }
  if (!/^[\w-]{1,64}$/.test(item)) fail(404, "not_for_sale");
  if (kind === "expert") {
    const b = await get("bookings", item);
    if (b?.uid !== user.id) fail(404, "not_for_sale");
    if (b.paid) return null;
    if (b.status !== "pending_payment") fail(404, "not_for_sale");
    return gbp(PRICING.expertSession.amount);
  }
  if (kind === "course") {
    if ((await get("purchases", purchaseId(user.id, item)))?.active) return null;
    const c = await get("courses", item);
    return c?.published && c.price > 0 ? { amount: c.price, currency: c.currency } : fail(404, "not_for_sale");
  }
  fail(400, "bad_value");
}

// Records the money and opens what was bought, together, and only once.
const complete = (orderId, paymentId) => transaction(async (t) => {
  const ref = col("payments").doc(orderId), p = out(await t.get(ref));
  if (p.status === "paid" || !p.uid) return;
  const now = new Date(), user = col("users").doc(p.uid);
  if (p.kind === "journey") {
    if (!journeyOf(out(await t.get(user)), p.item)) t.update(user, ...changes([["journeys", p.item, "paid"], true], [["journeys", p.item, "paymentId"], paymentId], [["journeys", p.item, "purchasedAt"], now]));
  }
  if (p.kind === "challenge") {
    if (!out(await t.get(user)).enrolled) t.update(user, { enrolled: true, enrolledPlan: p.item, challengeStart: now, lastPaymentId: paymentId });
  }
  if (p.kind === "expert") {
    const booking = col("bookings").doc(p.item), { status } = out(await t.get(booking));
    t.update(booking, { paid: true, paymentId, status: ["pending_payment", "cancelled"].includes(status) ? "paid" : status });
  }
  if (p.kind === "course") {
    t.set(col("purchases").doc(purchaseId(p.uid, p.item)), { uid: p.uid, courseId: p.item, active: true, via: "payment", orderId, paymentId, amount: p.amount, currency: p.currency, isTest: p.isTest, createdAt: now });
  }
  t.update(ref, { status: "paid", paymentId, paidAt: now });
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
    await col("payments").doc(orderId).create({ uid: user.id, kind, item, amount: price.amount, currency: price.currency, status: "created", isTest: pretend || (RAZORPAY_KEY_ID || "").startsWith("rzp_test"), createdAt: new Date() });
    return { orderId, amount: Math.round(price.amount * 100), currency: price.currency, key: live ? RAZORPAY_KEY_ID : null, pretend };
  },

  // Safe to call again: pages repeat it if someone closed the tab right after paying.
  async "pay.confirm"(ctx, b, user) {
    const id = str(b.orderId, 64), p = /^\w+$/.test(id) ? await get("payments", id) : null;
    if (p?.uid !== user.id) fail(404, "not_your_order");
    if (p.status === "paid") return { paid: true };
    if (p.id.startsWith("test_")) {
      if (!pretend) fail(403, "not_allowed");
      await complete(p.id, p.id);
      return { paid: true };
    }
    if (!live) fail(503, "payments_off");
    const { items } = await razorpay(`orders/${p.id}/payments`);
    let payment = items.find(x => x.status === "captured");
    if (!payment) {
      const held = items.find(x => x.status === "authorized");
      if (held) payment = await razorpay(`payments/${held.id}/capture`, { amount: held.amount, currency: held.currency });
    }
    if (!payment || payment.status !== "captured") return { paid: false };
    await complete(p.id, payment.id);
    return { paid: true };
  }
};
