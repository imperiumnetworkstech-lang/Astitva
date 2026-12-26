// ===================== The Digital Life Reset: the 21 days =====================
// reset.html          -> the journey: start, the days, where to begin, staying safe
// reset.html#day-5    -> that day: Read, Do, Carry. Any day can be opened, in any order.
import { toast } from "./main.js";
import { LETTER, EVENING, CHAPTERS, DAYS, ARRIVING, PILLAR_CHECK } from "./reset-data.js";
import { TOOLS, reader, toolsHtml, bookPages, clock } from "./reset-tools.js";
import { KEYS, load, save, forgetEverything, esc, copyText, resetTabs, petals21 } from "./reset-shared.js";

const root = document.getElementById("resetRoot");
const STEPS = ["Read", "Do", "Carry"];
// done: { day: true }, notes/evenings: { day: text }, answers: see reset-tools.js, check: pillar sentences ticked
const S = load(KEYS.course, { done: {}, notes: {}, evenings: {}, answers: {}, check: [], arriving: null });
let ticking = 0, warned = false;

function keep() {
  if (save(KEYS.course, S) || warned) return;
  warned = true;
  toast("This browser isn't letting us save. Your answers will be lost when you close the page.", "error");
}
const doneDays = () => DAYS.filter((d, i) => S.done[i + 1]).length;
const nextDay = () => DAYS.findIndex((d, i) => !S.done[i + 1]) + 1; // 0 when all are done
const dayLink = (n) => `<a href="#day-${n}">Day ${n}, ${esc(DAYS[n - 1].title)}</a>`;

function show() {
  clearInterval(ticking);
  const m = /^#day-(\d+)$/.exec(location.hash), n = m && Number(m[1]);
  if (n >= 1 && n <= DAYS.length) renderDay(n);
  else renderHome();
}
window.addEventListener("hashchange", () => {
  show();
  const target = /^#day-/.test(location.hash) ? null : document.getElementById(location.hash.slice(1));
  target ? target.scrollIntoView() : window.scrollTo({ top: 0, behavior: "instant" });
});

