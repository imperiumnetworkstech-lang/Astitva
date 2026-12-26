// ===================== The ASTITVA Life Assessment — runner =====================
import { call } from "./api.js";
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

watchAuth((user) => { currentUser = user; }, () => {});

function render() {
  if (step === 0) return renderIntro();
  if (step >= 1 && step <= PILLARS.length) return renderPillar(step - 1);
  return renderResults();
}

// ---------------- The five-petal flower ----------------
// One petal per pillar, clockwise from the top. grow(i) = petal length 0-1, cls(i) = its colour.
const PETAL = "M0 0C-66-44-60-134 0-190C60-134 66-44 0 0Z";
function flower({ grow = () => 1, cls = () => "", sub = null, label }) {
  const parts = PILLARS.map((p, i) => {
    const turn = i * 72, a = turn * Math.PI / 180;
    const x = Math.round(Math.sin(a) * 212), y = Math.round(-Math.cos(a) * 212);
    const side = Math.abs(x) < 5 ? "middle" : i === 1 || i === 4 ? (x > 0 ? "start" : "end") : "middle";
    const ty = i === 0 ? y - (sub ? 22 : 0) : i === 2 || i === 3 ? y + 14 : y;
    const tx = side === "start" ? x - 14 : side === "end" ? x + 14 : x;
    return {
      petals: `<path class="fp-ghost" d="${PETAL}" transform="rotate(${turn})"/><path class="fp ${cls(i)}" d="${PETAL}" transform="rotate(${turn}) scale(${grow(i)})"/>`,
      text: `<text x="${tx}" y="${ty}" text-anchor="${side}" class="${cls(i)}">${escapeHtml(p.title)}${sub ? `<tspan class="fp-num" x="${tx}" dy="30">${sub(i)}</tspan>` : ""}</text>`
    };
  });
  return `<svg class="flower" viewBox="-335 -262 670 510" role="img" aria-label="${escapeHtml(label)}">
    ${parts.map(p => p.petals).join("")}<circle class="fp-core" r="15"/>${parts.map(p => p.text).join("")}</svg>`;
}
const goTo = (n) => { step = n; render(); window.scrollTo({ top: 0, behavior: "instant" }); };

function renderIntro() {
  $("assessContainer").innerHTML = `
    <section class="la-hero">
      <div class="container la-split">
        <div>
          <h1>The Five Pillars of Conscious Living</h1>
          <p class="lede">Discover where you stand today, and where you are meant to be.</p>
          <button class="btn btn-lg" data-begin type="button">Begin the Assessment</button>
          <p class="la-facts">50 short statements · 5 pillars · Free</p>
        </div>
        ${flower({ label: "A flower with five petals: Identity, The Mind, Relationships, Purpose and Living" })}
      </div>
    </section>
    <section class="section">
      <div class="container">
        <div class="la-mirror">
          <h2>This is not a quiz. It is a mirror.</h2>
          <p>Drawing on decades of research in psychology and human development, it measures your current state across five foundational areas of a conscious, meaningful life. Your scores are not judgements. They are your starting point.</p>
        </div>
        <ul class="la-pillars">
          ${PILLARS.map(p => {
            const [, question] = p.subtitle.split(" — ");
            return `<li><i class="bi ${p.icon}"></i><h3>${escapeHtml(p.title)}</h3><p><strong>${escapeHtml(question)}</strong></p><p>${escapeHtml(p.areas.split(" · ").join(", "))}</p></li>`;
          }).join("")}
        </ul>
      </div>
    </section>
    <section class="section deep">
      <div class="container">
        <div class="deep-head"><h2>Score each statement from 1 to 10</h2><p>Be honest. No one is judging you. This is your mirror, not your report card.</p></div>
        <svg class="la-scale" viewBox="0 0 1000 178" aria-hidden="true">
          ${Array.from({ length: 10 }, (_, i) => `<path class="p ${i > 8 ? "gold" : ""}" d="${PETAL}" transform="translate(${50 + i * 100} 172) scale(${(.34 + i * .06).toFixed(2)})"/>`).join("")}
        </svg>
        <ol class="la-bands"><li><strong>1–3</strong>Rarely true</li><li><strong>4–6</strong>Sometimes true</li><li><strong>7–9</strong>Often true</li><li><strong>10</strong>Completely true</li></ol>
        <button class="btn btn-lg" data-begin type="button">Begin the Assessment</button>
      </div>
    </section>`;
  document.querySelectorAll("[data-begin]").forEach(b => b.addEventListener("click", () => goTo(1)));
}

