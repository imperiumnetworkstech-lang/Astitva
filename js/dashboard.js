// ===================== My Learning — the course portal =====================
// Two courses: 1) a 7-Day Journey (pick one of 17), 2) the 21-Day Alignment Journey,
// which opens once any 7-day journey is complete. One module a day; streak on top.
import { db, doc, getDoc, updateDoc, PRICING } from "./firebase-config.js";
import { watchAuth, ensureUserDoc, ensureConsent } from "./auth.js";
import { CHALLENGE } from "./program-data.js";
import { JOURNEYS, LIFE_AREAS, getArea } from "./journeys-data.js";
import {
  courseState, liveStreak, activeDays, dayKey, msUntilMidnight, toDate, loadGrant, accessFor,
  challengeOpen, challengeEnrolled, completedJourneySlugs, JOURNEY_MODULES, CHALLENGE_MODULES
} from "./course-logic.js";
import { affirmationsCardHtml, openAffirmations } from "./affirmations.js";

const $ = (id) => document.getElementById(id);
let currentUser = null, userData = null, access = null;
let areaFilter = "all";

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
  currentUser = user;
  // Profile and free-access grant in parallel — each round trip is ~0.4s.
  const [snap, grant] = await Promise.all([ensureUserDoc(user), loadGrant(user)]);
  await ensureConsent(user, snap.data());
  access = accessFor(user, grant);
  userData = snap.data() || {};
  renderAll();
  $("pageLoader").style.display = "none";
  if (location.hash === "#journeys") $("journeys").scrollIntoView({ behavior: "smooth" });
});

// ---------------- Derived state ----------------
function derived() {
  const js = userData.journeys || {};
  const inProgress = JOURNEYS.filter(j => js[j.slug] && js[j.slug].started && !js[j.slug].completed)
    .sort((a, b) => (toDate(js[b.slug].startedAt) || 0) - (toDate(js[a.slug].startedAt) || 0));
  const paidNotStarted = JOURNEYS.filter(j => js[j.slug] && js[j.slug].paid && !js[j.slug].started);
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
  renderToday(d);
  renderAffirmations();
  renderTiles(d);
  renderPicker(d);
  renderSupport();
}

// ---------------- Greeting + streak ----------------
function renderHead() {
  const name = (userData.displayName || currentUser.displayName || "").split(" ")[0] || "there";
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
  const photo = userData.photoURL || currentUser.photoURL;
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
      <a href="${href}" class="btn btn-white btn-block btn-lg">${escapeHtml(cta)} <i class="bi bi-arrow-right"></i></a>
    </div>`;
}

// ---------------- I AM – The Power Within ----------------
function renderAffirmations() {
  const a = userData.affirmations || {};
  const saidToday = a.lastDay === dayKey();
  $("affirmArea").innerHTML = affirmationsCardHtml(saidToday, a.days || 0);
  $("affirmOpen").addEventListener("click", () => openAffirmations({
    saidToday,
    onSaid: async () => {
      const next = { lastDay: dayKey(), days: (a.days || 0) + 1 };
      await updateDoc(doc(db, "users", currentUser.uid), { affirmations: next });
      userData.affirmations = next;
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
      meta: `17 journeys · 7 modules each · ${access.freeJourneys ? "free for you" : `£${PRICING.journey.amount}`}`, side: ring(0, "0/7"),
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

// ---------------- Journey picker ----------------
function renderPicker(d) {
  const list = JOURNEYS.filter(j => areaFilter === "all" || j.area === areaFilter);
  $("journeys").innerHTML = `
    <div class="picker-head">
      <h2 class="section-label" style="margin:0;">7-day journeys</h2>
      <span class="form-hint" style="margin:0;">${access.freeJourneys ? "Free for you" : `£${PRICING.journey.amount} each`}</span>
    </div>
    <div class="chip-row" role="tablist">
      <button class="chip ${areaFilter === "all" ? "on" : ""}" data-area="all" type="button">All</button>
      ${LIFE_AREAS.map(a => `<button class="chip ${areaFilter === a.slug ? "on" : ""}" data-area="${a.slug}" type="button"><i class="bi ${a.icon}" style="color:${a.color};"></i>${escapeHtml(a.title)}</button>`).join("")}
    </div>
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
  $("journeys").querySelectorAll("[data-area]").forEach(b => b.addEventListener("click", () => {
    areaFilter = b.dataset.area;
    renderPicker(derived());
  }));
}

function renderSupport() {
  $("supportArea").innerHTML = `
    <a href="expert.html" class="support-card">
      <span class="jr-ico"><i class="bi bi-camera-video-fill"></i></span>
      <span class="jr-text"><strong>Talk to Murti</strong><span>A private 1:1 video session — ${access.freeExpert ? "free for you" : "free 30-min taster for the first 10"}.</span></span>
      <i class="bi bi-chevron-right jr-go"></i>
    </a>`;
}
