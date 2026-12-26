// ===================== Admin dashboard =====================
import { PRICING } from "./config.js";
import { call, friendlyError } from "./api.js";
import { watchAuth } from "./auth.js";
import { liveStreak } from "./course-logic.js";
import { toast } from "./main.js";
import { LIFE_AREAS, JOURNEYS } from "./journeys-data.js";
import { parseVideo } from "./videos.js";
import { videoHtml } from "./module-player.js";
import { refreshCourses } from "./admin-courses.js";

const $ = (id) => document.getElementById(id);

function toDate(ts) {
  if (!ts) return null;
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
  if (!user || !user.access.admin) {
    $("pageLoader").style.display = "none";
    $("accessDenied").style.display = "block";
    if (!user) $("adminLogin").style.display = "";
    return;
  }
  await loadAdmin();
  $("pageLoader").style.display = "none";
  $("adminContent").style.display = "block";
});

async function loadAdmin() {
  await Promise.all([loadVideos(), loadOverview(), refreshCourses()]);
}

async function loadOverview() {
  const { users, bookings, testimonials, grants, foundingTaken, tastersTaken } = await call("admin.overview");
  const grantedEmails = new Set(grants.map(g => g.email));
  renderGrants(grants);
  renderBookings(bookings);

  const count = (f) => users.filter(f).length;
  const journeysPurchased = users.reduce((sum, u) => sum + u.journeysOwned, 0);

  $("adminStats").innerHTML = `
    <div class="stat-pill"><div class="n">${users.length}</div><div class="l">Total Members</div></div>
    <div class="stat-pill"><div class="n">${journeysPurchased}</div><div class="l">Journeys Purchased</div></div>
    <div class="stat-pill"><div class="n">${foundingTaken}/${PRICING.founding.seatsTotal}</div><div class="l">Founding Seats</div></div>
    <div class="stat-pill"><div class="n">${tastersTaken}/${PRICING.freeTaster.seatsTotal}</div><div class="l">Free Tasters Claimed</div></div>
    <div class="stat-pill"><div class="n">${count(u => u.plan)}</div><div class="l">Enrolled (21-Day)</div></div>
    <div class="stat-pill"><div class="n">${count(u => u.finished21)}</div><div class="l">Completed Day 21</div></div>
  `;

  $("usersTableBody").innerHTML = users.map(u => {
    const joined = toDate(u.createdAt);
    return `
      <tr>
        <td>${escapeHtml(u.displayName || "—")}</td>
        <td>${escapeHtml(u.email || "—")}</td>
        <td>${u.role === "admin" ? `<span class="badge badge-warn">Admin</span>` : (grantedEmails.has(u.email) ? `<span class="badge badge-warn">Gifted</span>` : `<span class="badge badge-lock">Member</span>`)}</td>
        <td>${liveStreak(u.streak) ? `<i class="bi bi-fire" style="color:#E8590C;"></i> ${liveStreak(u.streak)}` : "—"}</td>
        <td>${u.journeysOwned ? `<span class="badge badge-success">${u.journeysOwned} purchased</span>` : `<span class="badge badge-lock">none</span>`}</td>
        <td>${u.journeysDone || "—"}</td>
        <td>${u.plan ? `<span class="badge badge-success">${escapeHtml(u.plan)}</span>` : `<span class="badge badge-lock">no</span>`}</td>
        <td>${u.plan ? `${u.challengeDays} / 21` : "—"}</td>
        <td>${joined ? joined.toLocaleDateString("en-GB") : "—"}</td>
      </tr>`;
  }).join("") || `<tr><td colspan="9" style="text-align:center;color:var(--ink-faint);">No members yet.</td></tr>`;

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
          const published = !!t.published;
          return `
          <div style="margin-top:14px;">
            ${published ? `<span class="badge badge-success" style="margin-right:8px;">On homepage</span>` : ""}
            <button class="btn btn-sm ${published ? "btn-ghost" : ""} tm-publish-btn" type="button"
              data-id="${t.id}" data-published="${published}">
              ${published ? "Remove from Homepage" : "Publish to Homepage"}
            </button>
          </div>`;
        })() : ""}
      </div>`).join("")
    : `<div class="testimonial-empty" style="grid-column:1/-1;">No testimonials submitted yet.</div>`;

  document.querySelectorAll(".tm-publish-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const publish = btn.dataset.published !== "true";
      btn.disabled = true;
      try {
        // Only their first name is shown — that's what they agreed to.
        await call("admin.testimonial", { id: Number(btn.dataset.id), publish });
        toast(publish ? "Published to the homepage." : "Removed from the homepage.", "success");
        await loadOverview();
      } catch (e) {
        toast(friendlyError(e), "error");
        btn.disabled = false;
      }
    });
  });
}

function renderBookings(bookings) {
  const byId = {};
  bookings.forEach(b => { byId[b.id] = b; });

  $("bookingsTableBody").innerHTML = bookings.length ? bookings.map(b => {
    const submitted = toDate(b.createdAt);
    const emailSent = !!b.confirmationEmailSentAt;
    return `
      <tr data-booking-id="${b.id}">
        <td>
          ${b.type === "taster" ? `<span class="badge badge-warn" style="margin-bottom:4px;">Free Taster</span><br>` : ""}
          ${escapeHtml(b.name)}<br>
          <span style="color:var(--ink-faint);font-size:.78rem;">${escapeHtml(b.email)}</span><br>
          <button class="btn btn-sm bk-email-btn" type="button" style="margin-top:8px;"><i class="bi bi-envelope-fill icon-inline"></i>Send Email${emailSent ? " Again" : ""}</button>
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
          <button class="btn btn-sm bk-save-btn" type="button">Save</button>
          ${!b.paid ? `<button class="btn btn-sm bk-comp-btn" type="button">Grant Free</button>` : ""}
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
        await call("admin.booking", { id: bookingId, status });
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
      btn.disabled = true;
      try {
        await call("admin.booking", { id: bookingId, free: true });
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
        await call("admin.booking", { id: bookingId, emailed: true });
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

// ---------------- Videos ----------------
// Links only — the files stay in Google Drive (see js/videos.js).
const videoId = (journey, day) => `${journey}_${day}`;
let savedVideos = new Map(); // videoId -> { journey, day, url, updatedAt }
let videosLoaded = false;

$("vdJourney").innerHTML = JOURNEYS.map(j => `<option value="${escapeHtml(j.slug)}">${escapeHtml(j.title)}</option>`).join("");

const selectedVideo = () => savedVideos.get(videoId($("vdJourney").value, $("vdDay").value));

function fillVideoDays() {
  const j = JOURNEYS.find(x => x.slug === $("vdJourney").value);
  const current = $("vdDay").value || "1";
  $("vdDay").innerHTML = j.days.map(d => `<option value="${d.day}">Day ${d.day} — ${escapeHtml(d.theme)}${savedVideos.has(videoId(j.slug, d.day)) ? " ✓" : ""}</option>`).join("");
  $("vdDay").value = current;
}
// Show the link already saved for the chosen day, if there is one.
function fillVideoLink() {
  const saved = selectedVideo();
  $("vdUrl").value = saved ? saved.url : "";
  previewVideo();
}
let previewedSrc = null;
function previewVideo() {
  const link = $("vdUrl").value.trim();
  const v = parseVideo(link);
  $("vdSubmit").textContent = selectedVideo() ? "Replace video" : "Save video";
  const src = v ? v.src : link ? "bad" : "";
  if (src === previewedSrc) return; // don't reload the player on every keystroke
  previewedSrc = src;
  $("vdPreview").innerHTML = v
    ? `${videoHtml(link, "Preview")}<p class="form-hint" style="margin-bottom:18px;">Check that it plays here before saving. Members can only watch it if it's shared as "Anyone with the link".</p>`
    : link ? `<p style="color:var(--danger);font-size:.88rem;margin-bottom:18px;">${/drive\.google\.com\/.*folders\//.test(link)
      ? "That's a link to a folder. Open the folder, right-click one video and copy that video's link."
      : "This doesn't look like a video link. Paste a Google Drive, YouTube or Vimeo link."}</p>` : "";
}
$("vdJourney").addEventListener("change", () => { fillVideoDays(); fillVideoLink(); });
$("vdDay").addEventListener("change", fillVideoLink);
$("vdUrl").addEventListener("input", previewVideo);

async function loadVideos() {
  const body = $("videosTableBody");
  let list;
  try {
    ({ videos: list } = await call("admin.videos"));
  } catch (e) {
    body.innerHTML = `<tr><td colspan="5" style="color:var(--danger);">Couldn't load. Please reload the page.</td></tr>`;
    fillVideoDays();
    return;
  }
  savedVideos = new Map(list.map(v => [v.id, v]));
  fillVideoDays();
  if (!videosLoaded) { fillVideoLink(); videosLoaded = true; } else previewVideo();

  const order = (v) => JOURNEYS.findIndex(j => j.slug === v.journey) * 100 + v.day;
  body.innerHTML = list.length ? list.sort((a, b) => order(a) - order(b)).map(v => {
    const j = JOURNEYS.find(x => x.slug === v.journey);
    const d = j && j.days.find(x => x.day === v.day);
    const updated = toDate(v.updatedAt);
    const name = `${j ? j.title : v.journey}, Day ${v.day}`;
    return `
      <tr>
        <td>${escapeHtml(j ? j.title : v.journey)}</td>
        <td>Day ${escapeHtml(v.day)}${d ? ` — ${escapeHtml(d.theme)}` : ""}</td>
        <td><a href="#" class="vd-open" data-id="${escapeHtml(v.id)}" target="_blank" rel="noopener">Open video</a></td>
        <td>${updated ? updated.toLocaleDateString("en-GB") : "—"}</td>
        <td style="white-space:nowrap;">
          <button class="btn btn-sm vd-edit" type="button" data-id="${escapeHtml(v.id)}" aria-label="Change video for ${escapeHtml(name)}">Change</button>
          <button class="btn btn-sm btn-ghost vd-remove" type="button" data-id="${escapeHtml(v.id)}" aria-label="Remove video for ${escapeHtml(name)}">Remove</button>
        </td>
      </tr>`;
  }).join("") : `<tr><td colspan="5" style="text-align:center;color:var(--ink-faint);">No videos added yet.</td></tr>`;

  body.querySelectorAll(".vd-open").forEach(a => { a.href = savedVideos.get(a.dataset.id).url; });
  body.querySelectorAll(".vd-edit").forEach(btn => btn.addEventListener("click", () => {
    const v = savedVideos.get(btn.dataset.id);
    $("vdJourney").value = v.journey;
    fillVideoDays();
    $("vdDay").value = v.day;
    fillVideoLink();
    $("vdUrl").focus();
    $("vdUrl").select();
  }));
  body.querySelectorAll(".vd-remove").forEach(btn => btn.addEventListener("click", async () => {
    if (!confirm("Remove this video from the lesson? The file stays in your Google Drive.")) return;
    btn.disabled = true;
    try {
      const { journey, day } = savedVideos.get(btn.dataset.id);
      await call("admin.video.remove", { journey, day });
      toast("Video removed from the lesson.", "success");
      await loadVideos();
      fillVideoLink();
    } catch (e) {
      toast("Couldn't remove it — please try again.", "error");
      btn.disabled = false;
    }
  }));
}

$("videoForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const link = $("vdUrl").value.trim();
  if (!parseVideo(link)) { $("vdUrl").focus(); return; } // the reason is already shown under the box
  const btn = $("vdSubmit");
  btn.disabled = true;
  try {
    await call("admin.video.save", { journey: $("vdJourney").value, day: Number($("vdDay").value), url: link });
    toast("Saved — it now plays in that day's lesson.", "success");
    await loadVideos();
  } catch (err) {
    toast(friendlyError(err), "error");
  }
  btn.disabled = false;
});

