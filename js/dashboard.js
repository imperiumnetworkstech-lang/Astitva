// ===================== Dashboard: journeys hub + 21-Day Alignment enrollment =====================
import {
  db, doc, getDoc, updateDoc, setDoc, serverTimestamp, Timestamp, increment, arrayUnion,
  isAdminEmail, PRICING
} from "./firebase-config.js";
import { watchAuth, ensureUserDoc } from "./auth.js";
import { toast } from "./main.js";
import { CHALLENGE, CHALLENGE_STAGES, getStageForDay } from "./program-data.js";
import { JOURNEYS, getArea } from "./journeys-data.js";
import { openCheckout } from "./payment.js";

const DAY_MS = 24 * 60 * 60 * 1000;

let currentUser = null;
let userData = null;
let isAdmin = false;

const $ = (id) => document.getElementById(id);

function toDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === "function") return ts.toDate();
  if (ts instanceof Date) return ts;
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
function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}

// ===================== Init =====================
watchAuth(async (user) => {
  if (!user) { location.href = "login.html"; return; }
  currentUser = user;
  isAdmin = isAdminEmail(user.email);
  await ensureUserDoc(user);
  await loadUserData();
  renderAll();
  $("pageLoader").style.display = "none";
  maybeAutoOpenEnroll();
});

async function loadUserData() {
  const snap = await getDoc(doc(db, "users", currentUser.uid));
  userData = snap.data() || {};
}

async function patchUser(fields) {
  await updateDoc(doc(db, "users", currentUser.uid), fields);
  await loadUserData();
}

// ===================== Derived state =====================
function derived() {
  const journeysState = userData.journeys || {};
  const started = JOURNEYS.filter(j => journeysState[j.slug] && journeysState[j.slug].started);
  const completed = started.filter(j => journeysState[j.slug].completed);
  const inProgress = started.filter(j => !journeysState[j.slug].completed)
    .sort((a, b) => {
      const at = toDate(journeysState[a.slug].startedAt);
      const bt = toDate(journeysState[b.slug].startedAt);
      return (bt ? bt.getTime() : 0) - (at ? at.getTime() : 0);
    });
  // Paid but hasn't finished the starting-point assessment yet (so `started` is still false)
  const paidNotStarted = JOURNEYS.filter(j => journeysState[j.slug] && journeysState[j.slug].paid && !journeysState[j.slug].started);

  const effectiveEnrolled = isAdmin || !!userData.enrolled;
  const challengeStart = toDate(userData.challengeStart) || (isAdmin ? new Date() : null);
  const challengeCurrentDay = isAdmin ? 21 : Math.min(21, Math.max(0, dayNumberSince(challengeStart)));
  const challengeProgress = userData.challengeProgress || {};
  const challengeCompletedCount = Object.values(challengeProgress).filter(d => d.completed).length;
  const challengeDone = effectiveEnrolled && (isAdmin ? challengeCompletedCount >= 21 : !!(challengeProgress[21] && challengeProgress[21].completed));

  return {
    journeysState, started, completed, inProgress, paidNotStarted,
    effectiveEnrolled, challengeStart, challengeCurrentDay, challengeProgress, challengeCompletedCount, challengeDone
  };
}

// ===================== Render =====================
function renderAll() {
  const d = derived();
  renderHeader(d);
  renderContinue(d);
  renderJourneysGrid(d);
  renderCompleted(d);
  renderChallengeArea(d);
  renderExpertCta(d);
}

