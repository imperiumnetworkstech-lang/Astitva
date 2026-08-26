// ===================== Dashboard: day-gating, day modal, enrollment =====================
import {
  db, doc, getDoc, updateDoc, setDoc, serverTimestamp, Timestamp, increment, arrayUnion,
  isAdminEmail, PRICING
} from "./firebase-config.js";
import { watchAuth, ensureUserDoc } from "./auth.js";
import { toast } from "./main.js";
import { FREE_RESET, CHALLENGE, CHALLENGE_STAGES, getStageForDay } from "./program-data.js";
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
function dayNumberSince(startDate) {
  if (!startDate) return 0;
  const diff = Date.now() - startDate.getTime();
  return Math.floor(diff / DAY_MS) + 1;
}
function formatUnlockDate(startDate, dayIndex) {
  if (!startDate) return "";
  const d = new Date(startDate.getTime() + (dayIndex - 1) * DAY_MS);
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
  const freeTrialStart = toDate(userData.freeTrialStart);
  const freeCurrentDay = isAdmin ? 7 : Math.min(7, Math.max(0, dayNumberSince(freeTrialStart)));
  const freeProgress = userData.freeProgress || {};
  const freeCompletedCount = Object.values(freeProgress).filter(d => d.completed).length;

  const effectiveEnrolled = isAdmin || !!userData.enrolled;
  const challengeStart = toDate(userData.challengeStart) || (isAdmin ? freeTrialStart : null);
  const challengeCurrentDay = isAdmin ? 21 : Math.min(21, Math.max(0, dayNumberSince(challengeStart)));
  const challengeProgress = userData.challengeProgress || {};
  const challengeCompletedCount = Object.values(challengeProgress).filter(d => d.completed).length;
  const challengeDone = effectiveEnrolled && (isAdmin ? challengeCompletedCount >= 21 : !!(challengeProgress[21] && challengeProgress[21].completed));

  return {
    freeTrialStart, freeCurrentDay, freeProgress, freeCompletedCount,
    effectiveEnrolled, challengeStart, challengeCurrentDay, challengeProgress, challengeCompletedCount, challengeDone
  };
}

// ===================== Render =====================
function renderAll() {
  const d = derived();
  renderHeader(d);
  renderSatisfactionBanner(d);
  renderFreeGrid(d);
  renderChallengeArea(d);
  renderExpertCta(d);
}

function renderHeader(d) {
  const name = (currentUser.displayName || currentUser.email || "").split(" ")[0] || "there";
  $("greetingName").textContent = `Hello, ${name}`;
  let sub = "Your free 7-day reset is ready whenever you are.";
  if (d.effectiveEnrolled) {
    sub = d.challengeDone
      ? "You've completed the full 21-Day Challenge — remarkable consistency."
      : `You're on day ${Math.max(1, d.challengeCurrentDay)} of your 21-Day Challenge.`;
  } else if (d.freeCompletedCount >= 7) {
    sub = "You've finished your free 7 days. Here's what's next.";
  }
  $("greetingSub").textContent = sub;

  const stage = d.effectiveEnrolled && d.challengeCurrentDay > 0 ? getStageForDay(Math.min(21, Math.max(1, d.challengeCurrentDay))) : null;
  let pills = `
    <div class="stat-pill"><div class="n">${d.freeCompletedCount}/7</div><div class="l">Free Days Done</div></div>
  `;
  if (d.effectiveEnrolled) {
    pills += `<div class="stat-pill"><div class="n">${d.challengeCompletedCount}/21</div><div class="l">Challenge Days Done</div></div>`;
    if (stage) pills += `<div class="stat-pill"><div class="n">${escapeHtml(stage.label.split("·")[1].trim())}</div><div class="l">Current Stage</div></div>`;
  }
  if (isAdmin) pills += `<div class="stat-pill"><div class="n">∞</div><div class="l">Admin Access</div></div>`;
  $("statPills").innerHTML = pills;
}

