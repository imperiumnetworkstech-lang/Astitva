// ===================== My Learning — the course portal =====================
// Two courses: 1) a 7-Day Journey (one per life area), 2) the 21-Day Alignment Journey,
// which opens once any 7-day journey is complete. One module a day; streak on top.
import { PRICING } from "./config.js";
import { watchAuth, ensureConsent, sendConfirmation, friendlyError } from "./auth.js";
import { toast } from "./main.js";
import { CHALLENGE } from "./program-data.js";
import { JOURNEYS, journeysFor, getArea } from "./journeys-data.js";
import {
  courseState, liveStreak, activeDays, dayKey, msUntilMidnight, toDate,
  challengeOpen, challengeEnrolled, completedJourneySlugs, JOURNEY_MODULES, CHALLENGE_MODULES
} from "./course-logic.js";
import { loadShelf, doneCount, priceLabel } from "./courses.js";
import { affirmationsCardHtml, affirmationStatus, recordAffirmations, openAffirmations } from "./affirmations.js";
import { KEYS, load } from "./reset-shared.js";

const $ = (id) => document.getElementById(id);
let userData = null, access = null;

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}
function hoursLeftLabel() {
  const ms = msUntilMidnight();
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
function ring(pct, inner) {
  return `<div class="pring" style="--p:${pct}"><span>${inner}</span></div>`;
}

watchAuth(async (user) => {
  if (!user) { location.href = "login.html"; return; }
  userData = user;
  access = user.access;
  await ensureConsent(user);
  renderAll();
  renderVideoCourses(); // fills in on its own; never holds up the page
  $("pageLoader").style.display = "none";
  if (location.hash === "#journeys") $("journeys").scrollIntoView({ behavior: "smooth" });
});

// ---------------- Derived state ----------------
function derived() {
  const js = userData.journeys || {};
  const mine = journeysFor(userData); // includes a retired journey they already started
  const inProgress = mine.filter(j => js[j.slug] && js[j.slug].started && !js[j.slug].completed)
    .sort((a, b) => (toDate(js[b.slug].startedAt) || 0) - (toDate(js[a.slug].startedAt) || 0));
  const paidNotStarted = mine.filter(j => js[j.slug] && js[j.slug].paid && !js[j.slug].started);
  const completed = completedJourneySlugs(userData);
  const active = inProgress[0] || null;
  const activeCs = active ? courseState(JOURNEY_MODULES, js[active.slug].days || {}, { unlockAll: access.admin }) : null;
  const open21 = challengeOpen(userData, access);
  const enrolled = challengeEnrolled(userData, access);
  const cs21 = enrolled ? courseState(CHALLENGE_MODULES, userData.challengeProgress || {}, { unlockAll: access.admin }) : null;
  return { js, inProgress, paidNotStarted, completed, active, activeCs, open21, enrolled, cs21 };
}

function renderAll() {
  const d = derived();
  renderHead();
  renderConfirmEmail();
  renderToday(d);
  renderAffirmations();
  renderTiles(d);
  renderPicker(d);
  renderSupport();
}

// ---------------- Greeting + streak ----------------
function renderHead() {
  const name = userData.displayName.split(" ")[0] || "there";
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const streak = liveStreak(userData.streak);
  const best = (userData.streak && userData.streak.best) || 0;
  const days = activeDays(userData);
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    week.push({ label: dt.toLocaleDateString("en-GB", { weekday: "narrow" }), on: days.has(dayKey(dt)), today: i === 0 });
  }
  const photo = userData.photoURL;
  $("portalHead").innerHTML = `
    <a href="profile.html" class="avatar avatar-md" aria-label="Your profile">${photo ? `<img class="avatar-img" src="${escapeHtml(photo)}" alt="" referrerpolicy="no-referrer">` : escapeHtml(name.charAt(0).toUpperCase())}</a>
    <div class="portal-greet">
      <span>${greet}</span>
      <h1>${escapeHtml(name)}</h1>
    </div>
    <a href="profile.html#streak" class="streak-badge ${streak ? "on" : ""}" aria-label="${streak}-day streak">
      <i class="bi bi-fire"></i><strong>${streak}</strong><span>day${streak === 1 ? "" : "s"}</span>
    </a>
    <div class="week-strip" aria-label="This week">
      ${week.map(w => `<div class="${w.on ? "on" : ""} ${w.today ? "today" : ""}"><span>${w.label}</span><i class="bi ${w.on ? "bi-check-lg" : "bi-dot"}"></i></div>`).join("")}
    </div>
    <p class="streak-note">${streak ? `Best streak: ${Math.max(best, streak)} day${Math.max(best, streak) === 1 ? "" : "s"}. Keep it going — one module a day.` : "Complete a module today to start your streak."}</p>`;
}

