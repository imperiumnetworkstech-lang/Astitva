// ===================== Admin dashboard =====================
import {
  db, doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, collection, getDocs, query, orderBy, isAdminEmail, PRICING,
  helperAuthAndDb, createUserWithEmailAndPassword, updateProfile, sendPasswordResetEmail, signOut
} from "./firebase-config.js";
import { watchAuth } from "./auth.js";
import { liveStreak } from "./course-logic.js";
import { toast } from "./main.js";
import { LIFE_AREAS } from "./journeys-data.js";

const $ = (id) => document.getElementById(id);

function toDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === "function") return ts.toDate();
  return new Date(ts);
}
function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}

const BOOKING_STATUSES = ["pending_payment", "paid", "confirmed", "completed", "cancelled"];
const TIME_LABELS = { "09:00": "9:00 AM", "10:00": "10:00 AM", "11:00": "11:00 AM", "12:00": "12:00 PM", "14:00": "2:00 PM", "15:00": "3:00 PM", "16:00": "4:00 PM", "17:00": "5:00 PM", "18:00": "6:00 PM" };
function areaLabel(slug) {
  const a = LIFE_AREAS.find(x => x.slug === slug);
  return a ? `<i class="bi ${a.icon}"></i> ${a.title}` : "—";
}
// Plain-text version (no HTML) for use inside mailto: bodies.
function areaLabelPlain(slug) {
  const a = LIFE_AREAS.find(x => x.slug === slug);
  return a ? a.title : "—";
}
function formatSlotDate(str) {
  if (!str) return "—";
  const d = new Date(str + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

watchAuth(async (user) => {
  if (!user || !isAdminEmail(user.email)) {
    $("pageLoader").style.display = "none";
    $("accessDenied").style.display = "block";
    return;
  }
  await loadAdmin();
  $("pageLoader").style.display = "none";
  $("adminContent").style.display = "block";
});

async function loadAdmin() {
  const [usersSnap, seatsSnap, tasterSnap, bookingsSnap, publishedSnap, grantsSnap] = await Promise.all([
    getDocs(query(collection(db, "users"), orderBy("createdAt", "desc"))).catch(() => getDocs(collection(db, "users"))),
    getDoc(doc(db, "meta", "foundingCohort")),
    getDoc(doc(db, "meta", "freeTaster")),
    getDocs(query(collection(db, "bookings"), orderBy("createdAt", "desc"))).catch(() => getDocs(collection(db, "bookings"))),
    // Fails until the testimonials rule in firestore.rules is published — don't let that break the page.
    getDocs(collection(db, "testimonials")).catch(() => null),
    getDocs(collection(db, "grants")).catch(() => null)
  ]);

  const grants = [];
  if (grantsSnap) grantsSnap.forEach(d => grants.push({ email: d.id, ...d.data() }));
  const grantedEmails = new Set(grants.map(g => g.email));
  renderGrants(grants, !!grantsSnap);

  const users = [];
  usersSnap.forEach(d => users.push({ id: d.id, ...d.data() }));

  const bookings = [];
  bookingsSnap.forEach(d => bookings.push({ id: d.id, ...d.data() }));
  renderBookings(bookings);

  const seatsTaken = seatsSnap.exists() ? (seatsSnap.data().seatsTaken || 0) : 0;
  const tasterTaken = tasterSnap.exists() ? (tasterSnap.data().seatsTaken || 0) : 0;
  const enrolledCount = users.filter(u => u.enrolled).length;
  const journeysPurchased = users.reduce((sum, u) => sum + Object.values(u.journeys || {}).filter(j => j.paid).length, 0);
  const day21Count = users.filter(u => u.challengeProgress && u.challengeProgress["21"] && u.challengeProgress["21"].completed).length;

  $("adminStats").innerHTML = `
    <div class="stat-pill"><div class="n">${users.length}</div><div class="l">Total Members</div></div>
    <div class="stat-pill"><div class="n">${journeysPurchased}</div><div class="l">Journeys Purchased</div></div>
    <div class="stat-pill"><div class="n">${seatsTaken}/${PRICING.founding.seatsTotal}</div><div class="l">Founding Seats</div></div>
    <div class="stat-pill"><div class="n">${tasterTaken}/${PRICING.freeTaster.seatsTotal}</div><div class="l">Free Tasters Claimed</div></div>
    <div class="stat-pill"><div class="n">${enrolledCount}</div><div class="l">Enrolled (21-Day)</div></div>
    <div class="stat-pill"><div class="n">${day21Count}</div><div class="l">Completed Day 21</div></div>
  `;

  $("usersTableBody").innerHTML = users.map(u => {
    const journeysList = Object.values(u.journeys || {});
    const journeysPaidCount = journeysList.filter(j => j.paid).length;
    const journeysCompletedCount = journeysList.filter(j => j.completed).length;
    const challengeCompleted = u.challengeProgress ? Object.values(u.challengeProgress).filter(p => p.completed).length : 0;
    const joined = toDate(u.createdAt);
    const admin = isAdminEmail(u.email);
    return `
      <tr>
        <td>${escapeHtml(u.displayName || "—")}</td>
        <td>${escapeHtml(u.email || "—")}</td>
        <td>${admin ? `<span class="badge badge-warn">Admin</span>` : (grantedEmails.has((u.email || "").toLowerCase()) ? `<span class="badge badge-warn">Gifted</span>` : `<span class="badge badge-lock">Member</span>`)}</td>
        <td>${liveStreak(u.streak) ? `<i class="bi bi-fire" style="color:#E8590C;"></i> ${liveStreak(u.streak)}` : "—"}</td>
        <td>${journeysPaidCount ? `<span class="badge badge-success">${journeysPaidCount} purchased</span>` : `<span class="badge badge-lock">none</span>`}</td>
        <td>${journeysCompletedCount || "—"}</td>
        <td>${u.enrolled ? `<span class="badge badge-success">${escapeHtml(u.enrolledPlan || "yes")}</span>` : `<span class="badge badge-lock">no</span>`}</td>
        <td>${u.enrolled ? `${challengeCompleted} / 21` : "—"}</td>
        <td>${joined ? joined.toLocaleDateString("en-GB") : "—"}</td>
      </tr>`;
  }).join("") || `<tr><td colspan="9" style="text-align:center;color:var(--ink-faint);">No members yet.</td></tr>`;

  const testimonials = [];
  users.forEach(u => {
    (u.testimonials || []).forEach(t => testimonials.push({ ...t, uid: u.id, email: u.email, displayName: u.displayName }));
  });
  const publishedIds = new Set();
  if (publishedSnap) publishedSnap.forEach(d => publishedIds.add(d.id));

  $("testimonialsGrid").innerHTML = testimonials.length
    ? testimonials.map(t => `
      <div class="testimonial">
        <div class="stars">${'<i class="bi bi-star-fill"></i>'.repeat(5)}</div>
        <p>"${escapeHtml(t.text)}"</p>
        <div class="who">
          <div class="avatar">${escapeHtml((t.displayName || t.email || "?")[0].toUpperCase())}</div>
          <div>
            <div class="who-name">${escapeHtml(t.displayName || t.email)}</div>
            <div class="who-meta">${t.journeyTitle ? escapeHtml(t.journeyTitle) + " · " : ""}Day ${t.day} · ${t.shareOk ? "OK to publish" : "Private — internal only"}</div>
          </div>
        </div>
        ${t.shareOk ? (() => {
          const published = publishedIds.has(testimonialId(t));
          return `
          <div style="margin-top:14px;">
            ${published ? `<span class="badge badge-success" style="margin-right:8px;">On homepage</span>` : ""}
            <button class="btn btn-sm ${published ? "btn-ghost" : "btn-outline"} tm-publish-btn" type="button"
              data-uid="${escapeHtml(t.uid)}" data-day="${escapeHtml(t.day)}" data-published="${published}">
              ${published ? "Remove from Homepage" : "Publish to Homepage"}
            </button>
          </div>`;
        })() : ""}
      </div>`).join("")
    : `<div class="testimonial-empty" style="grid-column:1/-1;">No testimonials submitted yet.</div>`;

  document.querySelectorAll(".tm-publish-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const t = testimonials.find(x => x.uid === btn.dataset.uid && String(x.day) === btn.dataset.day);
      if (!t) return;
      btn.disabled = true;
      try {
        if (btn.dataset.published === "true") {
          await deleteDoc(doc(db, "testimonials", testimonialId(t)));
          toast("Removed from the homepage.", "success");
        } else {
          // First name only — that's what the member agreed to on Day 21.
          await setDoc(doc(db, "testimonials", testimonialId(t)), {
            text: t.text,
            name: (t.name || t.displayName || "").trim().split(" ")[0] || "A founding member",
            day: t.day,
            journeyTitle: t.journeyTitle || "",
            publishedAt: serverTimestamp()
          });
          toast("Published to the homepage.", "success");
        }
        await loadAdmin();
      } catch (e) {
        toast("Couldn't update the homepage — have the latest firestore.rules been published?", "error");
        btn.disabled = false;
      }
    });
  });
}