function renderSatisfactionBanner(d) {
  const box = $("satisfactionBanner");
  const day7 = d.freeProgress[7];
  if (!day7 || !day7.completed || d.effectiveEnrolled) { box.innerHTML = ""; return; }
  const result = userData.satisfactionResult;
  if (result === "satisfied") {
    box.innerHTML = `
      <div class="callout" style="margin-bottom:36px;display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;">
        <p style="margin:0;">🎉 <strong>Glad it's landing.</strong> Keep going at your own pace, or go deeper with the full 21-Day Challenge whenever you're ready.</p>
        <button class="btn btn-primary btn-sm" id="bannerEnrollBtn" type="button">Explore the 21-Day Challenge</button>
      </div>`;
  } else {
    box.innerHTML = `
      <div class="callout" style="margin-bottom:36px;display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;">
        <p style="margin:0;">One week is just a taste, not the whole shift. <strong>The 21-Day Challenge goes much deeper</strong> — and as a founding member it's £47, not £147.</p>
        <button class="btn btn-primary btn-sm" id="bannerEnrollBtn" type="button">Claim Founding Price — £47</button>
      </div>`;
  }
  $("bannerEnrollBtn").addEventListener("click", () => openEnrollModal());
}

function dayCardHtml(program, dayObj, unlocked, completed, isToday, unlockDateLabel) {
  const statusIcon = completed ? "✅" : (unlocked ? "" : "🔒");
  const cls = ["day-card"];
  if (!unlocked) cls.push("locked");
  if (completed) cls.push("completed");
  if (isToday) cls.push("today");
  return `
    <div class="${cls.join(" ")}" data-program="${program}" data-day="${dayObj.day}" data-unlocked="${unlocked}">
      <div>
        <div class="d-num">Day ${dayObj.day}</div>
        <div class="d-title">${escapeHtml(dayObj.title)}</div>
      </div>
      <div class="d-title" style="font-size:.72rem;">${unlocked ? (completed ? "Completed" : "Tap to open") : "Unlocks " + unlockDateLabel}</div>
      <div class="d-status">${statusIcon}</div>
    </div>`;
}

function renderFreeGrid(d) {
  $("freeStageTag").textContent = `${d.freeCompletedCount} / 7 complete`;
  const html = FREE_RESET.map(dayObj => {
    const unlocked = isAdmin || d.freeCurrentDay >= dayObj.day;
    const prog = d.freeProgress[dayObj.day];
    const completed = !!(prog && prog.completed);
    const isToday = unlocked && !completed && (isAdmin ? true : d.freeCurrentDay === dayObj.day);
    const unlockLabel = formatUnlockDate(d.freeTrialStart, dayObj.day);
    return dayCardHtml("free", dayObj, unlocked, completed, isToday, unlockLabel);
  }).join("");
  $("freeGrid").innerHTML = html;
  attachDayCardHandlers($("freeGrid"));
}

