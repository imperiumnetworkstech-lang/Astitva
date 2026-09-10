// ===================== Talk to an Expert page =====================
// Flow: fill an appointment request form (name/phone/preferred date+time/message)
// -> pay (or free instantly if admin) -> request sits as a booking doc that the
// admin dashboard can see and manage.
import {
  db, doc, collection, getDoc, setDoc, updateDoc, serverTimestamp, increment,
  isAdminEmail, PRICING, ZOOM_JOIN_URL, CALENDLY_URL
} from "./firebase-config.js";
import { watchAuth, ensureUserDoc } from "./auth.js";
import { toast } from "./main.js";
import { openCheckout } from "./payment.js";
import { LIFE_AREAS } from "./journeys-data.js";

const $ = (id) => document.getElementById(id);
let currentUser = null, userData = null, isAdmin = false;

const TIME_SLOTS = [
  { value: "09:00", label: "9:00 AM" },
  { value: "10:00", label: "10:00 AM" },
  { value: "11:00", label: "11:00 AM" },
  { value: "12:00", label: "12:00 PM" },
  { value: "14:00", label: "2:00 PM" },
  { value: "15:00", label: "3:00 PM" },
  { value: "16:00", label: "4:00 PM" },
  { value: "17:00", label: "5:00 PM" },
  { value: "18:00", label: "6:00 PM" }
];

const STATUS_LABEL = {
  pending_payment: { text: "Awaiting payment", cls: "badge-warn" },
  paid: { text: "Request sent — awaiting confirmation", cls: "badge-warn" },
  confirmed: { text: "Confirmed", cls: "badge-success" },
  completed: { text: "Completed", cls: "badge-success" },
  cancelled: { text: "Cancelled", cls: "badge-danger" }
};

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}
function tomorrowStr() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}
function formatDate(str) {
  if (!str) return "";
  const d = new Date(str + "T00:00:00");
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}
function timeLabel(val) {
  const found = TIME_SLOTS.find(t => t.value === val);
  return found ? found.label : val;
}

watchAuth(async (user) => {
  if (!user) {
    $("pageLoader").style.display = "none";
    renderLoggedOut();
    return;
  }
  currentUser = user;
  isAdmin = isAdminEmail(user.email);
  await ensureUserDoc(user);
  await reloadUser();
  await render();
  $("pageLoader").style.display = "none";
});

async function reloadUser() {
  const snap = await getDoc(doc(db, "users", currentUser.uid));
  userData = snap.data() || {};
}

function renderLoggedOut() {
  const msg = `
    <div class="gate-card" style="margin:0;padding:26px;">
      <p style="margin:0;">Log in to access live sessions.</p>
      <a href="login.html" class="btn btn-primary btn-sm" style="margin-top:14px;">Log In</a>
    </div>`;
  $("cohortCallBody").innerHTML = msg;
  $("expertSessionBody").innerHTML = msg;
}

async function render() {
  renderCohortCall();
  await renderExpertSession();
}

// ---------------- Weekly cohort call (unchanged) ----------------
function renderCohortCall() {
  const enrolled = isAdmin || !!userData.enrolled;
  if (enrolled) {
    $("cohortCallBody").innerHTML = `
      <p class="form-hint">Open during the scheduled weekly call time. If the room looks empty, you're early — the link works all week.</p>
      <button class="btn btn-outline btn-block" id="joinCohortBtn" type="button">Join This Week's Call</button>
      <div id="cohortZoomWrap" style="margin-top:18px;"></div>
    `;
    $("joinCohortBtn").addEventListener("click", () => {
      $("cohortZoomWrap").innerHTML = zoomFrameHtml();
    });
  } else {
    $("cohortCallBody").innerHTML = `
      <p class="form-hint">Weekly calls are for members of the 21-Day Challenge.</p>
      <a href="dashboard.html" class="btn btn-outline btn-block">Unlock the 21-Day Challenge</a>
    `;
  }
}

// ---------------- 1:1 expert session: request form -> payment -> status ----------------
async function getTasterSeatsTaken() {
  try {
    const snap = await getDoc(doc(db, "meta", "freeTaster"));
    return snap.exists() ? (snap.data().seatsTaken || 0) : 0;
  } catch (e) { return 0; }
}

