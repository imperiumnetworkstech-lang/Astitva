// ===================== Razorpay checkout wrapper =====================
// Real payments need RAZORPAY_KEY_ID set in js/firebase-config.js (see README).
// Until then, checkout runs in a clearly-labelled TEST MODE so the rest of the
// site (unlocking, seat counts, etc.) can be built and demoed end to end.
import { RAZORPAY_KEY_ID } from "./firebase-config.js";

let scriptPromise = null;
function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load Razorpay checkout script."));
    document.head.appendChild(s);
  });
  return scriptPromise;
}

function isPlaceholderKey() {
  return !RAZORPAY_KEY_ID || RAZORPAY_KEY_ID.startsWith("YOUR_");
}

/**
 * openCheckout({ amount, currency, label, description, email, name, onSuccess, onDismiss })
 * amount is in whole pounds (e.g. 47). onSuccess(paymentId, {test:boolean}) fires after payment.
 */
export async function openCheckout(opts) {
  const { amount, currency = "GBP", label, description, email, name, onSuccess, onDismiss } = opts;

  if (isPlaceholderKey()) {
    showTestModePrompt({ amount, currency, label, description, onSuccess, onDismiss });
    return;
  }

  try {
    await loadRazorpayScript();
  } catch (e) {
    showTestModePrompt({ amount, currency, label, description, onSuccess, onDismiss, scriptFailed: true });
    return;
  }

  // NOTE: For production, create the Razorpay order_id on a backend and verify
  // the payment signature server-side before granting access. This client-only
  // flow is fine for a pilot but should not be trusted for high-value goods.
  const rzp = new window.Razorpay({
    key: RAZORPAY_KEY_ID,
    amount: Math.round(amount * 100),
    currency,
    name: "ASTITVA",
    description: description || label,
    prefill: { email, name },
    theme: { color: "#5B45E6" },
    handler: function (response) {
      onSuccess && onSuccess(response.razorpay_payment_id, { test: false });
    },
    modal: {
      ondismiss: function () { onDismiss && onDismiss(); }
    }
  });
  rzp.on("payment.failed", function (resp) {
    window.astitvaToast && window.astitvaToast("Payment failed — please try again.", "error");
    onDismiss && onDismiss();
  });
  rzp.open();
}

function showTestModePrompt({ amount, currency, label, description, onSuccess, onDismiss, scriptFailed }) {
  let overlay = document.getElementById("__testPayModal");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "__testPayModal";
    overlay.className = "modal-overlay";
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = `
    <div class="modal" style="max-width:440px;">
      <button class="modal-close" id="__testPayClose" type="button"><i class="bi bi-x-lg"></i></button>
      <span class="badge badge-warn" style="margin-bottom:14px;">Test Mode</span>
      <h3>${label || "Checkout"}</h3>
      <p style="color:var(--ink-soft);font-size:.92rem;">
        ${scriptFailed ? "Razorpay's checkout script couldn't be loaded (offline?), so this is running in test mode. " : "The site owner hasn't added a live Razorpay key yet, so real payment is disabled. "}
        This simulates a successful payment of <strong>£${amount} ${currency}</strong> for <strong>${description || label}</strong> so you can test the full flow.
      </p>
      <button class="btn btn-primary btn-block" id="__testPaySuccess" type="button">Simulate Successful Payment</button>
      <button class="btn btn-ghost btn-block" id="__testPayCancel" type="button" style="margin-top:10px;">Cancel</button>
    </div>
  `;
  overlay.classList.add("open");
  const close = () => { overlay.classList.remove("open"); onDismiss && onDismiss(); };
  overlay.querySelector("#__testPayClose").onclick = close;
  overlay.querySelector("#__testPayCancel").onclick = close;
  overlay.querySelector("#__testPaySuccess").onclick = () => {
    overlay.classList.remove("open");
    onSuccess && onSuccess("test_" + Date.now(), { test: true });
  };
}