// One public doc per member testimonial, so publishing twice just overwrites.
function testimonialId(t) {
  return `${t.uid}_day${t.day}${t.journey ? "_" + t.journey : ""}`;
}

function renderBookings(bookings) {
  const byId = {};
  bookings.forEach(b => { byId[b.id] = b; });

  $("bookingsTableBody").innerHTML = bookings.length ? bookings.map(b => {
    const submitted = toDate(b.createdAt);
    const emailSent = !!b.confirmationEmailSentAt;
    return `
      <tr data-booking-id="${b.id}" data-uid="${escapeHtml(b.uid || "")}">
        <td>
          ${b.type === "taster" ? `<span class="badge badge-warn" style="margin-bottom:4px;">Free Taster</span><br>` : ""}
          ${escapeHtml(b.name)}<br>
          <span style="color:var(--ink-faint);font-size:.78rem;">${escapeHtml(b.email)}</span><br>
          <button class="btn btn-sm btn-outline bk-email-btn" type="button" style="margin-top:8px;"><i class="bi bi-envelope-fill icon-inline"></i>Send Email${emailSent ? " Again" : ""}</button>
          ${emailSent ? `<div class="form-hint" style="margin-top:4px;">Sent</div>` : ""}
        </td>
        <td>${escapeHtml(b.phone)}</td>
        <td>${b.type === "taster"
          ? `<span class="badge badge-lock">${areaLabel(b.area)}</span>`
          : `${formatSlotDate(b.preferredDate)}<br><span style="color:var(--ink-faint);font-size:.78rem;">${escapeHtml(TIME_LABELS[b.preferredTime] || b.preferredTime)}</span>`}</td>
        <td style="max-width:220px;white-space:normal;">${escapeHtml(b.message)}</td>
        <td>${b.paid ? `<span class="badge badge-success">Paid</span>` : `<span class="badge badge-lock">Unpaid</span>`}</td>
        <td>
          <select class="bk-status-select" style="padding:6px 8px;border-radius:6px;border:1px solid var(--border);font-size:.82rem;">
            ${BOOKING_STATUSES.map(s => `<option value="${s}" ${s === b.status ? "selected" : ""}>${s.replace("_", " ")}</option>`).join("")}
          </select>
        </td>
        <td>${submitted ? submitted.toLocaleDateString("en-GB") : "—"}</td>
        <td style="display:flex;flex-direction:column;gap:6px;">
          <button class="btn btn-sm btn-outline bk-save-btn" type="button">Save</button>
          ${!b.paid ? `<button class="btn btn-sm btn-gold bk-comp-btn" type="button">Grant Free</button>` : ""}
        </td>
      </tr>`;
  }).join("") : `<tr><td colspan="8" style="text-align:center;color:var(--ink-faint);">No session requests yet.</td></tr>`;

  document.querySelectorAll(".bk-save-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const row = btn.closest("tr");
      const bookingId = row.dataset.bookingId;
      const status = row.querySelector(".bk-status-select").value;
      btn.disabled = true;
      try {
        await updateDoc(doc(db, "bookings", bookingId), { status });
        toast("Status updated.", "success");
      } catch (e) {
        toast("Couldn't update status.", "error");
      }
      btn.disabled = false;
    });
  });

  document.querySelectorAll(".bk-comp-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const row = btn.closest("tr");
      const bookingId = row.dataset.bookingId;
      const uid = row.dataset.uid;
      btn.disabled = true;
      try {
        await updateDoc(doc(db, "bookings", bookingId), { paid: true, status: "confirmed" });
        if (uid) {
          await updateDoc(doc(db, "users", uid), { expertSessionPaid: true, expertSessionAt: serverTimestamp() });
        }
        toast("Granted free access for this session.", "success");
        await loadAdmin();
      } catch (e) {
        toast("Couldn't grant free access.", "error");
        btn.disabled = false;
      }
    });
  });

  document.querySelectorAll(".bk-email-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const row = btn.closest("tr");
      const bookingId = row.dataset.bookingId;
      const booking = byId[bookingId];
      if (!booking) return;
      btn.disabled = true;
      try {
        // Marking it confirmed here is what makes the change show up in the
        // member's own portal (expert.html reads booking.status).
        await updateDoc(doc(db, "bookings", bookingId), {
          status: "confirmed",
          confirmationEmailSentAt: serverTimestamp()
        });
        toast("Marked confirmed — opening your email client…", "success");
      } catch (e) {
        toast("Couldn't update status, but opening your email client anyway.", "error");
      }
      window.open(buildConfirmationMailto(booking), "_blank");
      await loadAdmin();
    });
  });
}

