// ===================== Journey runner: overview -> assessment -> 7-day session -> completion =====================
import { db, doc, getDoc, updateDoc, serverTimestamp, isAdminEmail, PRICING } from "./firebase-config.js";
import { watchAuth, ensureUserDoc } from "./auth.js";
import { toast } from "./main.js";
import { getJourney, getArea, AREA_ASSESSMENTS, RECOMMENDATIONS, NOTICE_OPTIONS } from "./journeys-data.js";
import { openCheckout } from "./payment.js";

const $ = (id) => document.getElementById(id);
const DAY_MS = 24 * 60 * 60 * 1000;

let currentUser = null, userData = null, isAdmin = false;
let journey = null, area = null;
let activeDay = null;

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}
function toDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === "function") return ts.toDate();
  return new Date(ts);
}
// Days unlock at local midnight (calendar days), not 24h after the start time.
function startOfDay(date) {
  const d = new Date(date.getTime());
  d.setHours(0, 0, 0, 0);
  return d;
}
function dayNumberSince(startDate) {
  if (!startDate) return 0;
  // Math.round absorbs the ±1h of a DST change between the two midnights.
  return Math.round((startOfDay(new Date()) - startOfDay(startDate)) / DAY_MS) + 1;
}
function formatUnlockDate(startDate, dayIndex) {
  if (!startDate) return "";
  const d = startOfDay(startDate);
  d.setDate(d.getDate() + dayIndex - 1);
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

const slug = location.hash.replace("#", "");
// Links between journeys (e.g. "Recommended Next") only change the hash, which
// doesn't reload the page — reload so the new journey renders.
window.addEventListener("hashchange", () => location.reload());

watchAuth(async (user) => {
  journey = getJourney(slug);
  if (!journey) {
    $("journeyContainer").innerHTML = `<div class="empty-state"><h2>Journey not found</h2><a href="journeys.html" class="btn btn-outline">Back to Journeys</a></div>`;
    $("pageLoader").style.display = "none";
    return;
  }
  area = getArea(journey.area);

  if (!user) {
    $("journeyContainer").innerHTML = `
      <div class="gate-card">
        <i class="bi ${area.icon}" style="font-size:2rem;color:${area.color};"></i>
        <h2>${escapeHtml(journey.title)}</h2>
        <p>Log in (it's free) to begin this journey.</p>
        <a href="login.html#signup" class="btn btn-primary">Start Free</a>
      </div>`;
    $("pageLoader").style.display = "none";
    return;
  }

  currentUser = user;
  isAdmin = isAdminEmail(user.email);
  await ensureUserDoc(user);
  await reloadUser();
  render();
  $("pageLoader").style.display = "none";
});

async function reloadUser() {
  const snap = await getDoc(doc(db, "users", currentUser.uid));
  userData = snap.data() || {};
}
async function saveJourneyField(fields) {
  const prefixed = {};
  Object.keys(fields).forEach(k => { prefixed[`journeys.${journey.slug}.${k}`] = fields[k]; });
  await updateDoc(doc(db, "users", currentUser.uid), prefixed);
  await reloadUser();
}

function getState() {
  return (userData.journeys && userData.journeys[journey.slug]) || null;
}

function render() {
  const state = getState();
  if (!state || !state.started) {
    // Already paid (e.g. refreshed mid-assessment before Day 1 unlocked) — don't ask to pay twice.
    if (state && state.paid && !isAdmin) renderAssessment("pre");
    else renderOverview();
  }
  else if (!state.completed) renderInProgress(state);
  else renderCompletion(state);
}

// ---------------- Overview ----------------
function renderOverview() {
  const price = PRICING.journey.amount;
  $("journeyContainer").innerHTML = `
    <div class="center" style="margin-bottom:10px;">
      <span class="eyebrow" style="justify-content:center;"><i class="bi ${area.icon} icon-inline"></i>${escapeHtml(area.title)}</span>
      <h1>${escapeHtml(journey.title)}</h1>
      <p class="lede center">${escapeHtml(journey.outcome)}</p>
    </div>
    <div class="card" style="margin-top:26px;">
      <div style="display:flex;gap:24px;flex-wrap:wrap;margin-bottom:18px;">
        <div><div class="d-num" style="font-family:'Montserrat',sans-serif;font-weight:800;font-size:1.4rem;">7</div><div class="form-hint">Days</div></div>
        <div><div class="d-num" style="font-family:'Montserrat',sans-serif;font-weight:800;font-size:1.4rem;">10–15</div><div class="form-hint">Minutes a day</div></div>
        <div><div class="d-num" style="font-family:'Montserrat',sans-serif;font-weight:800;font-size:1.4rem;">${isAdmin ? "Free" : "£" + price}</div><div class="form-hint">${isAdmin ? "Admin access" : "One payment"}</div></div>
      </div>
      <p>Each day: one idea, a couple of honest questions, one simple practice, and one small action — never more than that.</p>
      <button class="btn btn-primary btn-block" id="beginBtn" type="button">
        <span class="btn-label">${isAdmin ? "Begin This Journey" : `Begin This Journey — £${price}`}</span>
      </button>
      ${isAdmin ? "" : `<p class="form-hint" style="text-align:center;margin-top:10px;">One-time payment. No subscription.</p>`}
    </div>`;
  $("beginBtn").addEventListener("click", () => {
    if (isAdmin) { renderAssessment("pre"); return; }
    const btn = $("beginBtn");
    openCheckout({
      amount: price,
      label: journey.title,
      description: `ASTITVA — ${journey.title} (7-Day Journey)`,
      email: currentUser.email,
      name: currentUser.displayName,
      onSuccess: async (paymentId, meta) => {
        await saveJourneyField({ paid: true, paymentId, paymentTestMode: !!meta.test, purchasedAt: new Date().toISOString() });
        toast(meta.test ? "Test payment recorded — let's begin." : "Payment received — let's begin.", "success");
        renderAssessment("pre");
      }
    });
  });
}

// ---------------- Assessment (pre and post share the same question set) ----------------
function renderAssessment(kind) {
  const assessment = AREA_ASSESSMENTS[journey.area];
  const heading = kind === "pre" ? "Your Starting Point" : "Your Reflection Now";
  const intro = kind === "pre"
    ? "A short check-in — not a test. There are no right or wrong answers. This simply helps us understand where to begin."
    : "The same short check-in, one week later. Answer honestly — this isn't about improvement, just an honest reflection.";

  $("journeyContainer").innerHTML = `
    <div class="center" style="margin-bottom:20px;">
      <span class="eyebrow" style="justify-content:center;">${escapeHtml(journey.title)}</span>
      <h1>${heading}</h1>
      <p class="lede center">${intro}</p>
    </div>
    <form id="assessForm" class="card">
      ${assessment.questions.map((q, i) => `
        <div class="modal-section" style="margin-bottom:26px;">
          <h4 style="text-transform:none;letter-spacing:0;font-size:.95rem;color:var(--ink);">${i + 1}. ${escapeHtml(q.text)}</h4>
          <div class="radio-scale" style="margin-top:10px;">
            ${[1, 2, 3, 4, 5].map(v => `
              <div class="radio-opt">
                <input type="radio" name="q${i}" id="q${i}v${v}" value="${v}" ${v === 3 ? "" : ""}>
                <label for="q${i}v${v}">${v}</label>
              </div>`).join("")}
          </div>
          <div style="display:flex;justify-content:space-between;font-size:.74rem;color:var(--ink-faint);margin-top:4px;">
            <span>${escapeHtml(q.labels[0])}</span><span>${escapeHtml(q.labels[1])}</span>
          </div>
        </div>`).join("")}
      <button type="submit" class="btn btn-primary btn-block" id="assessSubmit">
        <span class="btn-label">${kind === "pre" ? "See My Starting Point" : "Complete This Journey"}</span>
      </button>
    </form>`;

  $("assessForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const answers = [];
    for (let i = 0; i < assessment.questions.length; i++) {
      const checked = document.querySelector(`input[name="q${i}"]:checked`);
      if (!checked) { toast("Please answer every question — you can always choose the option that feels closest.", "error"); return; }
      answers.push(parseInt(checked.value, 10));
    }
    const avg = answers.reduce((a, b) => a + b, 0) / answers.length;
    const btn = $("assessSubmit");
    btn.disabled = true;
    btn.querySelector(".btn-label").textContent = "Saving…";

    if (kind === "pre") {
      await saveJourneyField({
        started: true,
        startedAt: serverTimestamp(),
        preAssessment: { answers, avg, output: assessment.output, completedAt: new Date().toISOString() },
        days: {},
        completed: false
      });
      toast("Let's begin. One day at a time.", "success");
      render();
    } else {
      await saveJourneyField({
        postAssessment: { answers, avg, completedAt: new Date().toISOString() },
        completed: true,
        completedAt: serverTimestamp()
      });
      toast("Something has shifted. Take a moment to notice it.", "success");
      render();
    }
  });
}

