// ===================== Digital Life Reset Assessment =====================
// Five pillars scored on Day 1 and again on Day 21, the screen week, and the 30-day plan.
// Kept only in this browser (see js/reset-shared.js).
import { toast } from "./main.js";
import { DAYS } from "./reset-data.js";
import { RESET_PILLARS as PILLARS, bandOf, ACTIVITIES, PLAN } from "./reset-assessment-data.js";
import { KEYS, load, save, esc, copyText, resetTabs, pillarFlower } from "./reset-shared.js";

const root = document.getElementById("resetRoot");
// day1/day21: { pillar: [10 scores] }, words: { pillar: sentence }, week: { activity: hours }, plan: [text]
const S = load(KEYS.assessment, { day1: {}, day21: {}, words: {}, week: {}, move: "", moveTo: "", plan: [] });
let warned = false;
function keep() {
  if (save(KEYS.assessment, S) || warned) return;
  warned = true;
  toast("This browser isn't letting us save. Your scores will be lost when you close the page.", "error");
}

const ROUND = { day1: "Day 1", day21: "Day 21" };
const TITLES = PILLARS.map(p => p.title);
const full = (round, p) => PILLARS[p] && (S[round][PILLARS[p].slug] || []).filter(Boolean).length === 10;
const complete = (round) => PILLARS.every((p, i) => full(round, i));
const started = (round) => PILLARS.some(p => (S[round][p.slug] || []).some(Boolean));
const scoreOf = (round, i) => (S[round][PILLARS[i].slug] || []).reduce((a, b) => a + (b || 0), 0); // ten scores out of 10 = out of 100
const average = (list) => Math.round(list.reduce((a, b) => a + b, 0) / list.length);
const signed = (n) => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0";

function show() {
  const m = /^#(day1|day21)-([1-5])$/.exec(location.hash);
  if (m && (m[1] === "day1" || complete("day1"))) return renderPillar(m[1], Number(m[2]) - 1);
  if (location.hash === "#results" && complete("day1")) return renderResults();
  renderIntro();
}
window.addEventListener("hashchange", () => { show(); window.scrollTo({ top: 0, behavior: "instant" }); });
const resume = (round) => `#${round}-${Math.max(0, PILLARS.findIndex((p, i) => !full(round, i))) + 1}`;

// ---------------- Start ----------------
function renderIntro() {
  const again = complete("day1");
  root.innerHTML = `
    ${resetTabs("reset-assessment.html")}
    <section class="la-hero"><div class="container la-split">
      <div>
        <h1>The Digital Life Reset Assessment</h1>
        <p class="lede">Discover where your attention goes today, and where to begin.</p>
        <div class="rs-actions">
          ${again
            ? `<a class="btn btn-lg" href="#results">See my results</a>${complete("day21") ? "" : `<a class="btn btn-lg" href="${resume("day21")}">${started("day21") ? "Continue Day 21" : "Score Day 21"}</a>`}`
            : `<a class="btn btn-lg" href="${resume("day1")}">${started("day1") ? "Continue Day 1" : "Score Day 1"}</a>`}
        </div>
        <p class="la-facts">50 short statements · 5 pillars · saved only on this device</p>
      </div>
      ${pillarFlower(TITLES, { label: `A flower with five petals: ${TITLES.join(", ")}` })}
    </div></section>
    <section class="section"><div class="container">
      <div class="la-mirror">
        <h2>This is not a test, and it is not against technology. It is a mirror.</h2>
        <div><p>Technology can be wonderful. This assessment simply asks whether you are using it, or whether its habits are using you.</p>
        <p style="margin-top:14px;">Answer about how things actually are, not how you would like them to be. Nothing is compared with anyone. After the 21 days, you score again and see what you changed.</p></div>
      </div>
      <ul class="la-pillars">${PILLARS.map((p, i) => `
        <li><i class="bi ${["bi-bullseye", "bi-arrow-repeat", "bi-people", "bi-lightbulb", "bi-shield-check"][i]}"></i><h3>${esc(p.title)}</h3><p><strong>${esc(p.question)}</strong></p><p>${esc(p.areas.join(", "))}</p></li>`).join("")}</ul>
      <p class="rs-note">Nothing here is a diagnosis. If your screen use feels out of control or is affecting your health, work or relationships, please talk to your doctor or a qualified professional.</p>
    </div></section>`;
}

