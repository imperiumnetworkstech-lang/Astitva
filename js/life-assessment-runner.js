// ===================== The ASTITVA Life Assessment — runner =====================
import { db, doc, getDoc, setDoc, updateDoc, serverTimestamp } from "./firebase-config.js";
import { watchAuth } from "./auth.js";
import { toast, PENDING_ASSESSMENT_KEY } from "./main.js";
import { PILLARS, scoreBand } from "./life-assessment-data.js";
import { getJourneysByArea } from "./journeys-data.js";

const $ = (id) => document.getElementById(id);
let currentUser = null;
let step = 0; // 0 = intro, 1-5 = pillars, 6 = results
const answers = {}; // { pillarSlug: [10 numbers] }

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}

watchAuth((user) => { currentUser = user; });

render();

function render() {
  if (step === 0) return renderIntro();
  if (step >= 1 && step <= PILLARS.length) return renderPillar(step - 1);
  return renderResults();
}

function renderIntro() {
  $("assessContainer").innerHTML = `
    <div class="center" style="margin-bottom:10px;">
      <span class="eyebrow" style="justify-content:center;">The ASTITVA Life Assessment</span>
      <h1>The Five Pillars of Conscious Living</h1>
      <p class="lede center">Discover where you stand today — and where you are meant to be.</p>
    </div>
    <div class="callout" style="margin:26px 0;">
      <p>This is not a quiz. It is a mirror. Drawing on decades of research in psychology and human development, it measures your current state across five foundational areas of a conscious, meaningful life. Your scores are not judgements — they are your starting point.</p>
    </div>
    <div class="grid grid-2" style="margin-bottom:30px;">
      ${PILLARS.map(p => `
        <div class="card">
          <div class="icon"><i class="bi ${p.icon}"></i></div>
          <span class="eyebrow">${p.number}</span>
          <h3 style="font-size:1.1rem;">${escapeHtml(p.title)}</h3>
          <p style="font-size:.88rem;">${escapeHtml(p.subtitle)}</p>
        </div>`).join("")}
    </div>
    <div class="callout" style="margin-bottom:30px;">
      <p><strong>How it works:</strong> for each statement, score yourself honestly from 1 to 10 — 1–3 rarely true, 4–6 sometimes true, 7–9 often true, 10 completely true. Be honest. No one is judging you. This is your mirror, not your report card.</p>
    </div>
    <div class="center"><button class="btn btn-primary" id="beginAssessBtn" type="button">Begin the Assessment</button></div>
  `;
  $("beginAssessBtn").addEventListener("click", () => { step = 1; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
}

function renderPillar(index) {
  const p = PILLARS[index];
  const saved = answers[p.slug] || [];
  $("assessContainer").innerHTML = `
    <div style="margin-bottom:20px;">
      <span class="eyebrow">Pillar ${index + 1} of ${PILLARS.length} · ${escapeHtml(p.title)}</span>
      <h1 style="font-size:1.7rem;">${escapeHtml(p.subtitle)}</h1>
      <p class="form-hint">Areas covered: ${escapeHtml(p.areas)}</p>
    </div>
    <form id="pillarForm" class="card">
      ${p.statements.map((s, i) => `
        <div class="modal-section" style="margin-bottom:24px;">
          <p style="font-weight:600;margin-bottom:8px;">${i + 1}. ${escapeHtml(s)}</p>
          <div class="radio-scale">
            ${[1,2,3,4,5,6,7,8,9,10].map(v => `
              <div class="radio-opt" style="min-width:38px;flex:none;">
                <input type="radio" name="s${i}" id="p${index}s${i}v${v}" value="${v}" ${saved[i] === v ? "checked" : ""}>
                <label for="p${index}s${i}v${v}" style="padding:10px 4px;">${v}</label>
              </div>`).join("")}
          </div>
          <div style="display:flex;justify-content:space-between;font-size:.72rem;color:var(--ink-faint);margin-top:4px;"><span>Rarely true</span><span>Completely true</span></div>
        </div>`).join("")}
      <div style="display:flex;gap:12px;">
        ${index > 0 ? `<button type="button" class="btn btn-outline" id="pillarBackBtn">Back</button>` : ""}
        <button type="submit" class="btn btn-primary btn-block" id="pillarNextBtn">
          <span class="btn-label">${index === PILLARS.length - 1 ? "See My Results" : "Next Pillar"}</span>
        </button>
      </div>
    </form>
  `;
  if (index > 0) $("pillarBackBtn").addEventListener("click", () => { step -= 1; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  $("pillarForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const vals = [];
    for (let i = 0; i < p.statements.length; i++) {
      const checked = document.querySelector(`input[name="s${i}"]:checked`);
      if (!checked) { toast("Please score every statement — even a rough honest guess is fine.", "error"); return; }
      vals.push(parseInt(checked.value, 10));
    }
    answers[p.slug] = vals;
    step += 1;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

async function renderResults() {
  const pillarScores = PILLARS.map(p => {
    const vals = answers[p.slug] || [];
    const sum = vals.reduce((a, b) => a + b, 0);
    const pct = Math.round((sum / (p.statements.length * 10)) * 100);
    return { ...p, pct, band: scoreBand(pct) };
  });
  const overall = Math.round(pillarScores.reduce((a, p) => a + p.pct, 0) / pillarScores.length);
  const lowest = [...pillarScores].sort((a, b) => a.pct - b.pct)[0];
  const firstJourney = getJourneysByArea(lowest.lifeArea)[0];

  const scores = Object.fromEntries(pillarScores.map(p => [p.slug, p.pct]));
  if (currentUser) {
    try {
      await updateDoc(doc(db, "users", currentUser.uid), {
        lifeAssessment: { scores, overall, completedAt: serverTimestamp() }
      });
    } catch (e) { /* non-fatal — results still shown */ }
  } else {
    // Logged out: keep the result in this browser so main.js can save it to
    // the account as soon as they sign up or log in.
    try {
      localStorage.setItem(PENDING_ASSESSMENT_KEY, JSON.stringify({ scores, overall }));
    } catch (e) { /* storage unavailable — results are still shown */ }
  }

  $("assessContainer").innerHTML = `
    <div class="center" style="margin-bottom:24px;">
      <span class="eyebrow" style="justify-content:center;">Your Results</span>
      <h1>A complete picture of where you stand today</h1>
    </div>

    <div class="card center" style="padding:36px;margin-bottom:24px;">
      <div class="form-hint">Your Overall Conscious Living Score</div>
      <div style="font-family:'Montserrat',sans-serif;font-weight:800;font-size:3rem;color:var(--terracotta);">${overall}%</div>
    </div>

    <div class="card" style="margin-bottom:24px;">
      <h3 style="font-size:1.05rem;margin-bottom:16px;">Your Pillar Breakdown</h3>
      ${pillarScores.map(p => `
        <div style="margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;font-size:.88rem;margin-bottom:6px;">
            <strong>${p.icon ? `<i class="bi ${p.icon} icon-inline"></i>` : ""}${escapeHtml(p.title)}</strong>
            <span style="color:var(--ink-faint);">${p.pct}% · ${p.band.label}</span>
          </div>
          <div class="seats-bar"><div class="seats-bar-fill" style="width:${p.pct}%;"></div></div>
        </div>`).join("")}
    </div>

    <div class="callout" style="margin-bottom:24px;">
      <p><strong>Your assessment is a starting point.</strong> Your scores show you where you are — not where you will be. Low scores are not failures — they're simply areas that haven't yet received the attention they deserve.</p>
    </div>

    <div class="card center" style="padding:32px;">
      <span class="eyebrow" style="justify-content:center;">Where To Begin</span>
      <p style="font-size:1.02rem;color:var(--ink);">Right now, <strong>${escapeHtml(lowest.title)}</strong> looks like your greatest room to grow. ${firstJourney ? `A good place to start:` : ""}</p>
      ${firstJourney ? `
        <h3 style="margin:12px 0;">${escapeHtml(firstJourney.title)}</h3>
        <a href="${currentUser ? `journey.html#${firstJourney.slug}` : "login.html#signup"}" class="btn btn-primary">${currentUser ? "Begin This Journey" : "Start Free to Begin"}</a>
      ` : `<a href="journeys.html" class="btn btn-primary">Explore Journeys</a>`}
    </div>

    ${!currentUser ? `<p class="form-hint center" style="margin-top:16px;">Create a free account to save these results and track how they change over time.</p>` : ""}

    <div class="center" style="margin-top:26px;">
      <a href="journeys.html" class="btn btn-ghost">Explore All Journeys</a>
    </div>
  `;
}