// ---------------- In progress: dots + active day session ----------------
function renderInProgress(state) {
  const startedAt = toDate(state.startedAt);
  const currentDay = isAdmin ? 7 : Math.min(7, Math.max(1, dayNumberSince(startedAt)));
  const dayProgress = state.days || {};
  const completedCount = Object.values(dayProgress).filter(d => d.completed).length;

  if (activeDay === null) {
    const firstIncomplete = [...Array(currentDay).keys()].map(i => i + 1).find(d => !(dayProgress[d] && dayProgress[d].completed));
    activeDay = firstIncomplete || currentDay;
  }

  const dotsHtml = journey.days.map(d => {
    const unlocked = isAdmin || currentDay >= d.day;
    const done = !!(dayProgress[d.day] && dayProgress[d.day].completed);
    const isActive = d.day === activeDay;
    let cls = "day-card";
    if (!unlocked) cls += " locked";
    if (done) cls += " completed";
    if (isActive) cls += " today";
    const unlockLabel = formatUnlockDate(startedAt, d.day);
    return `
      <div class="${cls}" data-day="${d.day}" data-unlocked="${unlocked}" style="min-height:auto;padding:12px;">
        <div class="d-num" style="font-size:1rem;">Day ${d.day}</div>
        <div class="d-title" style="font-size:.7rem;">${unlocked ? (done ? "Done" : "Open") : unlockLabel}</div>
        <div class="d-status" style="font-size:.9rem;top:8px;right:8px;">${done ? '<i class="bi bi-check-circle-fill" style="color:var(--success);"></i>' : (unlocked ? "" : '<i class="bi bi-lock-fill" style="color:var(--lock);"></i>')}</div>
      </div>`;
  }).join("");

  $("journeyContainer").innerHTML = `
    <div style="margin-bottom:18px;">
      <span class="eyebrow"><i class="bi ${area.icon} icon-inline"></i>${escapeHtml(area.title)} · Day ${activeDay} of 7</span>
      <h1 style="font-size:1.8rem;">${escapeHtml(journey.title)}</h1>
      <p class="form-hint">${completedCount} of 7 days complete</p>
    </div>
    <div class="day-grid" id="dotsRow" style="grid-template-columns:repeat(7,1fr);gap:8px;margin-bottom:30px;">${dotsHtml}</div>
    <div id="daySessionWrap"></div>`;

  $("dotsRow").querySelectorAll(".day-card").forEach(card => {
    card.addEventListener("click", () => {
      if (card.dataset.unlocked !== "true") { toast("This day hasn't unlocked yet — one real day at a time.", ""); return; }
      activeDay = parseInt(card.dataset.day, 10);
      renderInProgress(state);
    });
  });

  renderDaySession(activeDay, dayProgress, currentDay);
}