// ---------------- One pillar ----------------
function renderPillar(round, index) {
  const p = PILLARS[index], mine = S[round][p.slug] = S[round][p.slug] || [];
  root.innerHTML = `
    ${resetTabs("")}
    <div class="la-ask"><div class="container la-ask-in">
      <aside class="la-side">
        ${pillarFlower(TITLES, { cls: i => i < index ? "done" : i === index ? "now" : "off", grow: i => i <= index ? 1 : .001, label: `Pillar ${index + 1} of 5` })}
        <div>
          <p class="la-count">${ROUND[round]}, pillar ${index + 1} of 5</p>
          <h1>${esc(p.title)}</h1>
          <p class="la-q">${esc(p.question)}</p>
          <p class="la-areas">${esc(p.areas.join(", "))}</p>
          <div class="progress-line"><div id="bar"></div></div>
          <p class="la-left" id="left" aria-live="polite"></p>
        </div>
      </aside>
      <form id="pillarForm" class="la-form" novalidate>
        ${p.statements.map((s, i) => `
          <fieldset><legend>${esc(s)}</legend>
            <div class="la-scale10">${Array.from({ length: 10 }, (_, k) => k + 1).map(v => `<input type="radio" name="s${i}" id="s${i}v${v}" value="${v}" ${mine[i] === v ? "checked" : ""}><label for="s${i}v${v}">${v}</label>`).join("")}</div>
            <div class="scale-ends"><span>Rarely true</span><span>Completely true</span></div>
          </fieldset>`).join("")}
        <div class="form-group rs-words"><label for="words">What this pillar tells me, in one honest sentence (optional)</label><input type="text" id="words" value="${esc(S.words[p.slug] || "")}"></div>
        <details class="rs-more"><summary>The research behind these statements</summary>
          <p>${esc(p.research)}</p><ol>${p.basis.map(b => `<li>${esc(b)}</li>`).join("")}</ol>
          <p>These are guides for reflection, not clinical diagnoses.</p></details>
        <div class="la-nav">
          <button type="button" class="btn btn-ghost" id="back">Back</button>
          <button type="submit" class="btn btn-lg">${index === 4 ? "See my results" : `Next: ${esc(PILLARS[index + 1].title)}`}</button>
        </div>
      </form>
    </div></div>`;
  const count = () => {
    const n = mine.filter(Boolean).length;
    document.getElementById("bar").style.width = `${n * 10}%`;
    document.getElementById("left").textContent = `${n} of 10 answered`;
  };
  count();
  const form = document.getElementById("pillarForm");
  form.addEventListener("change", (e) => { if (e.target.type === "radio") { mine[Number(e.target.name.slice(1))] = Number(e.target.value); keep(); count(); } });
  document.getElementById("words").addEventListener("input", (e) => { S.words[p.slug] = e.target.value; keep(); });
  document.getElementById("back").addEventListener("click", () => { location.hash = index ? `${round}-${index}` : ""; });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const missing = p.statements.findIndex((s, i) => !mine[i]);
    if (missing >= 0) {
      toast("Please score every statement. An honest guess is fine.", "error");
      const first = document.getElementById(`s${missing}v1`);
      first.closest("fieldset").scrollIntoView({ behavior: "smooth", block: "center" });
      first.focus({ preventScroll: true });
      return;
    }
    location.hash = index < 4 ? `${round}-${index + 2}` : complete(round) ? "results" : resume(round).slice(1);
  });
}

// ---------------- Results ----------------
function results() {
  const day1 = PILLARS.map((p, i) => scoreOf("day1", i)), day21 = complete("day21") ? PILLARS.map((p, i) => scoreOf("day21", i)) : null;
  return { day1, day21, first: average(day1), last: day21 && average(day21), lowest: day1.indexOf(Math.min(...day1)), strongest: day1.indexOf(Math.max(...day1)) };
}