// ---------------- Free access grants ----------------
// By email, so it works before they sign up.
const GRANT_LABELS = { journeys: "7-day", challenge: "21-day", expert: "1:1", skipOrder: "skip order" };

function renderGrants(grants) {
  const body = $("grantsTableBody");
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
      await call("admin.revoke", { email: btn.dataset.email });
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
    note: $("grNote").value.trim()
  };
  if (!grant.journeys && !grant.challenge && !grant.expert && !grant.skipOrder) {
    toast("Tick at least one thing to give for free.", "error");
    return;
  }
  const btn = $("grSubmit");
  btn.disabled = true;
  try {
    const createLogin = $("grCreate").checked;
    const r = await call("admin.grant", { email, ...grant, createLogin, name: $("grName").value.trim() });
    $("grLink").innerHTML = "";
    if (!createLogin) toast(`Done — ${email} has free access once they sign in.`, "success");
    else if (!r.created) toast(`${email} already has an account — their free access applies straight away.`, "success");
    else if (r.emailed) toast(`Login created — ${email} will get an email to set their password.`, "success");
    else {
      toast("Login created. Send them the link below.", "success");
      $("grLink").innerHTML = `<div class="callout" style="margin-top:16px;"><p>Email isn't set up yet, so send this link to <strong>${escapeHtml(email)}</strong> yourself. It lets them choose a password, works once and lasts 7 days.</p><input type="text" readonly aria-label="Password link"></div>`;
      const box = $("grLink").querySelector("input");
      box.defaultValue = r.link; // survives the form being cleared below
      box.addEventListener("focus", () => box.select());
    }
    $("grantForm").reset();
    $("grNameWrap").style.display = "none";
    $("grJourneys").checked = true;
    $("grChallenge").checked = true;
    await loadAdmin();
  } catch (err) {
    toast(friendlyError(err), "error");
  }
  btn.disabled = false;
});

$("grCreate").addEventListener("change", () => {
  $("grNameWrap").style.display = $("grCreate").checked ? "block" : "none";
});