function renderDaySession(dayNum, dayProgress, currentDay) {
  const dayObj = journey.days.find(d => d.day === dayNum);
  const existing = dayProgress[dayNum];
  const wrap = $("daySessionWrap");

  if (existing && existing.completed) {
    wrap.innerHTML = `
      <div class="card">
        <span class="badge badge-success" style="margin-bottom:12px;">Completed</span>
        <h2 style="font-size:1.3rem;">${escapeHtml(dayObj.theme)}</h2>
        ${existing.reflect && existing.reflect.some(r => r) ? `
          <div class="modal-section"><h4>Your reflection</h4>${existing.reflect.filter(r => r).map(r => `<p>"${escapeHtml(r)}"</p>`).join("")}</div>` : ""}
        ${dayNum === currentDay && dayNum < 7 ? `<p class="form-hint" style="margin-top:10px;">Day ${dayNum + 1} unlocks tomorrow. Welcome back when it does.</p>` : ""}
      </div>`;
    return;
  }

  wrap.innerHTML = `
    <div class="card">
      <span class="eyebrow">Day ${dayNum} · ${escapeHtml(dayObj.theme)}</span>
      <div class="modal-section"><h4>Understand</h4><p style="font-size:1.02rem;color:var(--ink);">${escapeHtml(dayObj.idea)}</p></div>
      <div class="modal-section">
        <h4>Reflect</h4>
        ${dayObj.reflect.map((q, i) => `
          <p style="font-weight:600;margin-bottom:6px;">${escapeHtml(q)}</p>
          <div class="form-group"><textarea id="reflect${i}" placeholder="Answer, or leave blank to just sit with it"></textarea></div>`).join("")}
      </div>
      <div class="modal-section"><h4>Practise</h4><p>${escapeHtml(dayObj.practice)}</p></div>
      <div class="modal-section">
        <h4>Act</h4>
        <p>${escapeHtml(dayObj.action)}</p>
        <div class="form-group"><label for="commitment">Today I will… (optional)</label><input type="text" id="commitment" placeholder="Write your own version of the action"></div>
      </div>
      <div class="modal-section">
        <h4>Notice</h4>
        <div class="radio-scale">
          ${NOTICE_OPTIONS.map((opt, i) => `
            <div class="radio-opt">
              <input type="radio" name="notice" id="notice${i}" value="${escapeHtml(opt)}">
              <label for="notice${i}">${escapeHtml(opt)}</label>
            </div>`).join("")}
        </div>
        <div class="form-group" style="margin-top:12px;"><textarea id="noticeText" placeholder="Anything else you noticed? (optional)"></textarea></div>
      </div>
      <button class="btn btn-primary btn-block" id="completeDayBtn" type="button">
        <span class="btn-label">Complete Day ${dayNum}</span>
      </button>
    </div>`;

  $("completeDayBtn").addEventListener("click", () => handleDayComplete(dayNum));
}