function renderResults() {
  const r = results(), now = r.day21 || r.day1, focus = PILLARS[r.lowest], band = bandOf(r.day21 ? r.last : r.first);
  root.innerHTML = `
    ${resetTabs("reset-assessment.html")}
    <section class="la-hero"><div class="container la-split">
      <div>
        <p class="la-overall"><strong>${r.day21 ? r.last : r.first}%</strong><span>${r.day21 ? `Day 21 overall. Day 1 was ${r.first}%, a change of ${signed(r.last - r.first)}.` : "Your overall score on Day 1"}</span></p>
        <h1>${r.day21 ? "How far you have come" : "Where you stand today"}</h1>
        <p class="lede"><strong>${band.label}.</strong> ${band.overall}</p>
        ${r.day21 ? `<p class="la-facts">The dashed petals show where you were on Day 1.</p>` : `<a class="btn btn-lg" href="${resume("day21")}">${started("day21") ? "Continue Day 21" : "Score Day 21"}</a><p class="la-facts">Come back to this after your 21 days.</p>`}
      </div>
      ${pillarFlower(TITLES, {
        grow: i => Math.max(now[i], 1) / 100, was: i => r.day21 ? r.day1[i] / 100 : null, cls: i => !r.day21 && i === r.lowest ? "low" : "",
        sub: i => `${now[i]}%`,
        label: `Your scores: ${PILLARS.map((p, i) => `${p.title} ${r.day1[i]}%${r.day21 ? ` on Day 1, ${r.day21[i]}% on Day 21` : ""}`).join("; ")}`
      })}
    </div></section>
    <section class="section"><div class="container la-results">
      <div>
        <h2>Your five pillars</h2>
        <ul class="la-bars">${PILLARS.map((p, i) => `
          <li><div><strong>${p.title}</strong><span>${bandOf(now[i]).label}</span><b>${r.day21 ? `${r.day1[i]}% to ${r.day21[i]}% (${signed(r.day21[i] - r.day1[i])})` : `${r.day1[i]}%`}</b></div>
            <div class="progress-line"><div class="${!r.day21 && i === r.lowest ? "low" : ""}" style="width:${now[i]}%"></div></div>
            <p>${bandOf(now[i]).pillar}${(S.words[p.slug] || "").trim() ? ` <em>${esc(S.words[p.slug])}</em>` : ""}</p></li>`).join("")}</ul>
        <p class="rs-links"><a href="#day1-1">Change my Day 1 scores</a>${r.day21 ? `<a href="#day21-1">Change my Day 21 scores</a>` : ""}</p>
      </div>
      <div class="rs-focus">
        <h2>Your first focus: ${focus.title}</h2>
        <p>Your strongest pillar on Day 1 was ${PILLARS[r.strongest].title}. Low scores are not failures. They are areas that have not yet had your attention.</p>
        <p>In the 21 days, begin with:</p>
        <ul>${focus.days.map(n => `<li><a href="reset.html#day-${n}">Day ${n}, ${esc(DAYS[n - 1].title)}</a></li>`).join("")}</ul>
        <a class="btn" href="reset.html#day-${focus.days[0]}">Go to Day ${focus.days[0]}</a>
      </div>
    </div></section>
    <section class="section tint"><div class="container rs-week">
      <div>
        <h2>My screen week</h2>
        <p>Your own numbers, in hours on a typical day. Use your phone's screen-time page, or an honest guess.</p>
        <div class="rs-hours">${ACTIVITIES.map((a, i) => `<label for="w${i}">${a}</label><input type="number" id="w${i}" data-act="${a}" min="0" max="24" step="0.25" inputmode="decimal" value="${esc(S.week[a] ?? "")}"><output data-days="${a}"></output>`).join("")}</div>
      </div>
      <div>
        <div class="rs-say" id="weekTotal" aria-live="polite"></div>
        <h3>The time swap</h3>
        <div class="form-group"><label for="move">Hours a day I would like to move from screens to something real</label><input type="number" id="move" min="0" max="24" step="0.25" inputmode="decimal" value="${esc(S.move)}"></div>
        <div class="form-group"><label for="moveTo">What I will do with this time</label><input type="text" id="moveTo" value="${esc(S.moveTo)}"></div>
        <div class="rs-say" id="swap" aria-live="polite"></div>
        <p class="rs-note">Technology is not the enemy. Essential communication, work, accessibility and safety tools stay.</p>
      </div>
    </div></section>
    <section class="section"><div class="container">
      <div class="la-mirror" style="margin-bottom:28px;"><h2>My 30-day life promise</h2><p>Fill this in after your 21 days. It is yours alone.</p></div>
      <div class="rs-plan">${PLAN.map((q, i) => `<div class="form-group"><label for="p${i}">${esc(q)}</label><textarea id="p${i}" data-plan="${i}" rows="2">${esc(S.plan[i] || "")}</textarea></div>`).join("")}</div>
      <div class="rs-actions"><button type="button" class="btn" id="copy">Copy my results</button><a class="btn" href="expert.html">Talk to Murti about them</a></div>
      <textarea id="copyBox" class="rs-copybox" readonly hidden aria-label="My results as text"></textarea>
    </div></section>`;
  paintWeek();
  root.addEventListener("input", onResultsInput);
  document.getElementById("copy").addEventListener("click", (e) => copyText(resultsText(), e.target, document.getElementById("copyBox")));
}