function buildConfirmationMailto(booking) {
  const isTaster = booking.type === "taster";
  const dateLabel = formatSlotDate(booking.preferredDate);
  const timeLabel = TIME_LABELS[booking.preferredTime] || booking.preferredTime;
  const subject = isTaster
    ? `Your free ASTITVA taster session — let's find a time`
    : `Your ASTITVA 1:1 session — confirmed for ${dateLabel}`;
  const body = isTaster
    ? `Hi ${booking.name},

Your free 30-minute taster session with Murti is confirmed — congratulations on being one of our first ${PRICING.freeTaster.seatsTotal} founding members!

Focus area: ${areaLabelPlain(booking.area)}

Reply to this email with a couple of times that work for you over the next week, and we'll lock it in.

On the day, just log back into your ASTITVA account and open "Talk to an Expert" — click "Join Your Session" there and it opens right on the site, no extra app needed.

Looking forward to it.

Warmly,
The ASTITVA Team`
    : `Hi ${booking.name},

Your 1:1 session with Murti is confirmed:

Date: ${dateLabel}
Time: ${timeLabel} (London, UK time)

On the day, just log back into your ASTITVA account and open "Talk to an Expert" — click "Join Your Session" there and it opens right on the site, no extra app needed.

Looking forward to it.

Warmly,
The ASTITVA Team`;
  return `mailto:${encodeURIComponent(booking.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// ---------------- Free access grants ----------------
// grants/{email} — read by course-logic.js loadGrant() when that person signs in.
const GRANT_LABELS = { journeys: "7-day", challenge: "21-day", expert: "1:1", skipOrder: "skip order" };

function renderGrants(grants, ok) {
  const body = $("grantsTableBody");
  if (!ok) {
    body.innerHTML = `<tr><td colspan="5" style="color:var(--danger);">Couldn't load — publish the latest firestore.rules (it adds the grants rule).</td></tr>`;
    return;
  }
  body.innerHTML = grants.length ? grants.map(g => {
    const added = toDate(g.createdAt);
    const what = Object.keys(GRANT_LABELS).filter(k => g[k]).map(k => `<span class="badge badge-success" style="margin:2px;">${GRANT_LABELS[k]}</span>`).join("");
    return `
      <tr>
        <td>${escapeHtml(g.email)}</td>
        <td>${what || "—"}</td>
        <td style="white-space:normal;max-width:220px;">${escapeHtml(g.note || "")}</td>
        <td>${added ? added.toLocaleDateString("en-GB") : "—"}</td>
        <td><button class="btn btn-sm btn-ghost gr-revoke" type="button" data-email="${escapeHtml(g.email)}">Revoke</button></td>
      </tr>`;
  }).join("") : `<tr><td colspan="5" style="text-align:center;color:var(--ink-faint);">No one yet.</td></tr>`;

  body.querySelectorAll(".gr-revoke").forEach(btn => btn.addEventListener("click", async () => {
    if (!confirm(`Remove free access for ${btn.dataset.email}? Anything they already started stays unlocked.`)) return;
    btn.disabled = true;
    try {
      await deleteDoc(doc(db, "grants", btn.dataset.email));
      toast("Free access removed.", "success");
      await loadAdmin();
    } catch (e) {
      toast("Couldn't remove it — please try again.", "error");
      btn.disabled = false;
    }
  }));
}

