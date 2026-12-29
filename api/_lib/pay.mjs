// Payments for everything sold. The price always comes from here, never from the browser,
// and nothing opens until Stripe itself says the money arrived.
import { col, get, list, out, transaction, changes } from "./firebase.mjs";
import { fail, newId, str } from "./util.mjs";
import { accessOf, challengeIsOpen, foundingTaken, journeyOf, purchaseId } from "./member.mjs";
import { PRICING } from "../../js/config.js";
import { JOURNEYS } from "../../js/journeys-data.js";

const KEY = (process.env.STRIPE_SECRET_KEY || "").trim();
export const stripeMode = /^(sk|rk)_live_/.test(KEY) ? "live" : /^(sk|rk)_test_/.test(KEY) ? "test" : "off";
const live = stripeMode !== "off";
// Pretend payments are for your own computer only, whatever the settings say.
const pretend = !live && process.env.ALLOW_TEST_PAYMENTS === "1" && !process.env.VERCEL;

async function stripe(path, body) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${KEY}`, "stripe-version": "2024-06-20" },
    body: body && new URLSearchParams(body)
  });
  if (!res.ok) throw Object.assign(new Error(`Stripe ${path}: ${res.status} ${await res.text()}`), { status: res.status });
  return res.json();
}
const openCheckout = (id) => stripe(`checkout/sessions/${id}`);
// Records it if Stripe says this order's money arrived.
async function settle(order, session) {
  if (session.client_reference_id !== order.id || session.payment_status !== "paid") return false;
  await complete(order.id, session.payment_intent);
  return true;
}
// Someone starting again may have an earlier checkout still open in another tab. If that one was
// paid, it counts; if not, it's closed, so the same thing can't be paid for twice.
async function closeEarlier(user, kind, item) {
  const waiting = await list(col("payments").where("uid", "==", user.id).where("status", "==", "created"));
  for (const order of waiting.filter(p => p.sessionId && p.kind === kind && (kind === "challenge" || p.item === item))) {
    let session = await openCheckout(order.sessionId).catch(e => {
      if (e.status === 404) return { status: "expired" }; // made with another key, e.g. before going live
      throw e;
    });
    if (session.status === "open") {
      session = await stripe(`checkout/sessions/${order.sessionId}/expire`, {}).catch(() => openCheckout(order.sessionId)); // paid this very second?
    }
    if (await settle(order, session)) return true;
    if (session.status === "expired") await col("payments").doc(order.id).update({ status: "expired" });
  }
  return false;
}

// What this costs this person now, or null if they already have it.
async function priceOf(user, kind, item) {
  const gbp = (amount, name) => ({ amount, currency: "GBP", name });
  if (kind === "journey") {
    const j = JOURNEYS.find(x => x.slug === item) || fail(404, "not_for_sale");
    return journeyOf(user.data, item) ? null : gbp(PRICING.journey.amount, `${j.title}: 7-Day Journey`);
  }
  if (kind === "challenge") {
    if (user.data.enrolled) return null;
    if (!challengeIsOpen(user, await accessOf(user))) fail(403, "not_open_yet");
    if (item === "standard") return gbp(PRICING.standard.amount, "21-Day Alignment Journey");
    if (item !== "founding") fail(404, "not_for_sale");
    if (await foundingTaken() >= PRICING.founding.seatsTotal) fail(409, "seats_gone");
    return gbp(PRICING.founding.amount, "21-Day Alignment Journey (founding price)");
  }
  if (!/^[\w-]{1,64}$/.test(item)) fail(404, "not_for_sale");
  if (kind === "expert") {
    const b = await get("bookings", item);
    if (b?.uid !== user.id) fail(404, "not_for_sale");
    if (b.paid) return null;
    if (b.status !== "pending_payment") fail(404, "not_for_sale");
    return gbp(PRICING.expertSession.amount, PRICING.expertSession.label);
  }
  if (kind === "course") {
    if ((await get("purchases", purchaseId(user.id, item)))?.active) return null;
    const c = await get("courses", item);
    return c?.published && c.price > 0 ? { amount: c.price, currency: c.currency, name: c.title } : fail(404, "not_for_sale");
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
    const amount = Math.round(price.amount * 100), orderId = `${live ? "order" : "test"}_${newId()}`;
    let session = {};
    if (live) {
      if (await closeEarlier(user, kind, item)) return { owned: true };
      // Where Stripe sends them back to: the page they were on, always on this website.
      const page = /^\/[\w-]+\.html(#[\w-]*)?$/.test(b.page) ? b.page : "/dashboard.html", [path, hash] = page.split("#");
      session = await stripe("checkout/sessions", {
        mode: "payment", "payment_method_types[0]": "card", client_reference_id: orderId, customer_email: user.email,
        "line_items[0][quantity]": 1, "line_items[0][price_data][currency]": price.currency.toLowerCase(),
        "line_items[0][price_data][unit_amount]": amount, "line_items[0][price_data][product_data][name]": price.name,
        success_url: `${ctx.site}${path}?paid=${orderId}${hash ? `#${hash}` : ""}`, cancel_url: `${ctx.site}${page}`,
        expires_at: Math.floor(Date.now() / 1000) + 35 * 60
      });
    }
    await col("payments").doc(orderId).create({ uid: user.id, kind, item, amount: price.amount, currency: price.currency, status: "created", ...(live ? { sessionId: session.id } : {}), isTest: stripeMode !== "live", createdAt: new Date() });
    return { orderId, amount, currency: price.currency, url: session.url || null, pretend };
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
    return { paid: !!p.sessionId && await settle(p, await openCheckout(p.sessionId)) };
  }
};
