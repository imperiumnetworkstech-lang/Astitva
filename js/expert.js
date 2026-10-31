// ===================== Talk to an Expert page =====================
// Flow: fill an appointment request form (name/phone/preferred date+time/message)
// -> pay (or free instantly if admin) -> request sits as a booking doc that the
// admin dashboard can see and manage.
import {
  db, doc, collection, getDoc, setDoc, updateDoc, serverTimestamp, increment,
  isAdminEmail, PRICING, ZOOM_JOIN_URL, CALENDLY_URL
} from "./firebase-config.js";
import { watchAuth, ensureUserDoc, ensureConsent } from "./auth.js";
import { loadGrant, accessFor } from "./course-logic.js";
import { toast } from "./main.js";
import { openCheckout } from "./payment.js";
import { LIFE_AREAS } from "./journeys-data.js";

const $ = (id) => document.getElementById(id);
let currentUser = null, userData = null, isAdmin = false;
// Admins and anyone with a 1:1 grant book without paying.
let freeSession = false;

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
  // Profile and free-access grant in parallel — each round trip is ~0.4s.
  const [snap, grant] = await Promise.all([ensureUserDoc(user), loadGrant(user)]);
  await ensureConsent(user, snap.data());
  freeSession = accessFor(user, grant).freeExpert;
  userData = snap.data() || {};
  await render();
  $("pageLoader").style.display = "none";
});

async function reloadUser() {
  const snap = await getDoc(doc(db, "users", currentUser.uid));
  userData = snap.data() || {};
}

