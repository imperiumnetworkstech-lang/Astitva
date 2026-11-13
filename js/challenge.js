// ===================== 21-Day Alignment Journey course page =====================
// locked (finish a 7-day journey first) -> enrol (payment) -> 21 modules, one per day, in 4 stages
import {
  db, doc, getDoc, updateDoc, setDoc, serverTimestamp, Timestamp, increment, arrayUnion, PRICING
} from "./firebase-config.js";
import { watchAuth, ensureUserDoc, ensureConsent } from "./auth.js";
import { toast } from "./main.js";
import { CHALLENGE, CHALLENGE_STAGES } from "./program-data.js";
import { journeysFor, getArea } from "./journeys-data.js";
import { openCheckout } from "./payment.js";
import {
  courseState, nextStreak, liveStreak, msUntilMidnight, loadGrant, accessFor,
  challengeOpen, challengeEnrolled, CHALLENGE_MODULES
} from "./course-logic.js";
import { mountPlayer, celebrationHtml } from "./module-player.js";

const $ = (id) => document.getElementById(id);
let currentUser = null, userData = null, access = null;

// Each stage gets one guided practice (the 21-day content itself has none).
const STAGE_PRACTICE = {
  calm: "Box breathing — four slow rounds to settle your body before anything else.",
  truth: "Sacred Silence — 5 minutes of quiet. No phone, no input, just you.",
  choice: "Journal on today's question — write freely for a few minutes, without editing.",
  practice: "Stillness — 10 minutes, eyes soft, simply noticing your breath."
};

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}
function view(html) {
  $("challengeContainer").innerHTML = html;
  window.scrollTo({ top: 0 });
}
function hoursLeftLabel() {
  const ms = msUntilMidnight();
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

watchAuth(async (user) => {
  if (!user) { location.href = "login.html"; return; }
  currentUser = user;
  // Profile and free-access grant in parallel — each round trip is ~0.4s.
  const [snap, grant] = await Promise.all([ensureUserDoc(user), loadGrant(user)]);
  await ensureConsent(user, snap.data());
  access = accessFor(user, grant);
  userData = snap.data() || {};
  render();
  $("pageLoader").style.display = "none";
});

async function reloadUser() {
  const snap = await getDoc(doc(db, "users", currentUser.uid));
  userData = snap.data() || {};
}

function render() {
  if (!challengeOpen(userData, access)) return renderLocked();
  if (!challengeEnrolled(userData, access)) return renderEnroll();
  renderCourse();
}

const hero = (sub) => `
  <div class="course-hero compact challenge-hero">
    <a href="dashboard.html" class="back-link"><i class="bi bi-chevron-left"></i>My Learning</a>
    <span class="course-area"><i class="bi bi-stars"></i>Course 2 · 21 modules</span>
    <h1>21-Day Alignment Journey</h1>
    ${sub}
  </div>`;

const stagesPreview = () => `
  <h2 class="section-label">Four stages</h2>
  <div class="stage-cards">
    ${CHALLENGE_STAGES.map(s => `
      <div class="stage-card"><span>${escapeHtml(s.label.split("·")[0].trim())}</span><strong>${escapeHtml(s.label.split("·")[1].trim())}</strong><p>${escapeHtml(s.description)}</p></div>`).join("")}
  </div>`;

// ---------------- Locked until a 7-day journey is complete ----------------
function renderLocked() {
  const js = userData.journeys || {};
  const inProgress = journeysFor(userData).find(j => js[j.slug] && js[j.slug].started && !js[j.slug].completed);
  let next;
  if (inProgress) {
    const done = Object.values(js[inProgress.slug].days || {}).filter(d => d.completed).length;
    next = `
      <div class="card next-step">
        <span class="mini-label">You're on your way</span>
        <strong>${escapeHtml(inProgress.title)}</strong>
        <div class="progress-line"><div style="width:${Math.round(done / 7 * 100)}%"></div></div>
        <span class="form-hint">${done} of 7 modules · finish it to unlock the 21 days</span>
        <a href="journey.html#${inProgress.slug}" class="btn btn-primary btn-block" style="margin-top:14px;">Continue ${escapeHtml(inProgress.title)}</a>
      </div>`;
  } else {
    next = `<a href="dashboard.html#journeys" class="btn btn-primary btn-block btn-lg">Choose your 7-day journey</a>`;
  }
  view(`
    ${hero(`<p class="lede">The whole-life experience: Calm, Truth, Choice and Practice — one module a day.</p>`)}
    <div class="locked-card">
      <span class="lock-ico"><i class="bi bi-lock-fill"></i></span>
      <h2>Opens after your first 7-day journey</h2>
      <p>The 21 days build on the habit you form in a 7-day journey — so complete any one journey first, and this unlocks automatically.</p>
      ${next}
    </div>
    ${stagesPreview()}`);
}

// ---------------- Enrol / pay ----------------
async function renderEnroll() {
  let taken = 0;
  try {
    const snap = await getDoc(doc(db, "meta", "foundingCohort"));
    taken = snap.exists() ? (snap.data().seatsTaken || 0) : 0;
  } catch (e) { /* show full price list anyway */ }
  const total = PRICING.founding.seatsTotal;
  const left = Math.max(total - taken, 0);
  const free = access.freeChallenge;

  view(`
    ${hero(`<p class="lede">You've finished a 7-day journey — the 21 days are open to you.</p>`)}
    ${free ? `
      <div class="card buy-card">
        <span class="badge badge-success">Gifted access</span>
        <h3 style="margin:10px 0 6px;">Unlocked for you</h3>
        <p>No payment needed. Day 1 opens as soon as you start.</p>
        <button class="btn btn-primary btn-block btn-lg" id="startFreeBtn" type="button">Start the 21 days</button>
      </div>` : `
      <div class="price-options">
        ${left > 0 ? `
        <div class="price-option featured">
          <span class="badge badge-warn">Founding cohort · ${left} of ${total} seats left</span>
          <div class="price">£${PRICING.founding.amount} <s>£${PRICING.standard.amount}</s></div>
          <button class="btn btn-primary btn-block btn-lg" data-plan="founding" type="button">Join for £${PRICING.founding.amount}</button>
        </div>` : ""}
        <div class="price-option">
          <span class="badge badge-lock">Standard</span>
          <div class="price">£${PRICING.standard.amount}</div>
          <button class="btn ${left > 0 ? "btn-outline" : "btn-primary"} btn-block" data-plan="standard" type="button">Join for £${PRICING.standard.amount}</button>
        </div>
      </div>
      <p class="form-hint center">One-time payment · No subscription · UK buyers have a 14-day digital-content cancellation right — see <a href="terms.html" style="color:var(--terracotta);">Terms</a>.</p>`}
    ${stagesPreview()}`);

  if (free) {
    $("startFreeBtn").addEventListener("click", () => enrol("granted", access.admin ? "admin" : "granted", false));
    return;
  }
  document.querySelectorAll("[data-plan]").forEach(btn => btn.addEventListener("click", () => {
    const plan = btn.dataset.plan;
    openCheckout({
      amount: plan === "founding" ? PRICING.founding.amount : PRICING.standard.amount,
      label: plan === "founding" ? "21-Day Alignment Journey — Founding Cohort" : "21-Day Alignment Journey — Standard",
      description: "ASTITVA 21-Day Alignment Journey",
      email: currentUser.email,
      name: currentUser.displayName,
      onSuccess: (paymentId, meta) => enrol(plan, paymentId, !!meta.test)
    });
  }));
}

async function enrol(plan, paymentId, testMode) {
  await updateDoc(doc(db, "users", currentUser.uid), {
    enrolled: true, enrolledPlan: plan, challengeStart: serverTimestamp(),
    lastPaymentId: paymentId, paymentTestMode: testMode
  });
  if (plan === "founding") {
    await setDoc(doc(db, "meta", "foundingCohort"), { seatsTaken: increment(1) }, { merge: true });
  }
  toast(testMode ? "Test payment recorded — Day 1 is open." : "You're in — Day 1 is open.", "success");
  await reloadUser();
  render();
}

// ---------------- Course view ----------------
function renderCourse() {
  const progress = userData.challengeProgress || {};
  const cs = courseState(CHALLENGE_MODULES, progress, { unlockAll: access.admin });
  const pct = Math.round(cs.done / CHALLENGE_MODULES * 100);
  const streak = liveStreak(userData.streak);

  let today;
  if (cs.currentState === "finished") {
    today = `
      <div class="today-card rest">
        <span class="today-label"><i class="bi bi-trophy-fill"></i> All 21 days complete</span>
        <h2>You did it.</h2>
        <p>If there's something you'd like to talk through, Murti is here for a 1:1.</p>
        <a href="expert.html" class="btn btn-white btn-block">Talk to Murti</a>
      </div>`;
  } else {
    const cur = CHALLENGE[cs.current - 1];
    today = cs.currentState === "open" ? `
      <div class="today-card">
        <span class="today-label">Today · Day ${cs.current} of 21</span>
        <h2>${escapeHtml(cur.title)}</h2>
        <p>${escapeHtml(cur.focus)}</p>
        <button class="btn btn-white btn-block btn-lg" type="button" data-start="${cs.current}">Start Day ${cs.current} <i class="bi bi-play-fill"></i></button>
      </div>` : `
      <div class="today-card rest">
        <span class="today-label"><i class="bi bi-check2-circle"></i> Today's module is done</span>
        <h2>Day ${cs.current} opens in ${hoursLeftLabel()}</h2>
        <p>Tomorrow: <strong>${escapeHtml(cur.title)}</strong>. Rest is part of the practice.</p>
      </div>`;
  }

  view(`
    ${hero(`
      <div class="progress-line"><div style="width:${pct}%"></div></div>
      <div class="progress-meta"><span>${cs.done} of 21 modules</span>${streak ? `<span class="streak-chip"><i class="bi bi-fire"></i>${streak}-day streak</span>` : ""}</div>`)}
    ${today}
    ${CHALLENGE_STAGES.map(stage => {
      const days = CHALLENGE.filter(d => d.day >= stage.range[0] && d.day <= stage.range[1]);
      const doneIn = days.filter(d => cs.states[d.day - 1] === "done").length;
      return `
        <div class="stage-group">
          <div class="stage-group-head"><h2 class="section-label" style="margin:0;">${escapeHtml(stage.label)}</h2><span class="tag">${doneIn}/${days.length}</span></div>
          <p class="form-hint" style="margin:4px 0 12px;">${escapeHtml(stage.description)}</p>
          <ol class="timeline">
            ${days.map(d => {
              const st = cs.states[d.day - 1];
              const sub = { done: "Completed", open: "Open now", tomorrow: "Opens tomorrow", locked: "Opens after the day before" }[st];
              const clickable = st === "done" || st === "open";
              return `
                <li class="tl-item ${st}" ${clickable ? `data-day="${d.day}" tabindex="0" role="button"` : ""}>
                  <span class="tl-dot">${st === "done" ? '<i class="bi bi-check-lg"></i>' : (st === "open" ? d.day : '<i class="bi bi-lock-fill"></i>')}</span>
                  <div class="tl-body"><strong>Day ${d.day} · ${escapeHtml(d.title)}</strong><span>${sub}</span></div>
                  ${clickable ? '<i class="bi bi-chevron-right tl-go"></i>' : ""}
                </li>`;
            }).join("")}
          </ol>
        </div>`;
    }).join("")}`);

  const open = (n) => cs.states[n - 1] === "done" ? renderReview(n, progress[n]) : startModule(n);
  document.querySelectorAll("[data-start]").forEach(b => b.addEventListener("click", () => open(parseInt(b.dataset.start, 10))));
  document.querySelectorAll(".tl-item[data-day]").forEach(li => {
    li.addEventListener("click", () => open(parseInt(li.dataset.day, 10)));
    li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(parseInt(li.dataset.day, 10)); } });
  });
}

function renderReview(n, entry) {
  const d = CHALLENGE[n - 1];
  const answer = entry.text || entry.scale || entry.notice || "";
  view(`
    <button class="back-link" type="button" id="backToCourse"><i class="bi bi-chevron-left"></i>Back to course</button>
    <div class="card review">
      <span class="badge badge-success">Day ${n} · Completed</span>
      <h2>${escapeHtml(d.title)}</h2>
      <p class="step-idea">${escapeHtml(d.watch)}</p>
      ${(entry.reflect || []).filter(Boolean).map(r => `<blockquote>${escapeHtml(r)}</blockquote>`).join("")}
      ${answer ? `<h4 class="mini-label">${escapeHtml(d.checkIn.question)}</h4><p>${escapeHtml(answer)}</p>` : ""}
    </div>`);
  $("backToCourse").addEventListener("click", render);
}

function startModule(n) {
  const d = CHALLENGE[n - 1];
  const stage = CHALLENGE_STAGES.find(s => s.key === d.stage);
  const ci = d.checkIn;
  $("challengeContainer").innerHTML = `<div id="playerRoot"></div>`;
  window.scrollTo({ top: 0 });
  mountPlayer($("playerRoot"), {
    kicker: `21 Days · Day ${n} · ${stage ? stage.label.split("·")[1].trim() : ""}`,
    title: d.title,
    idea: d.watch,
    reflect: [d.reflect],
    practice: STAGE_PRACTICE[d.stage] || null,
    action: d.apply,
    notice: { intro: d.experience, type: ci.type, question: ci.question, options: ci.options, placeholder: ci.placeholder }
  }, {
    draftKey: `astitva_draft_${currentUser.uid}_challenge_${n}`,
    onExit: render,
    onComplete: async (p) => {
      const answer = ci.type === "scale" ? { scale: p.notice } : { text: p.noticeText };
      if (ci.type === "testimonial") answer.shareOk = p.shareOk;
      const entry = {
        completed: true, completedAt: Timestamp.fromDate(new Date()),
        reflect: p.reflect, practiceDone: p.practiceDone, journal: p.journal,
        commitment: p.commitment, actionCommitted: p.actionCommitted, ...answer
      };
      const streak = nextStreak(userData.streak);
      const updates = { [`challengeProgress.${n}`]: entry, streak };
      if (n === CHALLENGE_MODULES) {
        updates.challengeCompleted = true;
        if (answer.text) {
          updates.testimonials = arrayUnion({ day: 21, text: answer.text, shareOk: !!answer.shareOk, name: currentUser.displayName || "" });
        }
      }
      await updateDoc(doc(db, "users", currentUser.uid), updates);
      await reloadUser();
      view(celebrationHtml({
        streak: streak.current,
        title: n === CHALLENGE_MODULES ? "21 days. Complete." : `Day ${n} complete`,
        nextLine: n === CHALLENGE_MODULES ? "Something has shifted. Take a moment to notice it." : `Day ${n + 1} — ${CHALLENGE[n].title} — opens tomorrow.`,
        primaryHref: "dashboard.html", primaryLabel: "Back to My Learning",
        secondaryHref: n === CHALLENGE_MODULES ? "expert.html" : "", secondaryLabel: "Talk to Murti"
      }));
    }
  });
}