function renderHeader(d) {
  const name = (currentUser.displayName || currentUser.email || "").split(" ")[0] || "there";
  $("greetingName").textContent = `Welcome back, ${name}`;
  let sub = "Choose a journey below — one idea, one action, every day.";
  if (d.inProgress.length) {
    sub = `Continue your journey whenever you're ready.`;
  } else if (d.effectiveEnrolled && !d.challengeDone) {
    sub = `You're on day ${Math.max(1, d.challengeCurrentDay)} of your 21-Day Alignment Journey.`;
  } else if (d.completed.length) {
    sub = "Explore another area, or go deeper with the 21-Day Alignment Journey.";
  }
  $("greetingSub").textContent = sub;

  const stage = d.effectiveEnrolled && d.challengeCurrentDay > 0 ? getStageForDay(Math.min(21, Math.max(1, d.challengeCurrentDay))) : null;
  let pills = `
    <div class="stat-pill"><div class="n">${d.completed.length}</div><div class="l">Journeys Completed</div></div>
    <div class="stat-pill"><div class="n">${d.inProgress.length}</div><div class="l">In Progress</div></div>
  `;
  if (d.effectiveEnrolled) {
    pills += `<div class="stat-pill"><div class="n">${d.challengeCompletedCount}/21</div><div class="l">Alignment Days Done</div></div>`;
    if (stage) pills += `<div class="stat-pill"><div class="n">${escapeHtml(stage.label.split("·")[1].trim())}</div><div class="l">Current Stage</div></div>`;
  }
  if (isAdmin) pills += `<div class="stat-pill"><div class="n">∞</div><div class="l">Admin Access</div></div>`;
  $("statPills").innerHTML = pills;
}

// ===================== Continue your journey =====================
function renderContinue(d) {
  const box = $("continueArea");
  if (!d.inProgress.length) {
    if (d.paidNotStarted.length) {
      const pj = d.paidNotStarted[0];
      const pArea = getArea(pj.area);
      box.innerHTML = `
        <div class="stage-block">
          <div class="stage-title"><h2 style="margin:0;font-size:1.4rem;">Continue Your Journey</h2></div>
          <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;border-left:4px solid ${pArea.color};">
            <div>
              <span class="eyebrow"><i class="bi ${pArea.icon} icon-inline"></i>${escapeHtml(pArea.title)} · Paid</span>
              <h3 style="margin:0 0 4px;">${escapeHtml(pj.title)}</h3>
              <p style="margin:0;font-size:.88rem;">Finish your starting-point check-in to unlock Day 1.</p>
            </div>
            <a href="journey.html#${pj.slug}" class="btn btn-primary">Continue</a>
          </div>
        </div>`;
    } else {
      box.innerHTML = "";
    }
    return;
  }
  const j = d.inProgress[0];
  const state = d.journeysState[j.slug];
  const area = getArea(j.area);
  const startedAt = toDate(state.startedAt);
  const currentDay = isAdmin ? 7 : Math.min(7, Math.max(1, dayNumberSince(startedAt)));
  const doneCount = Object.values(state.days || {}).filter(x => x.completed).length;

  box.innerHTML = `
    <div class="stage-block">
      <div class="stage-title"><h2 style="margin:0;font-size:1.4rem;">Continue Your Journey</h2></div>
      <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;border-left:4px solid ${area.color};">
        <div>
          <span class="eyebrow"><i class="bi ${area.icon} icon-inline"></i>${escapeHtml(area.title)} · Day ${Math.min(currentDay, 7)} of 7</span>
          <h3 style="margin:0 0 4px;">${escapeHtml(j.title)}</h3>
          <p style="margin:0;font-size:.88rem;">${doneCount} of 7 days complete</p>
        </div>
        <a href="journey.html#${j.slug}" class="btn btn-primary">Continue</a>
      </div>
    </div>`;
}