function renderChallengeArea(d) {
  const wrap = $("challengeArea");
  if (!d.effectiveEnrolled) {
    const seatsNote = PRICING.founding.seatsTotal;
    wrap.innerHTML = `
      <div class="gate-card">
        <h2 style="font-size:1.5rem;">🔒 The 21-Day Challenge</h2>
        <p>Four stages — Calm, Truth, Choice, Practice — one real day at a time. Unlock it to keep going past the free reset.</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:18px;">
          <button class="btn btn-primary" id="gateEnrollBtn" type="button">Unlock the 21-Day Challenge</button>
        </div>
        <p class="form-hint" style="margin-top:14px;">Founding Cohort price £47 (first ${seatsNote}) · Standard price £147 after</p>
      </div>`;
    $("gateEnrollBtn").addEventListener("click", () => openEnrollModal());
    return;
  }

  let html = `<div class="divider" style="margin:50px 0;"></div><h2 style="font-size:1.7rem;margin-bottom:6px;">Your 21-Day Challenge</h2><p style="margin-bottom:30px;">One real day unlocks at a time — come back daily.</p>`;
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
            return dayCardHtml("challenge", dayObj, unlocked, completed, isToday, unlockLabel);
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
        <h2 style="font-size:1.4rem;">You completed all 21 days 🎉</h2>
        <p>If there's still something you want to talk through, book a live 1:1 video session with Murti — right here on the site.</p>
        <a href="expert.html" class="btn btn-gold">Talk to an Expert</a>
      </div>`;
  } else {
    html = `
      <div class="card" style="text-align:center;padding:34px;margin-top:20px;">
        <p style="margin:0;">Prefer to talk it through with a person? You can <a href="expert.html" style="color:var(--terracotta);font-weight:700;">book a 1:1 session with Murti</a> at any point in your journey.</p>
      </div>`;
  }
  box.innerHTML = html;
}

// ===================== Day card click -> modal =====================
function attachDayCardHandlers(scope) {
  scope.querySelectorAll(".day-card").forEach(card => {
    card.addEventListener("click", () => {
      const unlocked = card.dataset.unlocked === "true";
      const program = card.dataset.program;
      const day = parseInt(card.dataset.day, 10);
      if (!unlocked) {
        toast("This day hasn't unlocked yet — one real day at a time.", "");
        return;
      }
      openDayModal(program, day);
    });
  });
}

function getDayObj(program, day) {
  return program === "free" ? FREE_RESET.find(x => x.day === day) : CHALLENGE.find(x => x.day === day);
}
function getProgressEntry(program, day) {
  const store = program === "free" ? (userData.freeProgress || {}) : (userData.challengeProgress || {});
  return store[day];
}

function openDayModal(program, day) {
  const dayObj = getDayObj(program, day);
  const existing = getProgressEntry(program, day);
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
  } else if (ci.type === "satisfaction") {
    checkInHtml = `
      <div class="modal-section">
        <h4>${escapeHtml(ci.question)}</h4>
        <div class="radio-scale">
          ${ci.options.map((opt, i) => `
            <div class="radio-opt">
              <input type="radio" name="ciSat" id="ciSat${i}" value="${opt.value}">
              <label for="ciSat${i}">${escapeHtml(opt.label)}</label>
            </div>`).join("")}
        </div>
        <button class="btn btn-primary btn-block" id="ciSubmit" type="button">Submit &amp; See What's Next</button>
      </div>`;
  }

  body.innerHTML = `
    <span class="badge ${program === "free" ? "badge-warn" : "badge-success"}" style="margin-bottom:14px;">${program === "free" ? "Free 7-Day Reset" : "21-Day Challenge"} · Day ${day}</span>
    <h2 style="font-size:1.5rem;">${escapeHtml(dayObj.title)}</h2>
    <p style="color:var(--ink-soft);">${escapeHtml(dayObj.focus)}</p>
    <div class="video-placeholder"><div class="play">▶</div></div>
    <div class="modal-section"><h4>Watch</h4><p>${escapeHtml(dayObj.watch)}</p></div>
    <div class="modal-section"><h4>Reflect</h4><p>${escapeHtml(dayObj.reflect)}</p></div>
    <div class="modal-section"><h4>Apply</h4><p>${escapeHtml(dayObj.apply)}</p></div>
    <div class="modal-section"><h4>Experience</h4><p>${escapeHtml(dayObj.experience)}</p></div>
    ${checkInHtml}
  `;

  const submitBtn = $("ciSubmit");
  if (submitBtn) {
    submitBtn.addEventListener("click", () => handleCheckInSubmit(program, day, ci));
  }

  $("dayModal").classList.add("open");
}

async function handleCheckInSubmit(program, day, ci) {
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
  } else if (ci.type === "satisfaction") {
    const checked = document.querySelector('input[name="ciSat"]:checked');
    if (!checked) { toast("Please choose an option.", "error"); return; }
    payload = { satisfaction: checked.value };
  }

  const fieldPath = program === "free" ? `freeProgress.${day}` : `challengeProgress.${day}`;
  const entry = { completed: true, completedAt: Timestamp.fromDate(new Date()), ...payload };
  const updates = { [fieldPath]: entry };
  if (program === "free" && day === 7 && payload.satisfaction) {
    updates.satisfactionResult = payload.satisfaction;
  }
  await patchUser(updates);

  if (program === "challenge" && day === 21 && payload.text) {
    await patchUser({
      testimonials: arrayUnion({ day: 21, text: payload.text, shareOk: !!payload.shareOk, name: currentUser.displayName || "" }),
      challengeCompleted: true
    });
  }

  closeDayModal();
  toast(`Day ${day} complete!`, "success");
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

async function openEnrollModal(preselect) {
  const taken = await getSeatsTaken();
  const total = PRICING.founding.seatsTotal;
  const seatsLeft = Math.max(total - taken, 0);
  const foundingAvailable = seatsLeft > 0;

  const body = $("enrollModalBody");
  body.innerHTML = `
    <h2 style="font-size:1.4rem;">Unlock the 21-Day Challenge</h2>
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
  const label = plan === "founding" ? "21-Day Challenge — Founding Cohort" : "21-Day Challenge — Standard";
  openCheckout({
    amount,
    label,
    description: "ASTITVA 21-Day Alignment Challenge",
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
