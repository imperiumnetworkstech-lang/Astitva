// ===================== 7-Day Journey course page =====================
// overview (buy) -> starting-point check-in -> 7 modules, one per day -> reflection -> complete
import { db, doc, getDoc, updateDoc, serverTimestamp, arrayUnion, PRICING } from "./firebase-config.js";
import { watchAuth, ensureUserDoc, ensureConsent } from "./auth.js";
import { toast } from "./main.js";
import { getJourney, getArea, AREA_ASSESSMENTS, RECOMMENDATIONS, NOTICE_OPTIONS } from "./journeys-data.js";
import { openCheckout } from "./payment.js";
import { courseState, nextStreak, liveStreak, msUntilMidnight, loadGrant, accessFor, JOURNEY_MODULES } from "./course-logic.js";
import { mountPlayer, celebrationHtml } from "./module-player.js";
import { getActivity } from "./activities-data.js";
import { affirmationStatus, recordAffirmations } from "./affirmations.js";

const $ = (id) => document.getElementById(id);

let currentUser = null, userData = null, access = null;
let journey = null, area = null;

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
function view(html) {
  $("journeyContainer").innerHTML = html;
  window.scrollTo({ top: 0 });
}

const slug = location.hash.replace("#", "");
// Links between journeys (e.g. "Recommended Next") only change the hash, which
// doesn't reload the page — reload so the new journey renders.
window.addEventListener("hashchange", () => location.reload());