// ===================== Available journeys grid =====================
function renderJourneysGrid(d) {
  const box = $("journeysArea");
  let html = `<div class="stage-block"><div class="stage-title"><h2 style="margin:0;font-size:1.4rem;">Available Journeys</h2></div><div class="grid grid-4">`;
  JOURNEYS.forEach(j => {
    const state = d.journeysState[j.slug];
    const area = getArea(j.area);
    const started = state && state.started;
    const completed = state && state.completed;
    const paid = state && state.paid;
    const doneCount = started ? Object.values(state.days || {}).filter(x => x.completed).length : 0;
    let badge = isAdmin ? `<span class="badge badge-lock">Free (admin)</span>` : `<span class="badge badge-lock">£${PRICING.journey.amount}</span>`;
    if (completed) badge = `<span class="badge badge-success">Completed</span>`;
    else if (started) badge = `<span class="badge badge-warn">${doneCount}/7 days</span>`;
    else if (paid) badge = `<span class="badge badge-warn">Continue starting point</span>`;
    html += `
      <a href="journey.html#${j.slug}" class="card" style="display:block;border-top:3px solid ${area.color};">
        <i class="bi ${area.icon}" style="font-size:1.4rem;color:${area.color};"></i>
        <h3 style="font-size:1rem;margin:8px 0 6px;">${escapeHtml(j.title)}</h3>
        ${badge}
      </a>`;
  });
  html += `</div></div>`;
  box.innerHTML = html;
}

// ===================== Completed journeys =====================
function renderCompleted(d) {
  const box = $("completedArea");
  if (!d.completed.length) { box.innerHTML = ""; return; }
  box.innerHTML = `
    <div class="stage-block">
      <div class="stage-title"><h2 style="margin:0;font-size:1.4rem;">Completed Journeys</h2></div>
      <div class="grid grid-4">
        ${d.completed.map(j => {
          const area = getArea(j.area);
          return `<a href="journey.html#${j.slug}" class="card" style="display:block;">
            <i class="bi ${area.icon}" style="font-size:1.4rem;color:${area.color};"></i>
            <h3 style="font-size:1rem;margin:8px 0 6px;">${escapeHtml(j.title)}</h3>
            <span class="badge badge-success">Completed</span>
          </a>`;
        }).join("")}
      </div>
    </div>`;
}

// ===================== 21-Day Alignment Journey (paid) =====================
function dayCardHtml(dayObj, unlocked, completed, isToday, unlockDateLabel) {
  const statusIcon = completed ? '<i class="bi bi-check-circle-fill" style="color:var(--success);"></i>' : (unlocked ? "" : '<i class="bi bi-lock-fill" style="color:var(--lock);"></i>');
  const cls = ["day-card"];
  if (!unlocked) cls.push("locked");
  if (completed) cls.push("completed");
  if (isToday) cls.push("today");
  return `
    <div class="${cls.join(" ")}" data-day="${dayObj.day}" data-unlocked="${unlocked}">
      <div>
        <div class="d-num">Day ${dayObj.day}</div>
        <div class="d-title">${escapeHtml(dayObj.title)}</div>
      </div>
      <div class="d-title" style="font-size:.72rem;">${unlocked ? (completed ? "Completed" : "Tap to open") : "Unlocks " + unlockDateLabel}</div>
      <div class="d-status">${statusIcon}</div>
    </div>`;
}