$("grantForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("grEmail").value.trim().toLowerCase();
  if (!email) return;
  const grant = {
    journeys: $("grJourneys").checked,
    challenge: $("grChallenge").checked,
    expert: $("grExpert").checked,
    skipOrder: $("grSkip").checked,
    note: $("grNote").value.trim(),
    createdAt: serverTimestamp()
  };
  if (!grant.journeys && !grant.challenge && !grant.expert && !grant.skipOrder) {
    toast("Tick at least one thing to give for free.", "error");
    return;
  }
  const btn = $("grSubmit");
  btn.disabled = true;
  try {
    await setDoc(doc(db, "grants", email), grant);
    if ($("grCreate").checked) {
      const created = await createLoginFor(email, $("grName").value.trim());
      toast(created
        ? `Login created — ${email} will get an email to set their password.`
        : `${email} already has an account — their free access applies next time they sign in.`, "success");
    } else {
      toast(`Done — ${email} has free access once they sign in.`, "success");
    }
    $("grantForm").reset();
    $("grNameWrap").style.display = "none";
    $("grJourneys").checked = true;
    $("grChallenge").checked = true;
    await loadAdmin();
  } catch (err) {
    toast("Couldn't save — publish the latest firestore.rules first.", "error");
  }
  btn.disabled = false;
});

$("grCreate").addEventListener("change", () => {
  $("grNameWrap").style.display = $("grCreate").checked ? "block" : "none";
});

// Create the account on a separate Firebase instance (so the admin stays signed in),
// write its user doc as that new user, then email a "set your password" link.
// Returns false if the email already has an account.
async function createLoginFor(email, name) {
  const { auth: helperAuth, db: helperDb } = helperAuthAndDb();
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  const tempPassword = Array.from(bytes, b => b.toString(36).padStart(2, "0")).join("") + "Aa1!";
  let cred;
  try {
    cred = await createUserWithEmailAndPassword(helperAuth, email, tempPassword);
  } catch (e) {
    if (e && e.code === "auth/email-already-in-use") return false;
    throw e;
  }
  const displayName = name || email.split("@")[0];
  await updateProfile(cred.user, { displayName });
  await setDoc(doc(helperDb, "users", cred.user.uid), {
    email, displayName, photoURL: null, provider: "password",
    createdAt: serverTimestamp(), role: "user", createdByAdmin: true,
    enrolled: false, challengeProgress: {}, testimonials: [],
    streak: { current: 0, best: 0, lastDay: null }
  });
  await sendPasswordResetEmail(helperAuth, email);
  await signOut(helperAuth);
  return true;
}