// ---------------- Confirm your email ----------------
// Free access and the admin panel go by email, so they wait for this.
function renderConfirmEmail() {
  if (userData.emailConfirmed) return;
  $("todayArea").insertAdjacentHTML("beforebegin", `
    <div class="callout" id="confirmEmail" style="margin:18px 0;">
      <p><strong>Confirm your email.</strong> We sent a link to ${escapeHtml(userData.email)}. Open it, then reload this page. Not there? Check your spam folder.</p>
      <button type="button" class="btn btn-sm" style="margin-top:10px;">Send it again</button>
    </div>`);
  $("confirmEmail").querySelector("button").addEventListener("click", async (e) => {
    e.target.disabled = true;
    try { await sendConfirmation(); toast("Sent. Check your inbox and spam folder.", "success"); }
    catch (err) { toast(friendlyError(err), "error"); e.target.disabled = false; }
  });
}

// ---------------- The one thing to do next ----------------
function renderToday(d) {
  let html = "";
  if (d.active && d.activeCs.currentState === "open") {
    const day = d.active.days[d.activeCs.current - 1];
    html = todayCard(`${d.active.title} · Day ${d.activeCs.current} of 7`, day.theme, day.idea, `journey.html#${d.active.slug}`, `Start Day ${d.activeCs.current}`);
  } else if (d.enrolled && d.cs21 && d.cs21.currentState === "open") {
    const day = CHALLENGE[d.cs21.current - 1];
    html = todayCard(`21 Days · Day ${d.cs21.current} of 21`, day.title, day.focus, "challenge.html", `Start Day ${d.cs21.current}`);
  } else if (d.paidNotStarted.length) {
    const j = d.paidNotStarted[0];
    html = todayCard(`${j.title} · Getting started`, "Your starting point", "A two-minute check-in, then Day 1 opens.", `journey.html#${j.slug}`, "Begin");
  } else if ((d.active && d.activeCs.currentState === "tomorrow") || (d.cs21 && d.cs21.currentState === "tomorrow")) {
    html = `
      <div class="today-card rest">
        <span class="today-label"><i class="bi bi-check2-circle"></i> You're done for today</span>
        <h2>Next module opens in ${hoursLeftLabel()}</h2>
        <p>One module a day lets each idea settle into real life. See you tomorrow.</p>
      </div>`;
  } else if (d.open21 && !d.enrolled) {
    html = todayCard("Unlocked", "The 21-Day Alignment Journey", "You've completed a 7-day journey — the whole-life experience is open to you.", "challenge.html", "See the 21 days");
  } else if (!d.completed.length) {
    html = todayCard("Start here", "Choose your first 7-day journey", "Pick the part of life asking for your attention. Seven modules, one a day.", "#journeys", "Browse journeys");
  }
  $("todayArea").innerHTML = html;
}

function todayCard(label, title, text, href, cta) {
  return `
    <div class="today-card">
      <span class="today-label">${escapeHtml(label)}</span>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(text)}</p>
      <a href="${href}" class="btn btn-block btn-lg">${escapeHtml(cta)} <i class="bi bi-arrow-right"></i></a>
    </div>`;
}

// ---------------- I AM – The Power Within ----------------
function renderAffirmations() {
  const { saidToday, days } = affirmationStatus(userData);
  $("affirmArea").innerHTML = affirmationsCardHtml(saidToday, days);
  $("affirmOpen").addEventListener("click", () => openAffirmations({
    saidToday,
    onSaid: async () => {
      await recordAffirmations(userData);
      renderAffirmations();
    }
  }));
}

// ---------------- Two course tiles ----------------
function renderTiles(d) {
  // Course 1 — 7-Day Journey
  let t1;
  if (d.active) {
    const pct = Math.round(d.activeCs.done / JOURNEY_MODULES * 100);
    t1 = tile({
      cls: "", icon: "bi-flower1", label: "Course 1 · 7-Day Journey", title: d.active.title,
      meta: `${d.activeCs.done} of 7 modules`, side: ring(pct, `${d.activeCs.done}/7`),
      href: `journey.html#${d.active.slug}`, cta: "Continue"
    });
  } else if (d.completed.length) {
    t1 = tile({
      cls: "done", icon: "bi-flower1", label: "Course 1 · 7-Day Journey", title: `${d.completed.length} journey${d.completed.length === 1 ? "" : "s"} complete`,
      meta: "Start another whenever you like", side: ring(100, '<i class="bi bi-check-lg"></i>'),
      href: "#journeys", cta: "Browse journeys"
    });
  } else {
    t1 = tile({
      cls: "", icon: "bi-flower1", label: "Course 1 · 7-Day Journey", title: "Choose your journey",
      meta: `${JOURNEYS.length} journeys · 7 days each · ${access.freeJourneys ? "free for you" : `£${PRICING.journey.amount}`}`, side: ring(0, "0/7"),
      href: "#journeys", cta: "Choose"
    });
  }

  // Course 2 — 21 days
  let t2;
  if (!d.open21) {
    t2 = tile({
      cls: "locked", icon: "bi-stars", label: "Course 2 · 21-Day Alignment", title: "21-Day Alignment Journey",
      meta: "Unlocks when you complete a 7-day journey", side: `<div class="pring locked"><span><i class="bi bi-lock-fill"></i></span></div>`,
      href: "challenge.html", cta: "Preview"
    });
  } else if (!d.enrolled) {
    t2 = tile({
      cls: "unlocked", icon: "bi-stars", label: "Course 2 · 21-Day Alignment", title: "Unlocked for you",
      meta: access.freeChallenge ? "Gifted — no payment needed" : `Founding price £${PRICING.founding.amount}`, side: `<div class="pring"><span><i class="bi bi-unlock-fill"></i></span></div>`,
      href: "challenge.html", cta: "Join"
    });
  } else {
    const pct = Math.round(d.cs21.done / CHALLENGE_MODULES * 100);
    t2 = tile({
      cls: d.cs21.currentState === "finished" ? "done" : "", icon: "bi-stars", label: "Course 2 · 21-Day Alignment", title: "21-Day Alignment Journey",
      meta: d.cs21.currentState === "finished" ? "All 21 days complete" : `${d.cs21.done} of 21 modules`, side: ring(pct, `${d.cs21.done}/21`),
      href: "challenge.html", cta: d.cs21.currentState === "finished" ? "Review" : "Continue"
    });
  }
  $("courseTiles").innerHTML = t1 + t2;
}