function renderChallengeArea(d) {
  const wrap = $("challengeArea");
  if (!d.effectiveEnrolled) {
    const seatsNote = PRICING.founding.seatsTotal;
    wrap.innerHTML = `
      <div class="divider" style="margin:50px 0;"></div>
      <div class="gate-card">
        <h2 style="font-size:1.5rem;"><i class="bi bi-lock-fill icon-inline"></i>The 21-Day Alignment Journey</h2>
        <p>The flagship ASTITVA experience — all four life areas brought together. Four stages — Calm, Truth, Choice, Practice — one real day at a time.</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:18px;">
          <button class="btn btn-primary" id="gateEnrollBtn" type="button">Unlock the 21-Day Alignment Journey</button>
        </div>
        <p class="form-hint" style="margin-top:14px;">Founding Cohort price £47 (first ${seatsNote}) · Standard price £147 after</p>
      </div>`;
    $("gateEnrollBtn").addEventListener("click", () => openEnrollModal());
    return;
  }

  let html = `<div class="divider" style="margin:50px 0;"></div><h2 style="font-size:1.7rem;margin-bottom:6px;">Your 21-Day Alignment Journey</h2><p style="margin-bottom:30px;">One real day unlocks at a time — come back daily.</p>`;
  CHALLENGE_STAGES.forEach(stage => {
    const daysInStage = CHALLENGE.filter(dObj => dObj.day >= stage.range[0] && dObj.day <= stage.range[1]);
    const stageCompleted = daysInStage.filter(dObj => d.challengeProgress[dObj.day] && d.challengeProgress[dObj.day].completed).length;
    html += `
      <div class="stage-block">
        <div class="stage-title">
          <h3 style="margin:0;">${escapeHtml(stage.label)}</h3>
          <span class="tag">${stageCompleted} / ${daysInStage.length} complete</span>
        </div>
        <p style="max-width:640px;">${escapeHtml(stage.description)}</p>
        <div class="day-grid">
          ${daysInStage.map(dayObj => {
            const unlocked = isAdmin || d.challengeCurrentDay >= dayObj.day;
            const prog = d.challengeProgress[dayObj.day];
            const completed = !!(prog && prog.completed);
            const isToday = unlocked && !completed && (isAdmin ? false : d.challengeCurrentDay === dayObj.day);
            const unlockLabel = formatUnlockDate(d.challengeStart, dayObj.day);
            return dayCardHtml(dayObj, unlocked, completed, isToday, unlockLabel);
          }).join("")}
        </div>
      </div>`;
  });
  wrap.innerHTML = html;
  attachDayCardHandlers(wrap);
}

function renderExpertCta(d) {
  const box = $("expertCta");
  let html;
  if (d.challengeDone) {
    html = `
      <div class="card" style="text-align:center;padding:44px;margin-top:20px;">
        <h2 style="font-size:1.4rem;">You completed all 21 days.</h2>
        <p>Something has shifted. If there's still something you want to talk through, book a live 1:1 video session with Murti — right here on the site.</p>
        <a href="expert.html" class="btn btn-gold">Talk to an Expert</a>
      </div>`;
  } else {
    html = `
      <div class="card" style="text-align:center;padding:34px;margin-top:20px;">
        <p style="margin:0;">Sometimes you don't need more information. You just need someone to talk to. <a href="expert.html" style="color:var(--terracotta);font-weight:700;">Connect with Murti</a> at any point in your journey.</p>
      </div>`;
  }
  box.innerHTML = html;
}

// ===================== 21-Day day card click -> modal =====================
function attachDayCardHandlers(scope) {
  scope.querySelectorAll(".day-card").forEach(card => {
    card.addEventListener("click", () => {
      const unlocked = card.dataset.unlocked === "true";
      const day = parseInt(card.dataset.day, 10);
      if (!unlocked) {
        toast("This day hasn't unlocked yet — one real day at a time.", "");
        return;
      }
      openDayModal(day);
    });
  });
}

function getDayObj(day) {
  return CHALLENGE.find(x => x.day === day);
}
function getProgressEntry(day) {
  return (userData.challengeProgress || {})[day];
}

