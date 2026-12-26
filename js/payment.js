// ===================== Paying =====================
// The server sets the price, creates the Razorpay order and checks the money arrived before
// anything opens (api/_lib/pay.mjs). On your own computer, without Razorpay keys, it shows a
// clearly-labelled "simulate" window instead; the live site never does.
import { call } from "./api.js";

let scriptPromise = null;
function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();
  return scriptPromise ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = resolve;
    s.onerror = () => { scriptPromise = null; reject(new Error("Could not load Razorpay checkout script.")); };
    document.head.appendChild(s);
  });
}

/**
 * Buy one thing. kind: "journey" | "challenge" | "expert" | "course"; item says which one.
 * Resolves "paid", "closed" (they shut the window) or "waiting" (the money has gone through
 * but isn't confirmed yet, so never invite a second payment). Throws if it couldn't start.
 */
export async function buy(kind, item, { label, me, onConfirming }) {
  const order = await call("pay.start", { kind, item });
  if (order.owned) return "paid";
  if (order.pretend) {
    if (!await pretendToPay(label, order)) return "closed";
  } else {
    await loadRazorpayScript();
    const paid = await new Promise((resolve) => {
      new window.Razorpay({
        key: order.key, order_id: order.orderId, amount: order.amount, currency: order.currency, name: "ASTITVA", description: label,
        prefill: { email: me.email, name: me.displayName }, theme: { color: "#0F6B6F" },
        handler: () => resolve(true),
        modal: { ondismiss: () => resolve(false) }
      }).open();
    });
    if (!paid) return "closed";
  }
  if (onConfirming) onConfirming();
  for (let i = 0; i < 4; i++) {
    try { if ((await call("pay.confirm", { orderId: order.orderId })).paid) return "paid"; } catch (e) { console.warn(e); }
    await new Promise(r => setTimeout(r, 1500 * (i + 1)));
  }
  return "waiting";
}
export const WAITING_MESSAGE = "Your payment is taking longer than usual to confirm. Please don't pay again. Reload this page in a few minutes and it will open.";

function pretendToPay(label, { amount, currency }) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay open";
    overlay.innerHTML = `
      <div class="modal" style="max-width:440px;" role="dialog" aria-modal="true" aria-labelledby="payTestTitle">
        <button class="modal-close" type="button" data-pay="no" aria-label="Close"><i class="bi bi-x-lg"></i></button>
        <span class="badge badge-warn" style="margin-bottom:14px;">Test Mode</span>
        <h3 id="payTestTitle"></h3>
        <p style="color:var(--ink-soft);font-size:.92rem;">No real money moves. This pretends a payment of <strong>${(amount / 100).toLocaleString("en-GB")} ${currency === "INR" ? "INR" : "GBP"}</strong> went through, so you can try the full flow. It only works on your own computer.</p>
        <button class="btn btn-block" type="button" data-pay="yes">Simulate Successful Payment</button>
        <button class="btn btn-ghost btn-block" type="button" data-pay="no" style="margin-top:10px;">Cancel</button>
      </div>`;
    overlay.querySelector("h3").textContent = label;
    document.body.appendChild(overlay);
    overlay.querySelectorAll("[data-pay]").forEach(b => b.addEventListener("click", () => { overlay.remove(); resolve(b.dataset.pay === "yes"); }));
  });
}