function renderPillar(index) {
  const p = PILLARS[index], total = p.statements.length;
  const mine = answers[p.slug] = answers[p.slug] || [];
  const answered = () => mine.filter(Boolean).length;
  const [, question] = p.subtitle.split(" — ");
  $("assessContainer").innerHTML = `
    <div class="la-ask"><div class="container la-ask-in">
      <aside class="la-side">
        ${flower({
          cls: i => i < index ? "done" : i === index ? "now" : "off",
          grow: i => i <= index ? 1 : .001,
          label: `Pillar ${index + 1} of ${PILLARS.length}`
        })}
        <div>
          <p class="la-count">Pillar ${index + 1} of ${PILLARS.length}</p>
          <h1>${escapeHtml(p.title)}</h1>
          <p class="la-q">${escapeHtml(question)}</p>
          <p class="la-areas">${escapeHtml(p.areas.split(" · ").join(", "))}</p>
          <div class="progress-line"><div id="laBar"></div></div>
          <p class="la-left" id="laLeft" aria-live="polite"></p>
        </div>
      </aside>
      <form id="pillarForm" class="la-form" novalidate>
        ${p.statements.map((s, i) => `
          <fieldset>
            <legend>${escapeHtml(s)}</legend>
            <div class="la-scale10">
              ${[1,2,3,4,5,6,7,8,9,10].map(v => `<input type="radio" name="s${i}" id="s${i}v${v}" value="${v}" ${mine[i] === v ? "checked" : ""}><label for="s${i}v${v}">${v}</label>`).join("")}
            </div>
            <div class="scale-ends"><span>Rarely true</span><span>Completely true</span></div>
          </fieldset>`).join("")}
        <div class="la-nav">
          <button type="button" class="btn btn-ghost" id="pillarBackBtn">Back</button>
          <button type="submit" class="btn btn-lg">${index === PILLARS.length - 1 ? "See My Results" : `Next: ${escapeHtml(PILLARS[index + 1].title)}`}</button>
        </div>
      </form>
    </div></div>`;

  const progress = () => {
    $("laBar").style.width = `${answered() / total * 100}%`;
    $("laLeft").textContent = `${answered()} of ${total} answered`;
  };
  progress();
  $("pillarBackBtn").addEventListener("click", () => goTo(step - 1));
  $("pillarForm").addEventListener("change", (e) => { mine[Number(e.target.name.slice(1))] = Number(e.target.value); progress(); });
  $("pillarForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const missing = p.statements.findIndex((s, i) => !mine[i]);
    if (missing >= 0) {
      toast("Please score every statement — even a rough honest guess is fine.", "error");
      $(`s${missing}v1`).closest("fieldset").scrollIntoView({ behavior: "smooth", block: "center" });
      $(`s${missing}v1`).focus({ preventScroll: true });
      return;
    }
    goTo(step + 1);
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
      await call("assessment.save", { scores });
    } catch (e) { /* non-fatal — results still shown */ }
  } else {
    // Logged out: keep the result in this browser so main.js can save it to
    // the account as soon as they sign up or log in.
    try {
      localStorage.setItem(PENDING_ASSESSMENT_KEY, JSON.stringify({ scores, overall }));
    } catch (e) { /* storage unavailable — results are still shown */ }
  }

  $("assessContainer").innerHTML = `
    <section class="la-hero">
      <div class="container la-split">
        <div>
          <p class="la-overall"><strong>${overall}%</strong><span>Your overall conscious living score</span></p>
          <h1>Where you stand today</h1>
          <p class="lede">Your scores show where you are, not where you will be. Low scores are not failures. They are areas that haven't yet had the attention they deserve.</p>
        </div>
        ${flower({
          grow: i => pillarScores[i].pct / 100,
          cls: i => pillarScores[i].slug === lowest.slug ? "low" : "",
          sub: i => `${pillarScores[i].pct}%`,
          label: `Your scores: ${pillarScores.map(p => `${p.title} ${p.pct}%`).join(", ")}`
        })}
      </div>
    </section>
    <section class="section">
      <div class="container la-results">
        <div>
          <h2>Your five pillars</h2>
          <ul class="la-bars">
            ${pillarScores.map(p => `
              <li>
                <div><strong>${escapeHtml(p.title)}</strong><span>${p.band.label}</span><b>${p.pct}%</b></div>
                <div class="progress-line"><div class="${p.slug === lowest.slug ? "low" : ""}" style="width:${p.pct}%;"></div></div>
              </li>`).join("")}
          </ul>
        </div>
        <div class="la-next">
          <img src="asset/area-${lowest.lifeArea}.webp" alt="">
          <div>
            <h2>Where to begin</h2>
            <p>Right now, <strong>${escapeHtml(lowest.title)}</strong> looks like your greatest room to grow.${firstJourney ? ` A good place to start is the 7-day journey <strong>${escapeHtml(firstJourney.title)}</strong>.` : ""}</p>
            ${firstJourney
              ? `<a href="${currentUser ? `journey.html#${firstJourney.slug}` : "login.html#signup"}" class="btn">${currentUser ? "Begin This Journey" : "Start Free to Begin"}</a>`
              : `<a href="journeys.html" class="btn">Explore Journeys</a>`}
            ${!currentUser ? `<p class="la-save">Create a free account to save these results.</p>` : ""}
            <a href="journeys.html" class="btn btn-ghost">Explore All Journeys</a>
          </div>
        </div>
      </div>
    </section>`;
}

render();