function openDayModal(day) {
  const dayObj = getDayObj(day);
  const existing = getProgressEntry(day);
  const body = $("dayModalBody");

  let checkInHtml = "";
  const ci = dayObj.checkIn;

  if (existing && existing.completed) {
    checkInHtml = `
      <div class="modal-section">
        <h4>Your Check-in</h4>
        <p><span class="badge badge-success">Completed</span></p>
        <p style="margin-top:10px;">${escapeHtml(existing.text || existing.reflection || existing.satisfaction || existing.scale || "Saved.")}</p>
      </div>`;
  } else if (ci.type === "text" || ci.type === "testimonial") {
    checkInHtml = `
      <div class="modal-section">
        <h4>${escapeHtml(ci.question)}</h4>
        <div class="form-group">
          <textarea id="ciAnswer" placeholder="${escapeHtml(ci.placeholder || "")}"></textarea>
        </div>
        ${ci.type === "testimonial" ? `
        <div class="checkbox-row" style="margin-bottom:14px;">
          <input type="checkbox" id="ciShareOk">
          <label for="ciShareOk">You may share this (first name only) as a testimonial on the website.</label>
        </div>` : ""}
        <button class="btn btn-primary btn-block" id="ciSubmit" type="button">Mark Day ${day} Complete</button>
      </div>`;
  } else if (ci.type === "scale") {
    checkInHtml = `
      <div class="modal-section">
        <h4>${escapeHtml(ci.question)}</h4>
        <div class="radio-scale">
          ${ci.options.map((opt, i) => `
            <div class="radio-opt">
              <input type="radio" name="ciScale" id="ciOpt${i}" value="${escapeHtml(opt)}">
              <label for="ciOpt${i}">${escapeHtml(opt)}</label>
            </div>`).join("")}
        </div>
        <button class="btn btn-primary btn-block" id="ciSubmit" type="button">Mark Day ${day} Complete</button>
      </div>`;
  }

  body.innerHTML = `
    <span class="badge badge-success" style="margin-bottom:14px;">21-Day Alignment Journey · Day ${day}</span>
    <h2 style="font-size:1.5rem;">${escapeHtml(dayObj.title)}</h2>
    <p style="color:var(--ink-soft);">${escapeHtml(dayObj.focus)}</p>
    <div class="video-placeholder"><div class="play">▶</div></div>
    <div class="modal-section"><h4>Understand</h4><p>${escapeHtml(dayObj.watch)}</p></div>
    <div class="modal-section"><h4>Reflect</h4><p>${escapeHtml(dayObj.reflect)}</p></div>
    <div class="modal-section"><h4>Act</h4><p>${escapeHtml(dayObj.apply)}</p></div>
    <div class="modal-section"><h4>Notice</h4><p>${escapeHtml(dayObj.experience)}</p></div>
    ${checkInHtml}
  `;

  const submitBtn = $("ciSubmit");
  if (submitBtn) {
    submitBtn.addEventListener("click", () => handleCheckInSubmit(day, ci));
  }

  $("dayModal").classList.add("open");
}

async function handleCheckInSubmit(day, ci) {
  let payload = {};
  if (ci.type === "text") {
    const val = ($("ciAnswer").value || "").trim();
    if (!val) { toast("Please write a short answer first.", "error"); return; }
    payload = { text: val };
  } else if (ci.type === "testimonial") {
    const val = ($("ciAnswer").value || "").trim();
    if (!val) { toast("Please write a short answer first.", "error"); return; }
    const shareOk = $("ciShareOk") ? $("ciShareOk").checked : false;
    payload = { text: val, shareOk };
  } else if (ci.type === "scale") {
    const checked = document.querySelector('input[name="ciScale"]:checked');
    if (!checked) { toast("Please choose an option.", "error"); return; }
    payload = { scale: checked.value };
  }

  const entry = { completed: true, completedAt: Timestamp.fromDate(new Date()), ...payload };
  const updates = { [`challengeProgress.${day}`]: entry };
  await patchUser(updates);

  if (day === 21 && payload.text) {
    await patchUser({
      testimonials: arrayUnion({ day: 21, text: payload.text, shareOk: !!payload.shareOk, name: currentUser.displayName || "" }),
      challengeCompleted: true
    });
  }

  closeDayModal();
  toast(day === 21 ? "Something has shifted. Take a moment to notice it." : "You've taken another step.", "success");
  renderAll();
}

function closeDayModal() { $("dayModal").classList.remove("open"); }
$("dayModalClose").addEventListener("click", closeDayModal);
$("dayModal").addEventListener("click", (e) => { if (e.target.id === "dayModal") closeDayModal(); });