async function handleDayComplete(dayNum) {
  const noticeChecked = document.querySelector('input[name="notice"]:checked');
  if (!noticeChecked) { toast("Please choose a Notice option to complete the day.", "error"); return; }

  const reflect = (journey.days.find(d => d.day === dayNum).reflect || []).map((_, i) => {
    const el = $(`reflect${i}`);
    return el ? el.value.trim() : "";
  });
  const commitment = $("commitment") ? $("commitment").value.trim() : "";
  const noticeText = $("noticeText") ? $("noticeText").value.trim() : "";

  const btn = $("completeDayBtn");
  btn.disabled = true;
  btn.querySelector(".btn-label").textContent = "Saving…";

  const state = getState();
  const days = { ...(state.days || {}) };
  days[dayNum] = { completed: true, completedAt: new Date().toISOString(), reflect, commitment, notice: noticeChecked.value, noticeText };
  await saveJourneyField({ days });

  if (dayNum === 7) {
    toast("You followed through. One more step.", "success");
    renderAssessment("post");
  } else {
    toast("You've taken another step.", "success");
    activeDay = null;
    render();
  }
}

// ---------------- Completion ----------------
function renderCompletion(state) {
  const rec = RECOMMENDATIONS[journey.slug];
  const days = state.days || {};
  const completedCount = Object.values(days).filter(d => d.completed).length;
  const day1 = days[1], day7 = days[7];
  const reflectionSnippets = [];
  Object.keys(days).forEach(k => {
    (days[k].reflect || []).forEach(r => { if (r) reflectionSnippets.push(r); });
  });

  let shiftLine = "You showed up for this — and that consistency is rarer than it feels from the inside.";
  if (state.preAssessment && state.postAssessment) {
    const diff = state.postAssessment.avg - state.preAssessment.avg;
    if (diff > 0.3) shiftLine = "Compared to where you started, something has genuinely moved — even if it's still a work in progress.";
    else if (diff < -0.3) shiftLine = "Some weeks stir things up before they settle. That's not a step backward — it's part of the process.";
    else shiftLine = "Your reflection sits in a similar place to where you started — and you understand it more clearly now than you did on Day 1.";
  }

  let recHtml = "";
  if (rec) {
    const href = rec.slug ? `journey.html#${rec.slug}` : "dashboard.html";
    recHtml = `
      <div class="card" style="text-align:center;padding:32px;margin-top:10px;">
        <span class="eyebrow" style="justify-content:center;">Recommended Next</span>
        <p style="font-size:1.02rem;color:var(--ink);margin-bottom:16px;">${escapeHtml(rec.text)}</p>
        <a href="${href}" class="btn btn-primary">${rec.slug ? "Start That Journey" : "Explore the 21-Day Alignment Journey"}</a>
      </div>`;
  }

  $("journeyContainer").innerHTML = `
    <div class="center" style="margin-bottom:24px;">
      <span class="eyebrow" style="justify-content:center;">${escapeHtml(journey.title)} · Complete</span>
      <h1>Something has shifted.</h1>
      <p class="lede center">Take a moment to notice it.</p>
    </div>

    <div class="card" style="margin-bottom:20px;">
      <h4 style="text-transform:uppercase;letter-spacing:.08em;font-size:.78rem;color:var(--terracotta-dark);">Where You Started</h4>
      <p>${escapeHtml(state.preAssessment ? state.preAssessment.output : "")}</p>
      ${day1 && day1.reflect && day1.reflect[0] ? `<p style="font-style:italic;color:var(--ink-soft);">"${escapeHtml(day1.reflect[0])}"</p>` : ""}
    </div>

    ${reflectionSnippets.length ? `
    <div class="card" style="margin-bottom:20px;">
      <h4 style="text-transform:uppercase;letter-spacing:.08em;font-size:.78rem;color:var(--terracotta-dark);">What You Noticed</h4>
      ${reflectionSnippets.slice(0, 4).map(r => `<p style="font-style:italic;color:var(--ink-soft);">"${escapeHtml(r)}"</p>`).join("")}
    </div>` : ""}

    <div class="card" style="margin-bottom:20px;">
      <h4 style="text-transform:uppercase;letter-spacing:.08em;font-size:.78rem;color:var(--terracotta-dark);">What You Did</h4>
      <div style="display:flex;gap:24px;flex-wrap:wrap;margin-top:10px;">
        <div><div style="font-family:'Montserrat',sans-serif;font-weight:800;font-size:1.4rem;">${completedCount}/7</div><div class="form-hint">Days completed</div></div>
        <div><div style="font-family:'Montserrat',sans-serif;font-weight:800;font-size:1.4rem;">${completedCount}</div><div class="form-hint">Practices completed</div></div>
        <div><div style="font-family:'Montserrat',sans-serif;font-weight:800;font-size:1.4rem;">${completedCount}</div><div class="form-hint">Actions taken</div></div>
        <div><div style="font-family:'Montserrat',sans-serif;font-weight:800;font-size:1.4rem;">${reflectionSnippets.length}</div><div class="form-hint">Reflections saved</div></div>
      </div>
    </div>

    <div class="card" style="margin-bottom:20px;">
      <h4 style="text-transform:uppercase;letter-spacing:.08em;font-size:.78rem;color:var(--terracotta-dark);">What Has Shifted</h4>
      <p>${escapeHtml(shiftLine)}</p>
      ${day7 && day7.noticeText ? `<p style="font-style:italic;color:var(--ink-soft);">"${escapeHtml(day7.noticeText)}"</p>` : ""}
    </div>

    ${recHtml}

    <div class="center" style="margin-top:30px;">
      <a href="journeys.html" class="btn btn-outline">Explore Other Journeys</a>
      <a href="dashboard.html" class="btn btn-ghost">Back to My Program</a>
    </div>
  `;
}