async function renderExpertSession() {
  let booking = null;
  if (userData.expertBookingId) {
    const bSnap = await getDoc(doc(db, "bookings", userData.expertBookingId));
    if (bSnap.exists()) booking = { id: bSnap.id, ...bSnap.data() };
  }

  if (!booking || booking.status === "completed" || booking.status === "cancelled") {
    await renderBookingForm(booking);
  } else {
    renderBookingStatus(booking);
  }
}

let sessionType = "standard"; // "standard" | "taster" — which card is selected on the booking form

async function renderBookingForm(previousBooking) {
  const tasterTaken = await getTasterSeatsTaken();
  const tasterSeatsLeft = Math.max(PRICING.freeTaster.seatsTotal - tasterTaken, 0);
  const tasterAvailable = tasterSeatsLeft > 0 && !userData.usedFreeTaster && !isAdmin;
  sessionType = tasterAvailable ? "taster" : "standard";

  $("expertSessionBody").innerHTML = `
    ${previousBooking ? `<p class="badge ${STATUS_LABEL[previousBooking.status]?.cls || "badge-lock"}" style="margin-bottom:14px;">Previous session: ${escapeHtml(STATUS_LABEL[previousBooking.status]?.text || previousBooking.status)}</p>` : ""}

    <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:20px;">
      ${tasterAvailable ? `
      <label class="session-type-opt" style="display:flex;align-items:center;gap:12px;border:1.5px solid var(--border);border-radius:var(--radius-sm);padding:14px;cursor:pointer;">
        <input type="radio" name="sessionType" value="taster" checked style="width:auto;">
        <span><strong>Free Taster — 30 min</strong><br><span class="form-hint">${tasterSeatsLeft} of ${PRICING.freeTaster.seatsTotal} founding spots left · one area of your choice</span></span>
      </label>` : `
      <div style="border:1.5px solid var(--border);border-radius:var(--radius-sm);padding:14px;opacity:.55;">
        <strong>Free Taster — 30 min</strong><br><span class="form-hint">${userData.usedFreeTaster ? "You've already used your free taster session." : "All founding taster spots have been claimed."}</span>
      </div>`}
      <label class="session-type-opt" style="display:flex;align-items:center;gap:12px;border:1.5px solid var(--border);border-radius:var(--radius-sm);padding:14px;cursor:pointer;">
        <input type="radio" name="sessionType" value="standard" ${tasterAvailable ? "" : "checked"} style="width:auto;">
        <span><strong>Full Session — 60 min</strong><br><span class="form-hint">£${PRICING.expertSession.amount} · a deeper, focused conversation with Murti</span></span>
      </label>
    </div>

    <form id="bookingForm">
      <div class="form-group">
        <label for="bkName">Your name</label>
        <input type="text" id="bkName" required value="${escapeHtml(currentUser.displayName || "")}">
      </div>
      <div class="form-group">
        <label for="bkEmail">Email</label>
        <input type="email" id="bkEmail" value="${escapeHtml(currentUser.email)}" disabled>
      </div>
      <div class="form-group">
        <label for="bkPhone">Phone number</label>
        <input type="tel" id="bkPhone" required placeholder="e.g. 07123 456789">
      </div>
      <div id="areaFieldWrap" class="form-group" style="display:${sessionType === "taster" ? "block" : "none"};">
        <label for="bkArea">Which area would you like to focus on?</label>
        <select id="bkArea">
          <option value="">Select an area</option>
          ${LIFE_AREAS.map(a => `<option value="${a.slug}">${escapeHtml(a.title)}</option>`).join("")}
        </select>
      </div>
      <div id="dateTimeFieldWrap" style="display:${sessionType === "standard" ? "block" : "none"};">
        <div class="form-group">
          <label for="bkDate">Preferred date</label>
          <input type="date" id="bkDate" min="${tomorrowStr()}">
        </div>
        <div class="form-group">
          <label for="bkTime">Preferred time (London, UK)</label>
          <select id="bkTime">
            <option value="">Select a time</option>
            ${TIME_SLOTS.map(t => `<option value="${t.value}">${t.label}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label for="bkMessage">What would you like to talk about?</label>
        <textarea id="bkMessage" required placeholder="A little context helps Murti prepare for your session"></textarea>
      </div>
      <button type="submit" class="btn btn-gold btn-block" id="bkSubmit">
        <span class="btn-label">${submitLabel()}</span>
      </button>
      <p class="form-hint" style="margin-top:10px;">We'll confirm your exact slot by email before the session.</p>
    </form>
  `;

  document.querySelectorAll('input[name="sessionType"]').forEach(r => {
    r.addEventListener("change", (e) => {
      sessionType = e.target.value;
      $("areaFieldWrap").style.display = sessionType === "taster" ? "block" : "none";
      $("dateTimeFieldWrap").style.display = sessionType === "standard" ? "block" : "none";
      $("bkSubmit").querySelector(".btn-label").textContent = submitLabel();
    });
  });
  $("bookingForm").addEventListener("submit", handleBookingSubmit);
}

function submitLabel() {
  if (isAdmin) return "Confirm Appointment — Admin (Free)";
  if (sessionType === "taster") return "Claim My Free Taster Session";
  return `Request Appointment — then Pay £${PRICING.expertSession.amount}`;
}

async function handleBookingSubmit(e) {
  e.preventDefault();
  const name = $("bkName").value.trim();
  const phone = $("bkPhone").value.trim();
  const message = $("bkMessage").value.trim();
  const isTaster = sessionType === "taster" && !isAdmin;

  let area = "", date = "", time = "";
  if (isTaster) {
    area = $("bkArea").value;
    if (!name || !phone || !area || !message) { toast("Please fill in every field.", "error"); return; }
  } else {
    date = $("bkDate").value;
    time = $("bkTime").value;
    if (!name || !phone || !date || !time || !message) { toast("Please fill in every field.", "error"); return; }
  }

  const btn = $("bkSubmit");
  btn.disabled = true;
  btn.querySelector(".btn-label").textContent = "Saving…";

  const ref = doc(collection(db, "bookings"));
  const bookingData = {
    uid: currentUser.uid,
    type: isTaster ? "taster" : "standard",
    name,
    email: currentUser.email,
    phone,
    area: isTaster ? area : "",
    preferredDate: date,
    preferredTime: time,
    message,
    status: (isAdmin || isTaster) ? "confirmed" : "pending_payment",
    paid: !!(isAdmin || isTaster),
    createdAt: serverTimestamp()
  };

  try {
    await setDoc(ref, bookingData);
    await updateDoc(doc(db, "users", currentUser.uid), {
      expertBookingId: ref.id,
      ...((isAdmin || isTaster) ? { expertSessionPaid: true, expertSessionAt: serverTimestamp() } : {}),
      ...(isTaster ? { usedFreeTaster: true } : {})
    });
    if (isTaster) {
      await setDoc(doc(db, "meta", "freeTaster"), { seatsTaken: increment(1) }, { merge: true });
    }
    await reloadUser();

    if (isAdmin) {
      toast("Appointment confirmed — admin free access.", "success");
      await render();
      return;
    }
    if (isTaster) {
      toast("Your free taster session is confirmed — Murti will email you to arrange a time.", "success");
      await render();
      return;
    }

    openCheckout({
      amount: PRICING.expertSession.amount,
      label: "1:1 Session with Murti",
      description: `Appointment request — ${formatDate(date)} at ${timeLabel(time)}`,
      email: currentUser.email,
      name,
      onSuccess: async (paymentId, meta) => {
        await updateDoc(doc(db, "bookings", ref.id), {
          paid: true, status: "paid", paymentId, paymentTestMode: !!meta.test
        });
        await updateDoc(doc(db, "users", currentUser.uid), {
          expertSessionPaid: true, expertSessionAt: serverTimestamp()
        });
        await reloadUser();
        toast(meta.test ? "Test payment recorded — request sent to Murti!" : "Payment received — request sent to Murti!", "success");
        await render();
      },
      onDismiss: async () => {
        // Booking stays saved as pending_payment; show the "complete payment" status view instead of a blank form.
        await render();
      }
    });
  } catch (err) {
    toast("Something went wrong saving your request — please try again.", "error");
    btn.disabled = false;
    btn.querySelector(".btn-label").textContent = submitLabel();
  }
}

function renderBookingStatus(booking) {
  const status = STATUS_LABEL[booking.status] || { text: booking.status, cls: "badge-lock" };
  const canJoin = booking.status === "paid" || booking.status === "confirmed";
  const isTaster = booking.type === "taster";
  const areaObj = isTaster ? LIFE_AREAS.find(a => a.slug === booking.area) : null;

  let actionHtml = "";
  if (booking.status === "pending_payment") {
    actionHtml = `<button class="btn btn-gold btn-block" id="payNowBtn" type="button">Complete Payment — £${PRICING.expertSession.amount}</button>`;
  } else if (canJoin) {
    actionHtml = `
      <a href="${CALENDLY_URL}" target="_blank" rel="noopener" class="btn btn-outline btn-block" style="margin-bottom:12px;">${isTaster ? "Pick a Time" : "Adjust My Time Slot"}</a>
      <button class="btn btn-primary btn-block" id="joinExpertBtn" type="button">Join Your Session</button>
      <div id="expertZoomWrap" style="margin-top:18px;"></div>
    `;
  }

  $("expertSessionBody").innerHTML = `
    <span class="badge ${status.cls}" style="margin-bottom:14px;">${escapeHtml(status.text)}</span>
    ${isTaster ? `<span class="badge badge-warn" style="margin-bottom:14px;margin-left:8px;">Free Taster · 30 min</span>` : ""}
    <div class="card" style="padding:16px;margin-bottom:16px;background:var(--cream-dark);border:0;">
      <p style="margin:0 0 6px;font-size:.88rem;"><strong>${escapeHtml(booking.name)}</strong> · ${escapeHtml(booking.phone)}</p>
      ${isTaster
        ? `<p style="margin:0 0 6px;font-size:.88rem;">Focus area: ${areaObj ? `<i class="bi ${areaObj.icon}"></i> ${escapeHtml(areaObj.title)}` : "—"}</p>`
        : `<p style="margin:0 0 6px;font-size:.88rem;">Requested: ${escapeHtml(formatDate(booking.preferredDate))} at ${escapeHtml(timeLabel(booking.preferredTime))}</p>`}
      <p style="margin:0;font-size:.85rem;color:var(--ink-soft);">"${escapeHtml(booking.message)}"</p>
    </div>
    ${actionHtml}
  `;

  const payBtn = $("payNowBtn");
  if (payBtn) {
    payBtn.addEventListener("click", () => {
      openCheckout({
        amount: PRICING.expertSession.amount,
        label: "1:1 Session with Murti",
        description: `Appointment request — ${formatDate(booking.preferredDate)} at ${timeLabel(booking.preferredTime)}`,
        email: currentUser.email,
        name: booking.name,
        onSuccess: async (paymentId, meta) => {
          await updateDoc(doc(db, "bookings", booking.id), {
            paid: true, status: "paid", paymentId, paymentTestMode: !!meta.test
          });
          await updateDoc(doc(db, "users", currentUser.uid), {
            expertSessionPaid: true, expertSessionAt: serverTimestamp()
          });
          toast(meta.test ? "Test payment recorded — request sent to Murti!" : "Payment received — request sent to Murti!", "success");
          await reloadUser();
          await render();
        }
      });
    });
  }
  const joinBtn = $("joinExpertBtn");
  if (joinBtn) {
    joinBtn.addEventListener("click", () => {
      $("expertZoomWrap").innerHTML = zoomFrameHtml();
    });
  }
}

function zoomFrameHtml() {
  const isPlaceholder = ZOOM_JOIN_URL.includes("YOUR_MEETING_ID");
  if (isPlaceholder) {
    return `
      <div class="callout">
        <p><strong>Zoom link not configured yet.</strong> Add your real Zoom web-client join link as <code>ZOOM_JOIN_URL</code> in <code>js/firebase-config.js</code> — see README.md. Once set, the meeting opens directly in this box.</p>
      </div>`;
  }
  return `<div class="zoom-frame-wrap"><iframe src="${ZOOM_JOIN_URL}" allow="camera; microphone; fullscreen; speaker; display-capture" title="Zoom meeting"></iframe></div>`;
}