// ===================== Enroll / checkout =====================
async function getSeatsTaken() {
  try {
    const snap = await getDoc(doc(db, "meta", "foundingCohort"));
    return snap.exists() ? (snap.data().seatsTaken || 0) : 0;
  } catch (e) { return 0; }
}

async function openEnrollModal() {
  const taken = await getSeatsTaken();
  const total = PRICING.founding.seatsTotal;
  const seatsLeft = Math.max(total - taken, 0);
  const foundingAvailable = seatsLeft > 0;

  const body = $("enrollModalBody");
  body.innerHTML = `
    <h2 style="font-size:1.4rem;">Unlock the 21-Day Alignment Journey</h2>
    <p style="color:var(--ink-soft);">Four stages, one real day at a time, ending with the option to talk to an expert.</p>
    <div style="display:flex;flex-direction:column;gap:14px;margin-top:20px;">
      ${foundingAvailable ? `
      <div class="card" style="padding:20px;">
        <span class="badge badge-warn">Founding Cohort · ${seatsLeft} seats left</span>
        <h3 style="margin:10px 0 4px;">£47 <span style="font-size:.9rem;color:var(--ink-faint);font-weight:500;text-decoration:line-through;">£147</span></h3>
        <button class="btn btn-primary btn-block" id="payFoundingBtn" type="button">Pay £47 &amp; Start Today</button>
      </div>` : `
      <div class="card" style="padding:20px;opacity:.6;">
        <span class="badge badge-lock">Founding Cohort — Sold Out</span>
      </div>`}
      <div class="card" style="padding:20px;">
        <span class="badge badge-success">Standard</span>
        <h3 style="margin:10px 0 4px;">£147</h3>
        <button class="btn btn-outline btn-block" id="payStandardBtn" type="button">Pay £147 &amp; Start Today</button>
      </div>
    </div>
    <p class="form-hint" style="margin-top:16px;">One-time payment. No subscription. UK buyers have a 14-day digital-content cancellation right — see our <a href="terms.html" target="_blank" style="color:var(--terracotta);">Terms</a>.</p>
  `;
  const fBtn = $("payFoundingBtn");
  if (fBtn) fBtn.addEventListener("click", () => startCheckout("founding"));
  $("payStandardBtn").addEventListener("click", () => startCheckout("standard"));

  $("enrollModal").classList.add("open");
}

function closeEnrollModal() { $("enrollModal").classList.remove("open"); }
$("enrollModalClose").addEventListener("click", closeEnrollModal);
$("enrollModal").addEventListener("click", (e) => { if (e.target.id === "enrollModal") closeEnrollModal(); });

function startCheckout(plan) {
  const amount = plan === "founding" ? PRICING.founding.amount : PRICING.standard.amount;
  const label = plan === "founding" ? "21-Day Alignment Journey — Founding Cohort" : "21-Day Alignment Journey — Standard";
  openCheckout({
    amount,
    label,
    description: "ASTITVA 21-Day Alignment Journey",
    email: currentUser.email,
    name: currentUser.displayName,
    onSuccess: async (paymentId, meta) => {
      await patchUser({
        enrolled: true,
        enrolledPlan: plan,
        challengeStart: serverTimestamp(),
        lastPaymentId: paymentId,
        paymentTestMode: !!meta.test
      });
      if (plan === "founding") {
        await setDoc(doc(db, "meta", "foundingCohort"), { seatsTaken: increment(1) }, { merge: true });
      }
      closeEnrollModal();
      toast(meta.test ? "Test payment recorded — your 21 days start today!" : "Payment received — your 21 days start today!", "success");
      renderAll();
    }
  });
}

function maybeAutoOpenEnroll() {
  // Hash-based (e.g. #founding) — query strings can be stripped by static-host redirects.
  const hash = location.hash.replace("#", "");
  const plan = hash === "founding" || hash === "standard" ? hash : null;
  const d = derived();
  if (plan && !d.effectiveEnrolled) {
    openEnrollModal(plan);
  }
}