// ---------------- The journey page ----------------
function renderHome() {
  document.title = "The Digital Life Reset | ASTITVA";
  const n = doneDays(), next = nextDay();
  root.innerHTML = `
    ${resetTabs("reset.html")}
    <section class="la-hero"><div class="container la-split">
      <div>
        <h1>The Digital Life Reset</h1>
        <p class="lede">The world is on your screen. Do not forget the world around you.</p>
        <a class="btn btn-lg" href="${next ? `#day-${next}` : "#book"}">${next ? (n ? `Continue with Day ${next}` : "Begin Day 1") : "See what you found"}</a>
        <p class="la-facts">21 days · about 5 minutes a day · saved only on this device</p>
      </div>
      <div class="rs-petals">${petals21(S.done, next)}</div>
    </div></section>
    ${next ? "" : finishHtml()}
    <section class="section"><div class="container">
      <div class="la-mirror">
        <h2>21 days to take your attention back.</h2>
        <p>We can talk to anyone, learn almost anything and create with AI in seconds. This journey is not against technology. It is about the difference between using a tool and being used by its habits. Each day is short, kind and about your own life. Nothing to prove, nobody to compare yourself with.</p>
      </div>
      <ol class="la-pillars rs-how">
        <li><i class="bi bi-book"></i><h3>Read</h3><p>One short idea.</p></li>
        <li><i class="bi bi-hand-index-thumb"></i><h3>Do</h3><p>One small, tap-based experience about your own life.</p></li>
        <li><i class="bi bi-tree"></i><h3>Carry</h3><p>One real-life step away from the screen.</p></li>
      </ol>
    </div></section>
    <section class="section tint" id="days"><div class="container">
      <h2 class="display">Three chapters, one day at a time</h2>
      <p class="lede">Go at your own pace. A day can take a week, and you can open any day you like.</p>
      <div class="rs-chapters">
        ${CHAPTERS.map((name, c) => `
          <div><h3>${esc(name)}</h3><ol start="${c * 7 + 1}">
            ${DAYS.map((d, i) => d.chapter !== c ? "" : `
              <li><a href="#day-${i + 1}" class="${S.done[i + 1] ? "done" : i + 1 === next ? "now" : ""}"><span class="rs-num">${S.done[i + 1] ? '<i class="bi bi-check-lg" aria-hidden="true"></i>' : i + 1}</span><span>${esc(d.title)}${S.done[i + 1] ? '<span class="sr-only">, done</span>' : ""}</span></a></li>`).join("")}
          </ol></div>`).join("")}
      </div>
    </div></section>
    <section class="section" id="begin"><div class="container rs-begin">
      <div id="arriving"></div>
      <div id="check"></div>
    </div></section>
    <section class="section deep"><div class="container rs-pair">
      <div><h2>See what changes</h2><p>Score the five pillars of your digital life on Day 1, then again on Day 21. It is a mirror, not a test.</p><a class="btn" href="reset-assessment.html">Take the Reset Assessment</a></div>
      <div><h2>A gift to keep</h2><p>My Digital Life Blueprint is one calm page with the digital life you want, in your own words, and a promise to sign.</p><a class="btn" href="blueprint.html">Open my Blueprint</a></div>
    </div></section>
    ${safetyHtml()}`;
  renderArriving();
  renderCheck();
  if (!next) {
    const text = document.getElementById("bookText");
    document.getElementById("copyBook").addEventListener("click", (e) => copyText(bookAsText(), e.target, text));
  }
  document.getElementById("forget").addEventListener("click", () => {
    if (!confirm("Clear everything you wrote in the Digital Life Reset, its assessment and your Blueprint on this device? This can't be undone.")) return;
    forgetEverything();
    location.href = "reset.html";
    location.reload();
  });
}

function renderArriving() {
  const box = document.getElementById("arriving"), at = ARRIVING[S.arriving];
  box.innerHTML = `
    <h2>How are you arriving?</h2>
    <div class="rs-list">${ARRIVING.map(([text], i) => `<button type="button" class="rs-chip" data-i="${i}" aria-pressed="${S.arriving === i}">${esc(text)}</button>`).join("")}</div>
    <div aria-live="polite">${at ? `<div class="rs-say"><strong>${esc(at[1])}</strong><ul>${at[2].map(n => `<li>${dayLink(n)}</li>`).join("")}</ul></div>` : ""}</div>`;
  box.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
    const i = Number(b.dataset.i);
    S.arriving = S.arriving === i ? null : i;
    keep();
    renderArriving();
    box.querySelector(`[data-i="${i}"]`).focus({ preventScroll: true });
  }));
}

function checkResult() {
  const counts = PILLAR_CHECK.map(([, , lines]) => lines.filter(l => S.check.includes(l)).length);
  if (!counts.some(Boolean)) return null;
  return { strong: PILLAR_CHECK[counts.indexOf(Math.max(...counts))], build: PILLAR_CHECK[counts.indexOf(Math.min(...counts))], even: new Set(counts).size === 1 };
}
function renderCheck() {
  const box = document.getElementById("check"), r = checkResult();
  box.innerHTML = `
    <h2>Which pillar comes most naturally?</h2>
    <p>Tap the sentences that feel true today. This is not a test. It shows you where to begin.</p>
    ${PILLAR_CHECK.map(([name, what, lines]) => `
      <h3>${esc(name)} <span>${esc(what)}</span></h3>
      <div class="rs-list">${lines.map(l => `<button type="button" class="rs-chip" data-line="${esc(l)}" aria-pressed="${S.check.includes(l)}">${esc(l)}</button>`).join("")}</div>`).join("")}
    <div aria-live="polite">${r ? `<div class="rs-say">${r.even
      ? `<strong>All five feel equally steady right now.</strong><span>Begin with Day 1 and see what you notice.</span>`
      : `<strong>Your strongest right now: ${esc(r.strong[0])}.</strong><span>Build ${esc(r.build[0])} next. ${esc(r.build[3])}</span>`}</div>` : ""}</div>`;
  box.querySelectorAll("[data-line]").forEach(b => b.addEventListener("click", () => {
    const l = b.dataset.line;
    S.check = S.check.includes(l) ? S.check.filter(x => x !== l) : [...S.check, l];
    keep();
    renderCheck();
    [...box.querySelectorAll("[data-line]")].find(x => x.dataset.line === l).focus({ preventScroll: true });
  }));
}

// ---------------- After all 21 days ----------------
function allPages() {
  const r = checkResult();
  return [
    ...(r && !r.even ? [["My pillars", `Strongest: ${r.strong[0]}. Build next: ${r.build[0]}.`]] : []),
    ...DAYS.map((d, i) => [d.title, S.notes[i + 1]]).filter(([, text]) => (text || "").trim()),
    ...bookPages(reader(S.answers)),
    ["Lines I carried", DAYS.map(d => d.carry).join("\n")]
  ];
}
const bookAsText = () => `MY 21 DAYS\nThe Digital Life Reset, ASTITVA\n\n${allPages().map(([t, x]) => `${t}\n${x}`).join("\n\n")}`;
const finishHtml = () => `
  <section class="section" id="book"><div class="container">
    <div class="la-mirror"><h2>You walked it. You made room for your life.</h2><div>
      <p>Here is what you found in 21 days, in your own words. Your gift is ready too: a Blueprint that starts from these answers.</p>
      <div class="rs-actions"><a class="btn" href="blueprint.html">Open my gift</a><button class="btn" type="button" id="copyBook">Copy my book</button></div>
      <textarea id="bookText" class="rs-copybox" readonly hidden aria-label="My book as text"></textarea>
    </div></div>
    <dl class="rs-book">${allPages().map(([t, x]) => `<div><dt>${esc(t)}</dt><dd>${esc(x)}</dd></div>`).join("")}</dl>
  </div></section>`;

// ---------------- Using technology on purpose ----------------
const IDEAS = [
  ["I just need more willpower.", "Environment beats willpower. Change the setting, not yourself."],
  ["Technology is the problem.", "It is a tool. The question is who is in charge."],
  ["If I put my phone down, I will miss out.", "You will usually find you miss very little, and gain a lot."],
  ["Being busy online means being connected.", "Connection is felt in attention, not in notifications."]
];
const safetyHtml = () => `
  <section class="section" id="on-purpose"><div class="container rs-purpose">
    <div><h2>Using technology on purpose</h2>
      <p>This journey is life education, not therapy or medical advice. It is not against technology, social media or AI. It is about choosing how you use them.</p></div>
    <div>
      <details open><summary>Essential tools stay</summary><p>You never need to give up what you rely on. Keep communication, work, study, accessibility, banking and safety tools available. Every experiment here is optional and can be made smaller.</p></details>
      <details><summary>Staying safe</summary><ul>
        <li>When you are outside, keep your phone away and your eyes up, and take care near roads and water.</li>
        <li>Choose movement that suits your body and your health. If unsure, check with your doctor.</li>
        <li>Do not put passwords, health details, money details or other private information into an AI tool.</li>
        <li>If you are caring for someone or on call, keep the tools you need to be reachable.</li></ul></details>
      <details><summary>Our promise to you</summary><ul>
        <li>No examples of other people. Everything is about your own life.</li>
        <li>No streaks and no shaming. The days have no scores, and the assessment is only for you.</li>
        <li>This is life education, not therapy or medical advice.</li>
        <li>Take your time. Everything is optional.</li></ul></details>
      <details><summary>Your answers stay with you</summary><p>Everything you write in the Digital Life Reset, its assessment and your Blueprint stays in this browser, on this device. You don't need an account, and it is never sent to us. That also means it won't appear on your other devices, and clearing your browser's data removes it. Copy your Blueprint if you want to keep it.</p>
        <button type="button" class="btn btn-sm" id="forget">Clear my answers from this device</button></details>
      <details><summary>Old ideas to let go</summary>${IDEAS.map(([old, now]) => `<p><s>“${old}”</s><br>${now}</p>`).join("")}</details>
      <details><summary>When to get support</summary><p>If your screen use feels out of your control, or is affecting your sleep, mood, work or relationships, please talk to your doctor or a qualified professional. If you feel very low or anxious most days, you do not have to manage alone. In the UK, Samaritans are on <a href="tel:116123">116 123</a> (free, 24 hours) and Mind's information line is on <a href="tel:03001233393">0300 123 3393</a>. If you are in immediate danger, call 999.</p></details>
    </div>
  </div></section>`;

// ---------------- One day ----------------
function renderDay(n) {
  const d = DAYS[n - 1], done = !!S.done[n];
  document.title = `Day ${n}: ${d.title} | ASTITVA`;
  root.innerHTML = `
    ${resetTabs("")}
    <div class="la-ask"><div class="container la-ask-in">
      <aside class="la-side">
        <div class="rs-petals small">${petals21(S.done, n)}</div>
        <div>
          <p class="la-count">Day ${n} of 21, ${esc(CHAPTERS[d.chapter])}</p>
          <h1>${esc(d.title)}</h1>
          <p class="la-q">${esc(d.soft)}</p>
          <p class="la-areas">About ${d.minutes} minutes</p>
        </div>
      </aside>
      <div class="rs-day">
        <div class="rs-steps" role="tablist" aria-label="Today's three steps">
          ${STEPS.map((s, i) => `<button type="button" role="tab" id="tab${i}" aria-controls="step${i}" data-step="${i}">${i + 1}. ${s}</button>`).join("")}
        </div>
        <section id="step0" role="tabpanel" aria-labelledby="tab0" tabindex="-1">
          <p class="rs-wonder">${esc(d.wonder)}</p>
          <p class="rs-truth">${esc(d.truth)}</p>
          ${n === 1 ? `<div class="rs-letter">${LETTER.map(p => `<p>${esc(p)}</p>`).join("")}</div>` : ""}
          <button type="button" class="btn btn-lg" data-step="1">Next: Do</button>
        </section>
        <section id="step1" role="tabpanel" aria-labelledby="tab1" tabindex="-1">
          <h2>${esc(d.experience)}</h2>
          <ol class="rs-todo">${d.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
          <div id="tools"></div>
          <button type="button" class="btn btn-lg" data-step="2">Next: Carry</button>
        </section>
        <section id="step2" role="tabpanel" aria-labelledby="tab2" tabindex="-1">
          <h2>Real-life mission</h2>
          <p class="rs-truth">${esc(d.mission)}</p>
          <div class="form-group"><label for="note">My discovery: ${esc(d.ask)}</label><textarea id="note" rows="4">${esc(S.notes[n] || "")}</textarea></div>
          <div class="form-group"><label for="evening">This evening, ask yourself: ${esc(EVENING)}</label><textarea id="evening" rows="3">${esc(S.evenings[n] || "")}</textarea></div>
          <div class="rs-carry"><h3>Take this with you</h3><p>${esc(d.carry)}</p></div>
          <button type="button" class="btn btn-lg" id="finish">${done ? "Mark as not done yet" : "Mark this day complete"}</button>
          <p class="rs-next">${esc(d.next)}</p>
        </section>
        <nav class="rs-daynav" aria-label="Days">
          ${n > 1 ? `<a href="#day-${n - 1}">Day ${n - 1}</a>` : "<span></span>"}<a href="reset.html#days">All 21 days</a>${n < 21 ? `<a href="#day-${n + 1}">Day ${n + 1}</a>` : "<span></span>"}
        </nav>
      </div>
    </div></div>`;

  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const step = (i, move) => {
    tabs.forEach((t, k) => { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; });
    STEPS.forEach((s, k) => { document.getElementById(`step${k}`).hidden = k !== i; });
    if (!move) return;
    root.querySelector(".rs-steps").scrollIntoView({ block: "start", behavior: "instant" });
    if (move === "read") document.getElementById(`step${i}`).focus({ preventScroll: true });
  };
  root.querySelectorAll("[data-step]").forEach(b => b.addEventListener("click", () => step(Number(b.dataset.step), b.role === "tab" ? "tab" : "read")));
  root.querySelector(".rs-steps").addEventListener("keydown", (e) => {
    const to = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!to) return;
    const i = (tabs.indexOf(document.activeElement) + to + 3) % 3;
    step(i, "tab");
    tabs[i].focus({ preventScroll: true });
  });
  step(0);
  wireTools(n);

  document.getElementById("note").addEventListener("input", (e) => { S.notes[n] = e.target.value; keep(); });
  document.getElementById("evening").addEventListener("input", (e) => { S.evenings[n] = e.target.value; keep(); });
  document.getElementById("finish").addEventListener("click", () => {
    if (S.done[n]) { delete S.done[n]; keep(); renderDay(n); step(2); return; }
    S.done[n] = true;
    keep();
    toast(nextDay() ? `Day ${n} complete. ${d.next}` : "All 21 days complete. Your gift is ready.", "success");
    location.hash = nextDay() ? "" : "book";
  });
}

function wireTools(n) {
  const box = document.getElementById("tools"), parts = () => TOOLS[n](reader(S.answers));
  const draw = () => { box.innerHTML = toolsHtml(parts(), S.answers, !!box.querySelector(".rs-more[open]")); };
  // What you type or slide is echoed below it without redrawing, so the keyboard stays put.
  const echo = () => parts().filter(t => t.type === "say").forEach(t => {
    const el = [...box.querySelectorAll("[data-say]")].find(x => x.dataset.say === t.title);
    if (el) el.textContent = t.text();
  });
  draw();
  box.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-chip]"), start = e.target.closest("[data-timer]");
    if (start) return runTimer(start);
    if (!chip) return;
    const { chip: key, value } = chip.dataset, max = Number(chip.dataset.max);
    let picked = reader(S.answers).all(key);
    if (picked.includes(value)) picked = picked.filter(x => x !== value);
    else if (max === 1) picked = [value];
    else if (picked.length < max) picked = [...picked, value];
    else return toast(`Choose up to ${max}. Tap one to swap it.`);
    S.answers[key] = picked;
    keep();
    // A running timer must not be redrawn: on that day only the chip changes.
    if (box.querySelector("[data-timer]")) chip.setAttribute("aria-pressed", picked.includes(value));
    else {
      draw();
      [...box.querySelectorAll("[data-chip]")].find(x => x.dataset.chip === key && x.dataset.value === value).focus({ preventScroll: true });
    }
  });
  box.addEventListener("input", (e) => {
    const { slide, unit, write } = e.target.dataset;
    if (slide) {
      S.answers[slide] = Number(e.target.value);
      e.target.setAttribute("aria-valuetext", e.target.value + unit);
      e.target.nextElementSibling.textContent = e.target.value + unit;
    } else if (write) S.answers[write] = e.target.value;
    keep();
    echo();
  });
}

function runTimer(btn) {
  const total = Number(btn.dataset.timer), box = btn.closest(".rs-timer");
  const ring = box.querySelector(".timer-ring"), time = box.querySelector(".timer-time"), status = box.querySelector('[role="status"]');
  const stop = (text, label) => { clearInterval(ticking); ticking = 0; btn.textContent = label; status.textContent = text; };
  const paint = (left) => { time.textContent = clock(Math.ceil(left)); ring.style.setProperty("--p", (total - left) / total * 100); };
  if (ticking) { paint(total); return stop("Stopped. Start again any time.", "Start"); }
  const end = Date.now() + total * 1000;
  btn.textContent = "Stop";
  status.textContent = "";
  ticking = setInterval(() => {
    const left = Math.max(0, (end - Date.now()) / 1000);
    paint(left);
    if (!left) stop("Done. Notice how you feel now.", "Start again");
  }, 250);
}

show();