function tile({ cls, icon, label, title, meta, side, href, cta }) {
  return `
    <a href="${href}" class="course-tile ${cls}">
      <div class="ct-main">
        <span class="ct-label"><i class="bi ${icon}"></i>${escapeHtml(label)}</span>
        <strong>${escapeHtml(title)}</strong>
        <span class="ct-meta">${escapeHtml(meta)}</span>
        <span class="ct-cta">${escapeHtml(cta)} <i class="bi bi-arrow-right"></i></span>
      </div>
      ${side}
    </a>`;
}

// ---------------- Courses from admin.html (bought ones first) ----------------
async function renderVideoCourses() {
  let shelf;
  try { shelf = await loadShelf(); } catch (e) { console.warn("Couldn't load courses", e); return; }
  const { courses, owned } = shelf;
  if (!courses.length) return;
  courses.sort((a, b) => owned.has(b.id) - owned.has(a.id));
  $("videoCourses").innerHTML = `
    <h2 class="section-label">Video courses</h2>
    <div class="journey-list">${courses.map(c => `
      <a href="courses.html#${c.id}" class="journey-row">
        <img class="jr-cover" src="${escapeHtml(c.cover)}" alt="">
        <span class="jr-text"><strong>${escapeHtml(c.title)}</strong><span>${escapeHtml(c.summary)}</span></span>
        ${owned.has(c.id) ? `<span class="badge badge-success">${doneCount(c, (userData.courses || {})[c.id])}/${c.lessons.length}</span>` : `<strong>${priceLabel(c)}</strong>`}
      </a>`).join("")}</div>`;
}

// ---------------- Journey picker ----------------
function renderPicker(d) {
  const list = JOURNEYS;
  $("journeys").innerHTML = `
    <div class="picker-head">
      <h2 class="section-label" style="margin:0;">7-day journeys</h2>
      <span class="form-hint" style="margin:0;">${access.freeJourneys ? "Free for you" : `£${PRICING.journey.amount} each`}</span>
    </div>
    <p class="form-hint" style="margin:-4px 0 12px;">One for each part of life. Seven days, the same simple flow each day.</p>
    <div class="journey-list">
      ${list.map(j => {
        const st = d.js[j.slug];
        const area = getArea(j.area);
        let badge = "";
        if (st && st.completed) badge = `<span class="badge badge-success">Completed</span>`;
        else if (st && st.started) badge = `<span class="badge badge-warn">${Object.values(st.days || {}).filter(x => x.completed).length}/7</span>`;
        else if (st && st.paid) badge = `<span class="badge badge-warn">Ready</span>`;
        return `
          <a href="journey.html#${j.slug}" class="journey-row" style="--area:${area.color};">
            <span class="jr-ico"><i class="bi ${area.icon}"></i></span>
            <span class="jr-text"><strong>${escapeHtml(j.title)}</strong><span>${escapeHtml(j.outcome)}</span></span>
            ${badge || '<i class="bi bi-chevron-right jr-go"></i>'}
          </a>`;
      }).join("")}
    </div>`;
}

function renderSupport() {
  const days = Object.keys(load(KEYS.course, { done: {} }).done).length; // kept on this device only
  $("supportArea").innerHTML = `${challengeEnrolled(userData, access) ? `
    <a href="reset.html" class="support-card">
      <span class="jr-ico"><i class="bi bi-phone"></i></span>
      <span class="jr-text"><strong>The Digital Life Reset</strong><span>${days ? `${days} of 21 days complete on this device` : "Your activities for the 21 days"}</span></span>
      <i class="bi bi-chevron-right jr-go"></i>
    </a>` : ""}
    <a href="expert.html" class="support-card">
      <span class="jr-ico"><i class="bi bi-camera-video-fill"></i></span>
      <span class="jr-text"><strong>Talk to Murti</strong><span>A private 1:1 video session — ${access.freeExpert ? "free for you" : "free 30-min taster for the first 10"}.</span></span>
      <i class="bi bi-chevron-right jr-go"></i>
    </a>`;
}