watchAuth(async (user) => {
  journey = getJourney(slug);
  if (!journey) {
    view(`<div class="empty-state"><h2>Journey not found</h2><a href="dashboard.html" class="btn btn-outline">Back to My Learning</a></div>`);
    $("pageLoader").style.display = "none";
    return;
  }
  area = getArea(journey.area);
  document.title = `${journey.title} — ASTITVA`;

  if (!user) {
    renderOverview(null);
    $("pageLoader").style.display = "none";
    return;
  }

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
async function saveJourneyField(fields, extra = {}) {
  const prefixed = { ...extra };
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
    if (state && state.paid) renderAssessment("pre");
    else renderOverview(currentUser);
  } else if (!state.completed) {
    const cs = courseState(JOURNEY_MODULES, state.days || {}, { unlockAll: access.admin });
    // All 7 done but the closing reflection not yet answered.
    if (cs.currentState === "finished") renderAssessment("post");
    else renderCourse(state);
  } else {
    renderCompletion(state);
  }
}

// ---------------- Overview (public preview + purchase) ----------------
function renderOverview(user) {
  const price = PRICING.journey.amount;
  const free = user && access && access.freeJourneys;
  const priceLabel = free ? "Free" : `£${price}`;
  view(`
    <div class="course-hero" style="--area:${area.color};">
      <a href="${user ? "dashboard.html" : "journeys.html"}" class="back-link"><i class="bi bi-chevron-left"></i>${user ? "My Learning" : "All journeys"}</a>
      <span class="course-area"><i class="bi ${area.icon}"></i>${escapeHtml(area.title)} · 7-Day Journey</span>
      <h1>${escapeHtml(journey.title)}</h1>
      <p class="lede">${escapeHtml(journey.outcome)}</p>
      <div class="course-facts">
        <div><i class="bi bi-calendar3"></i><span><strong>7 modules</strong>one a day</span></div>
        <div><i class="bi bi-clock"></i><span><strong>10–15 min</strong>per day</span></div>
        <div><i class="bi bi-tag-fill"></i><span><strong>${priceLabel}</strong>${free ? (access.admin ? "admin access" : "gifted access") : "one-time"}</span></div>
      </div>
    </div>

    <div class="card buy-card">
      ${user ? `
        <button class="btn btn-primary btn-block btn-lg" id="beginBtn" type="button"><span class="btn-label">${free ? "Begin this journey" : `Begin this journey — £${price}`}</span></button>
        <p class="form-hint center" style="margin:10px 0 0;">${free ? "Unlocked for you — no payment needed." : "One-time payment · No subscription · 14-day UK cancellation right applies, see Terms."}</p>
      ` : `
        <a href="login.html#signup" class="btn btn-primary btn-block btn-lg">Sign in to begin</a>
        <p class="form-hint center" style="margin:10px 0 0;">Continue with Google in one tap. £${price}, one-time.</p>
      `}
    </div>

    <h2 class="section-label">What's inside</h2>
    <ol class="timeline">
      ${journey.days.map(d => `
        <li class="tl-item preview">
          <span class="tl-dot">${d.day}</span>
          <div class="tl-body"><strong>${escapeHtml(d.theme)}</strong><span>${escapeHtml(d.question || d.idea)}</span></div>
        </li>`).join("")}
    </ol>
    ${journey.before ? `
      <div class="callout" style="margin-top:24px;"><p>${escapeHtml(journey.before[0])}</p></div>
      ${journey.quote ? `<blockquote style="margin-top:14px;">${escapeHtml(journey.quote)}</blockquote>` : ""}
      <h2 class="section-label">Every day</h2>
      <ol class="day-flow">
        ${[["bi-play-circle-fill", "Watch", "A short video for the day"], ["bi-chat-square-heart-fill", "Reflect", "Four honest questions"],
           ["bi-wind", "Practise", "A guided practice — and what you noticed"], ["bi-stars", "Activities", "Hands-on exercises, one screen at a time"],
           ["bi-lightning-charge-fill", "Today's Action", "One real step, plus a 24-hour challenge"], ["bi-stars", "Affirm", "I AM — The Power Within"],
           ["bi-moon-stars-fill", "Evening Reflection", "Close the day honestly"]]
          .map(([ic, t, s]) => `<li><i class="bi ${ic}"></i><strong>${t}</strong><span>${s}</span></li>`).join("")}
      </ol>` : `<div class="callout" style="margin-top:24px;"><p>Each day: one idea, two honest questions, a short guided practice and one small action. A new module opens each day — so it fits into real life.</p></div>`}
  `);

  if (!user) return;
  $("beginBtn").addEventListener("click", () => {
    if (free) {
      saveJourneyField({ paid: true, paymentId: access.admin ? "admin" : "granted", purchasedAt: new Date().toISOString() })
        .then(() => renderAssessment("pre"))
        .catch(() => toast("Couldn't start — please try again.", "error"));
      return;
    }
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

// ---------------- Starting point / closing reflection ----------------
function renderAssessment(kind) {
  const assessment = AREA_ASSESSMENTS[journey.area];
  const heading = kind === "pre" ? "Your starting point" : "Your reflection now";
  const intro = kind === "pre"
    ? "A short check-in, not a test. There are no right or wrong answers."
    : "The same check-in, one week on. Answer honestly — this is about noticing, not scoring.";

  view(`
    <div class="course-hero compact" style="--area:${area.color};">
      <span class="course-area"><i class="bi ${area.icon}"></i>${escapeHtml(journey.title)}</span>
      <h1>${heading}</h1>
      <p class="lede">${intro}</p>
    </div>
    <form id="assessForm" class="assess">
      ${assessment.questions.map((q, i) => `
        <fieldset class="card assess-q">
          <legend>${i + 1}. ${escapeHtml(q.text)}</legend>
          <div class="scale-5">
            ${[1, 2, 3, 4, 5].map(v => `<input type="radio" name="q${i}" id="q${i}v${v}" value="${v}"><label for="q${i}v${v}">${v}</label>`).join("")}
          </div>
          <div class="scale-ends"><span>${escapeHtml(q.labels[0])}</span><span>${escapeHtml(q.labels[1])}</span></div>
        </fieldset>`).join("")}
      <div class="sticky-cta">
        <button type="submit" class="btn btn-primary btn-block btn-lg" id="assessSubmit">
          <span class="btn-label">${kind === "pre" ? "Save & open Day 1" : "Complete this journey"}</span>
        </button>
      </div>
    </form>`);

  $("assessForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const answers = [];
    for (let i = 0; i < assessment.questions.length; i++) {
      const checked = document.querySelector(`input[name="q${i}"]:checked`);
      if (!checked) {
        toast("Please answer every question — choose whatever feels closest.", "error");
        document.querySelector(`input[name="q${i}"]`).closest("fieldset").scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      answers.push(parseInt(checked.value, 10));
    }
    const avg = answers.reduce((a, b) => a + b, 0) / answers.length;
    const btn = $("assessSubmit");
    btn.disabled = true;
    btn.querySelector(".btn-label").textContent = "Saving…";

    if (kind === "pre") {
      await saveJourneyField({
        started: true, startedAt: serverTimestamp(),
        preAssessment: { answers, avg, output: assessment.output, completedAt: new Date().toISOString() },
        days: {}, completed: false
      });
      toast("Day 1 is open. One day at a time.", "success");
    } else {
      await saveJourneyField({
        postAssessment: { answers, avg, completedAt: new Date().toISOString() },
        completed: true, completedAt: serverTimestamp()
      });
    }
    render();
  });
}

// ---------------- Course view: today + timeline ----------------
function renderCourse(state) {
  const days = state.days || {};
  const cs = courseState(JOURNEY_MODULES, days, { unlockAll: access.admin });
  const pct = Math.round(cs.done / JOURNEY_MODULES * 100);
  const cur = journey.days[cs.current - 1];
  const streak = liveStreak(userData.streak);

  let today;
  if (cs.currentState === "open") {
    today = `
      <div class="today-card">
        <span class="today-label">Today · Day ${cs.current}</span>
        <h2>${escapeHtml(cur.theme)}</h2>
        <p>${escapeHtml(cur.idea)}</p>
        <button class="btn btn-white btn-block btn-lg" type="button" data-start="${cs.current}">Start Day ${cs.current} <i class="bi bi-play-fill"></i></button>
      </div>`;
  } else {
    today = `
      <div class="today-card rest">
        <span class="today-label"><i class="bi bi-check2-circle"></i> Today's module is done</span>
        <h2>Day ${cs.current} opens in ${hoursLeftLabel()}</h2>
        <p>One module a day lets each idea settle into real life. Come back tomorrow for <strong>${escapeHtml(cur.theme)}</strong>.</p>
      </div>`;
  }

  view(`
    <div class="course-hero compact" style="--area:${area.color};">
      <a href="dashboard.html" class="back-link"><i class="bi bi-chevron-left"></i>My Learning</a>
      <span class="course-area"><i class="bi ${area.icon}"></i>${escapeHtml(area.title)} · 7-Day Journey</span>
      <h1>${escapeHtml(journey.title)}</h1>
      <div class="progress-line"><div style="width:${pct}%"></div></div>
      <div class="progress-meta"><span>${cs.done} of 7 modules</span>${streak ? `<span class="streak-chip"><i class="bi bi-fire"></i>${streak}-day streak</span>` : ""}</div>
    </div>
    ${today}
    <h2 class="section-label">Modules</h2>
    <ol class="timeline">
      ${journey.days.map((d, i) => {
        const st = cs.states[i];
        const sub = { done: "Completed", open: "Open now", tomorrow: "Opens tomorrow", locked: "Opens after the day before" }[st];
        return `
          <li class="tl-item ${st}" ${st === "done" || st === "open" ? `data-day="${d.day}" tabindex="0" role="button"` : ""}>
            <span class="tl-dot">${st === "done" ? '<i class="bi bi-check-lg"></i>' : (st === "open" ? d.day : '<i class="bi bi-lock-fill"></i>')}</span>
            <div class="tl-body"><strong>Day ${d.day} · ${escapeHtml(d.theme)}</strong><span>${sub}</span></div>
            ${st === "done" || st === "open" ? '<i class="bi bi-chevron-right tl-go"></i>' : ""}
          </li>`;
      }).join("")}
    </ol>`);

  const open = (n) => {
    if (cs.states[n - 1] === "done") renderReview(n, days[n]);
    else startModule(n);
  };
  document.querySelectorAll("[data-start]").forEach(b => b.addEventListener("click", () => open(parseInt(b.dataset.start, 10))));
  document.querySelectorAll(".tl-item[data-day]").forEach(li => {
    li.addEventListener("click", () => open(parseInt(li.dataset.day, 10)));
    li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(parseInt(li.dataset.day, 10)); } });
  });
}

function renderReview(n, entry) {
  const d = journey.days[n - 1];
  const reflections = (entry.reflect || []).filter(Boolean);
  view(`
    <button class="back-link" type="button" id="backToCourse"><i class="bi bi-chevron-left"></i>Back to course</button>
    <div class="card review">
      <span class="badge badge-success">Day ${n} · Completed</span>
      <h2>${escapeHtml(d.theme)}</h2>
      <p class="step-idea">${escapeHtml(d.idea)}</p>
      ${reflections.length ? `<h4 class="mini-label">Your reflections</h4>${reflections.map(r => `<blockquote>${escapeHtml(r)}</blockquote>`).join("")}` : ""}
      ${entry.commitment ? `<h4 class="mini-label">You committed to</h4><p>${escapeHtml(entry.commitment)}</p>` : ""}
      ${entry.activityTitle ? `<h4 class="mini-label">Activity</h4><p><i class="bi bi-check-circle-fill" style="color:var(--success);"></i> ${escapeHtml(entry.activityTitle)}</p>` : ""}
      ${entry.challenge ? `<h4 class="mini-label">Your 24-hour challenge</h4><p>${escapeHtml(entry.challenge)}</p>` : ""}
      ${entry.practiceNote ? `<h4 class="mini-label">During the practice I noticed</h4><p>${escapeHtml(entry.practiceNote)}</p>` : ""}
      ${entry.evening ? `<h4 class="mini-label">${escapeHtml(d.evening || "Evening reflection")}</h4><blockquote>${escapeHtml(entry.evening)}</blockquote>` : ""}
      ${(entry.review || []).filter(r => r.answer).map(r => `<h4 class="mini-label">${escapeHtml(r.title)}</h4><p>${escapeHtml(r.answer)}</p>`).join("")}
      ${entry.notice ? `<h4 class="mini-label">You noticed</h4><p>${escapeHtml(entry.notice)}${entry.noticeText ? ` — ${escapeHtml(entry.noticeText)}` : ""}</p>` : ""}
    </div>`);
  $("backToCourse").addEventListener("click", render);
}

function startModule(n) {
  const d = journey.days[n - 1];
  // Each life area has one activity per day (js/activities-data.js).
  const activity = getActivity(journey.area, n);
  const prevActivity = n > 1 ? getActivity(journey.area, n - 1) : null;
  $("journeyContainer").innerHTML = `<div id="playerRoot"></div>`;
  window.scrollTo({ top: 0 });
  mountPlayer($("playerRoot"), {
    kicker: `${journey.title} · Day ${n} of 7`,
    title: d.theme,
    idea: d.idea,
    reflect: d.reflect,
    practice: d.practice,
    action: d.action,
    notice: { type: "options", question: "How did today land?", options: NOTICE_OPTIONS },
    ...(d.evening ? {
      video: d.video || "",
      question: d.question,
      practiceNotice: true,
      tool: d.tool,
      evening: d.evening,
      ...(n === 1 && journey.before ? { before: journey.before, quote: journey.quote } : {}),
      ...(n === JOURNEY_MODULES && journey.review ? { review: journey.review } : {})
    } : {}),
    activity,
    yesterday: prevActivity && prevActivity.challenge ? prevActivity.challenge.text : "",
    affirm: {
      status: () => affirmationStatus(userData),
      onSaid: () => recordAffirmations(currentUser.uid, userData)
    }
  }, {
    draftKey: `astitva_draft_${currentUser.uid}_${journey.slug}_${n}`,
    onExit: render,
    onComplete: async (payload) => {
      const state = getState();
      const days = { ...(state.days || {}) };
      days[n] = { ...payload, completed: true, completedAt: new Date().toISOString() };
      const streak = nextStreak(userData.streak);
      const extra = { streak };
      // Day 7 "Share your experience": keep it as a testimonial the admin can choose to publish.
      const share = payload.activity && payload.activity.share;
      if (share && (share.text || "").trim()) {
        extra.testimonials = arrayUnion({
          day: 7, journey: journey.slug, journeyTitle: journey.title, text: share.text.trim(),
          shareOk: !!share.shareOk, name: currentUser.displayName || ""
        });
      }
      await saveJourneyField({ days }, extra);
      if (n === JOURNEY_MODULES) {
        toast("All seven days done. One last reflection.", "success");
        renderAssessment("post");
        return;
      }
      view(celebrationHtml({
        streak: streak.current,
        title: `Day ${n} complete`,
        nextLine: `Day ${n + 1} — ${journey.days[n].theme} — opens tomorrow.`,
        primaryHref: "dashboard.html", primaryLabel: "Back to My Learning",
        secondaryHref: `journey.html#${journey.slug}`, secondaryLabel: "View course"
      }));
      document.querySelector(`.celebrate a[href="journey.html#${journey.slug}"]`).addEventListener("click", (e) => { e.preventDefault(); render(); });
    }
  });
}

// ---------------- Completion ----------------
function renderCompletion(state) {
  const rec = RECOMMENDATIONS[journey.slug];
  const days = state.days || {};
  const completedCount = Object.values(days).filter(d => d.completed).length;
  const practices = Object.values(days).filter(d => d.practiceDone).length;
  const reflectionSnippets = [];
  Object.keys(days).forEach(k => (days[k].reflect || []).forEach(r => { if (r) reflectionSnippets.push(r); }));

  let shiftLine = "You showed up for this — and that consistency is rarer than it feels from the inside.";
  if (state.preAssessment && state.postAssessment) {
    const diff = state.postAssessment.avg - state.preAssessment.avg;
    if (diff > 0.3) shiftLine = "Compared to where you started, something has genuinely moved — even if it's still a work in progress.";
    else if (diff < -0.3) shiftLine = "Some weeks stir things up before they settle. That's not a step backward — it's part of the process.";
    else shiftLine = "Your reflection sits close to where you started — and you understand it more clearly now than you did on Day 1.";
  }
  const enrolled = access.admin || userData.enrolled;

  view(`
    <div class="celebrate" style="padding-top:10px;">
      <div class="celebrate-flame done"><i class="bi bi-trophy-fill"></i></div>
      <span class="course-area" style="justify-content:center;"><i class="bi ${area.icon}"></i>${escapeHtml(journey.title)} · Complete</span>
      <h1>Something has shifted.</h1>
      <p class="lede center">Take a moment to notice it.</p>
    </div>

    <div class="stat-row">
      <div><strong>${completedCount}/7</strong><span>Modules</span></div>
      <div><strong>${practices}</strong><span>Practices</span></div>
      <div><strong>${reflectionSnippets.length}</strong><span>Reflections</span></div>
    </div>

    <div class="card" style="margin-bottom:16px;">
      <h4 class="mini-label">What has shifted</h4>
      <p style="margin:0;">${escapeHtml(shiftLine)}</p>
    </div>
    ${(() => {
      const rv = ((days[JOURNEY_MODULES] || {}).review || []).filter(r => r.answer);
      return rv.length ? `
    <div class="card" style="margin-bottom:16px;">
      <h4 class="mini-label">${escapeHtml(rv[rv.length - 1].title)}</h4>
      <blockquote>${escapeHtml(rv[rv.length - 1].answer)}</blockquote>
    </div>` : "";
    })()}
    ${reflectionSnippets.length ? `
    <div class="card" style="margin-bottom:16px;">
      <h4 class="mini-label">In your own words</h4>
      ${reflectionSnippets.slice(0, 3).map(r => `<blockquote>${escapeHtml(r)}</blockquote>`).join("")}
    </div>` : ""}

    <div class="unlock-card">
      <i class="bi bi-unlock-fill"></i>
      <div>
        <strong>${enrolled ? "Continue your 21-Day Alignment Journey" : "The 21-Day Alignment Journey is now unlocked"}</strong>
        <span>${enrolled ? "Pick up where you left off." : "All four life areas, brought together — one module a day for 21 days."}</span>
      </div>
      <a href="challenge.html" class="btn btn-white">${enrolled ? "Continue" : "See the 21 days"}</a>
    </div>

    ${rec && rec.slug ? `
      <div class="card center" style="padding:26px;margin-top:16px;">
        <h4 class="mini-label">Or another 7-day journey</h4>
        <p>${escapeHtml(rec.text)}</p>
        <a href="journey.html#${rec.slug}" class="btn btn-outline">See that journey</a>
      </div>` : ""}

    <div class="center" style="margin-top:24px;"><a href="dashboard.html" class="btn btn-ghost">Back to My Learning</a></div>
  `);
}