const hours = (v) => Math.min(24, Math.max(0, parseFloat(v) || 0));
const nice = (n) => Math.round(n).toLocaleString("en-GB");
const wakingDays = (h) => Math.round(h * 365 / 16 * 10) / 10; // a waking day counted as 16 hours
function onResultsInput(e) {
  const { act, plan } = e.target.dataset;
  if (act) S.week[act] = e.target.value;
  else if (plan) S.plan[plan] = e.target.value;
  else if (e.target.id === "move" || e.target.id === "moveTo") S[e.target.id] = e.target.value;
  else return;
  keep();
  if (!plan) paintWeek();
}
function weekText() {
  const total = ACTIVITIES.reduce((sum, a) => sum + hours(S.week[a]), 0);
  if (!total) return ["Enter your hours to see your year", ""];
  return [`${total} hours a day is ${nice(total * 365)} hours a year, or ${wakingDays(total)} waking days`, total > 16
    ? "That is more than a waking day. Some activities overlap, which is fine. Use your best estimate."
    : `Of a 16-hour waking day, ${Math.round(total / 16 * 100)}% is on a screen. Part of that may be work or learning you value.`];
}
function swapText() {
  const h = hours(S.move);
  return h ? [`That is ${nice(h * 365)} hours a year`, `The same as ${nice(h * 365)} one-hour walks, or ${nice(h * 730)} proper conversations of 30 minutes.`] : ["Enter a number to see what it becomes", ""];
}
function paintWeek() {
  const fill = (id, [title, text]) => { document.getElementById(id).innerHTML = `<strong>${esc(title)}</strong><span>${esc(text)}</span>`; };
  root.querySelectorAll("[data-days]").forEach(o => { const h = hours(S.week[o.dataset.days]); o.textContent = h ? `${wakingDays(h)} waking days a year` : ""; });
  fill("weekTotal", weekText());
  fill("swap", swapText());
}
function resultsText() {
  const r = results(), lines = ["MY DIGITAL LIFE RESET ASSESSMENT", "", `Overall: ${r.first}% on Day 1${r.day21 ? `, ${r.last}% on Day 21` : ""}`];
  PILLARS.forEach((p, i) => lines.push(`${p.title}: ${r.day1[i]}%${r.day21 ? ` to ${r.day21[i]}%` : ""}${S.words[p.slug] ? `. ${S.words[p.slug]}` : ""}`));
  lines.push(`First focus: ${PILLARS[r.lowest].title}`);
  if (ACTIVITIES.some(a => hours(S.week[a]))) lines.push("", "My screen week", `${weekText()[0]}.`);
  if (hours(S.move)) lines.push(`I would like to move ${hours(S.move)} hours a day to something real${S.moveTo ? `: ${S.moveTo}` : "."}`);
  if (S.plan.some(x => x && x.trim())) lines.push("", "My 30-day life promise", ...PLAN.map((q, i) => (S.plan[i] || "").trim() ? `${q} ${S.plan[i]}` : "").filter(Boolean));
  return [...lines, "", "My attention is valuable. My time is part of my life. I choose how I use both."].join("\n");
}

show();