function renderLoggedOut() {
  $("cohortCallBody").innerHTML = `<p class="form-hint">For members of the 21-Day Alignment Journey.</p>`;
  $("expertSessionBody").innerHTML = `
    <ul class="consent-list" style="margin:6px 0 16px;">
      <li><i class="bi bi-gift-fill"></i><span><strong>Free 30-minute taster</strong> for the first ${PRICING.freeTaster.seatsTotal} founding members</span></li>
      <li><i class="bi bi-camera-video-fill"></i><span><strong>Full 60-minute session</strong> — £${PRICING.expertSession.amount}</span></li>
      <li><i class="bi bi-laptop"></i><span>Joins right here on the site — no app to install</span></li>
    </ul>
    <a href="login.html#signup" class="btn btn-primary btn-block">Sign in to book</a>`;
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
      <p class="form-hint">Weekly calls are for members of the 21-Day Alignment Journey.</p>
      <a href="challenge.html" class="btn btn-outline btn-block">See the 21-Day Alignment Journey</a>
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
  const tasterAvailable = tasterSeatsLeft > 0 && !userData.usedFreeTaster && !freeSession;
  sessionType = tasterAvailable ? "taster" : "standard";

  $("expertSessionBody").innerHTML = `
    ${previousBooking ? `<p class="badge ${STATUS_LABEL[previousBooking.status]?.cls || "badge-lock"}" style="margin-bottom:14px;">Previous session: ${escapeHtml(STATUS_LABEL[previousBooking.status]?.text || previousBooking.status)}</p>` : ""}

    <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:20px;">
      ${tasterAvailable ? `
      <label class="session-type-opt" style="display:flex;align-items:center;gap:12px;border:1.5px solid var(--border);border-radius:var(--radius-sm);padding:14px;cursor:pointer;">
        <input type="radio" name="sessionType" value="taster" checked style="width:auto;">
        <span><strong>Free Taster — 30 min</strong><br><span class="form-hint">${tasterSeatsLeft} of ${PRICING.freeTaster.seatsTotal} founding spots left · one area of your choice</span></span>
      </label>` : `
      ${freeSession ? "" : `<div style="border:1.5px solid var(--border);border-radius:var(--radius-sm);padding:14px;opacity:.55;">
        <strong>Free Taster — 30 min</strong><br><span class="form-hint">${userData.usedFreeTaster ? "You've already used your free taster session." : "All founding taster spots have been claimed."}</span>
      </div>`}`}
      <label class="session-type-opt" style="display:flex;align-items:center;gap:12px;border:1.5px solid var(--border);border-radius:var(--radius-sm);padding:14px;cursor:pointer;">
        <input type="radio" name="sessionType" value="standard" ${tasterAvailable ? "" : "checked"} style="width:auto;">
        <span><strong>Full Session — 60 min</strong><br><span class="form-hint">${freeSession ? "Free for you" : `£${PRICING.expertSession.amount}`} · a deeper, focused conversation with Murti</span></span>
      </label>
    </div>

    <form id="bookingForm">
      <div class="form-group">
        <label for="bkName">Your name</label>
        <input type="text" id="bkName" required autocomplete="name" value="${escapeHtml(userData.displayName || currentUser.displayName || "")}">
      </div>
      <div class="form-group">
        <label for="bkEmail">Email</label>
        <input type="email" id="bkEmail" value="${escapeHtml(currentUser.email)}" disabled>
      </div>
      <div class="form-group">
        <label for="bkPhone">Phone number</label>
        <input type="tel" id="bkPhone" required autocomplete="tel" placeholder="e.g. 07123 456789" value="${escapeHtml(userData.phone || "")}">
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
  if (freeSession) return "Request My Session — Free";
  if (sessionType === "taster") return "Claim My Free Taster Session";
  return `Request Appointment — then Pay £${PRICING.expertSession.amount}`;
}

async function handleBookingSubmit(e) {
  e.preventDefault();
  const name = $("bkName").value.trim();
  const phone = $("bkPhone").value.trim();
  const message = $("bkMessage").value.trim();
  const isTaster = sessionType === "taster" && !freeSession;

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
    // Free requests (taster / gifted) wait for Murti to confirm a time, like paid ones.
    status: isAdmin ? "confirmed" : ((freeSession || isTaster) ? "paid" : "pending_payment"),
    paid: !!(freeSession || isTaster),
    free: !!(freeSession || isTaster),
    createdAt: serverTimestamp()
  };

  try {
    await setDoc(ref, bookingData);
    await updateDoc(doc(db, "users", currentUser.uid), {
      expertBookingId: ref.id,
      ...((freeSession || isTaster) ? { expertSessionPaid: true, expertSessionAt: serverTimestamp() } : {}),
      ...(isTaster ? { usedFreeTaster: true } : {})
    });
    if (isTaster) {
      await setDoc(doc(db, "meta", "freeTaster"), { seatsTaken: increment(1) }, { merge: true });
    }
    await reloadUser();

    if (freeSession) {
      toast(isAdmin ? "Appointment confirmed — admin free access." : "Request sent — Murti will email you to confirm a time.", "success");
      await render();
      return;
    }
    if (isTaster) {
      toast("Your free taster is booked — Murti will email you to arrange a time.", "success");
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
  // Join only once Murti has confirmed a time; "paid" = request sent, waiting for that.
  const canJoin = booking.status === "confirmed";
  const calendlyReady = CALENDLY_URL && !CALENDLY_URL.includes("YOUR-HANDLE");
  const isTaster = booking.type === "taster";
  const areaObj = isTaster ? LIFE_AREAS.find(a => a.slug === booking.area) : null;

  let actionHtml = "";
  if (booking.status === "pending_payment") {
    actionHtml = `
      <button class="btn btn-gold btn-block" id="payNowBtn" type="button">Complete Payment — £${PRICING.expertSession.amount}</button>
      <button class="btn btn-ghost btn-block" id="cancelBookingBtn" type="button" style="margin-top:8px;">Cancel this request</button>`;
  } else if (booking.status === "paid") {
    actionHtml = `
      <div class="callout" style="margin-bottom:12px;"><p>Murti will email <strong>${escapeHtml(booking.email)}</strong> to confirm your time. The "Join" button appears here once it's confirmed.</p></div>
      ${calendlyReady ? `<a href="${CALENDLY_URL}" target="_blank" rel="noopener" class="btn btn-outline btn-block">Pick a time now</a>` : ""}`;
  } else if (canJoin) {
    actionHtml = `
      ${calendlyReady ? `<a href="${CALENDLY_URL}" target="_blank" rel="noopener" class="btn btn-outline btn-block" style="margin-bottom:12px;">Change my time</a>` : ""}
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
  const cancelBtn = $("cancelBookingBtn");
  if (cancelBtn) {
    cancelBtn.addEventListener("click", async () => {
      cancelBtn.disabled = true;
      try {
        await updateDoc(doc(db, "bookings", booking.id), { status: "cancelled" });
        toast("Request cancelled.", "success");
        await render();
      } catch (e) {
        toast("Couldn't cancel — please try again.", "error");
        cancelBtn.disabled = false;
      }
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
