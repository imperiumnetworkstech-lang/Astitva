// ===================== Module player =====================
// One module = one day. Shown one step per screen (comfortable on a phone):
//   Understand -> Reflect -> Practise (guided tool) -> Activity -> Act -> Affirm -> Notice -> complete.
// 7-day journal days (js/journals-data.js) swap the ends of that flow:
//   Watch (video) -> Reflect -> Practise (+ What did I notice?) -> Activity -> Today's Action
//   -> Affirm -> Evening Reflection (-> Weekly Review on Day 7).
// The Activity step (7-day journeys, js/activities-data.js) is itself a short
// sequence of screens — Next/Back move through its parts before leaving it — and
// its 24-hour challenge becomes the Act step. The next day opens by asking how
// yesterday's challenge went.
// Typed answers are kept as a draft in localStorage until the module is completed,
// so closing the tab halfway loses nothing.
//
// module: {
//   kicker, title,
//   idea, reflect: [questions], practice: "text" | null, action,
//   notice: { intro?, type: "options"|"scale"|"text"|"testimonial", question, options?, placeholder? },
//   activity?: { title, icon, minutes, tagline, blocks: [...], challenge?: { title?, text, items?, fromKey? } },
//   reset?: { title, wonder, minutes, href, done } (21 days only: that day of the Digital Life Reset),
//   yesterday?: "text of yesterday's 24-hour challenge",
//   affirm?: { status(): { saidToday, days }, onSaid(): Promise } (optional step, see js/affirmations.js)
//   journal days also pass: video ("" = placeholder), question, practiceNotice, tool, evening,
//   before?: [paragraphs], quote?, review?: { intro, items: [{ title, q }] }
// }
import { renderBlock } from "./activity.js";
import { AFFIRMATIONS, openAffirmations } from "./affirmations.js";
import { parseVideo } from "./videos.js";

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}

// Pick a guided tool from the practice text (or use the day's explicit `tool`).
export function toolFor(practice, override) {
  if (override && override.kind) return override;
  const t = (practice || "").toLowerCase();
  const mins = (t.match(/(\d+)\s*(?:–\d+\s*)?min/) || [])[1];
  if (/breath/.test(t)) return { kind: "breath" };
  if (/journal|write|letter|values exercise|list/.test(t)) return { kind: "journal" };
  return { kind: "timer", minutes: mins ? Math.min(30, parseInt(mins, 10)) : 5 };
}

// For use inside a double-quoted attribute (esc() leaves quotes alone).
const escAttr = (str) => esc(str).replace(/"/g, "&quot;");

// A day's video: Google Drive / YouTube / Vimeo link or a direct video file. Empty = "coming soon".
export function videoHtml(src, label) {
  const v = parseVideo(src);
  if (v && v.kind === "file") return `<div class="video-box"><video controls playsinline preload="metadata" src="${escAttr(v.src)}"></video></div>`;
  if (v) return `<div class="video-box"><iframe src="${escAttr(v.src)}" title="${escAttr(label || "Today's video")}" loading="lazy" allow="autoplay; accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
  return `
    <div class="video-box placeholder" role="img" aria-label="Video coming soon">
      <div class="video-ph">
        <span class="video-play"><i class="bi bi-play-fill"></i></span>
        <strong>Today's video is coming soon</strong>
        <span>${esc(label || "")}</span>
      </div>
    </div>`;
}

export function mountPlayer(root, m, { draftKey, onComplete, onExit, completeLabel = "Complete today's module" }) {
  const journal = !!m.evening;
  const steps = [
    journal ? { key: "watch", label: "Watch", icon: "bi-play-circle-fill" } : { key: "understand", label: "Understand", icon: "bi-lightbulb-fill" },
    { key: "reflect", label: "Reflect", icon: "bi-chat-square-heart-fill" },
    ...(m.practice ? [{ key: "practise", label: "Practise", icon: "bi-wind" }] : []),
    ...(m.activity ? [{ key: "activity", label: journal ? "Activities" : "Activity", icon: m.activity.icon || "bi-stars" }] : []),
    ...(m.reset ? [{ key: "reset", label: "Digital Reset", icon: "bi-phone" }] : []),
    { key: "act", label: journal ? "Today's Action" : "Act", icon: "bi-lightning-charge-fill" },
    ...(m.affirm ? [{ key: "affirm", label: "Affirm", icon: "bi-stars" }] : []),
    journal ? { key: "evening", label: "Evening Reflection", icon: "bi-moon-stars-fill" } : { key: "notice", label: "Notice", icon: "bi-eye-fill" },
    ...(journal && m.review ? [{ key: "review", label: "Weekly Review", icon: "bi-journal-check" }] : [])
  ];
  let draft = {};
  try { draft = JSON.parse(localStorage.getItem(draftKey) || "{}") || {}; } catch (e) { draft = {}; }
  let index = Math.min(draft._step || 0, steps.length - 1);
  // Position inside the Activity step: 0 = cover, 1..n = blocks.
  const actScreens = m.activity ? m.activity.blocks.length + 1 : 0;
  let sub = Math.min(draft._sub || 0, Math.max(0, actScreens - 1));
  let cleanups = [];
  let wakeLock = null;

  const saveDraft = () => {
    try { localStorage.setItem(draftKey, JSON.stringify({ ...draft, _step: index, _sub: sub })); } catch (e) { /* ignore */ }
  };
  const runCleanups = () => {
    cleanups.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } });
    cleanups = [];
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  };

  root.innerHTML = `
    <div class="player">
      <div class="player-head">
        <button class="player-x" type="button" aria-label="Back to course"><i class="bi bi-chevron-left"></i></button>
        <div class="player-titles">
          <span class="player-kicker">${esc(m.kicker)}</span>
          <strong>${esc(m.title)}</strong>
        </div>
      </div>
      <div class="player-progress">${steps.map(() => `<span></span>`).join("")}</div>
      <div class="player-body" aria-live="polite"></div>
      <div class="player-nav">
        <button class="btn btn-ghost player-back" type="button"><i class="bi bi-arrow-left"></i> Back</button>
        <button class="btn player-next" type="button"><span class="btn-label">Next</span> <i class="bi bi-arrow-right"></i></button>
      </div>
    </div>`;

  const body = root.querySelector(".player-body");
  const backBtn = root.querySelector(".player-back");
  const nextBtn = root.querySelector(".player-next");
  root.querySelector(".player-x").addEventListener("click", () => { runCleanups(); saveDraft(); onExit && onExit(); });

  function bindInput(el, key) {
    if (!el) return;
    if (draft[key] != null) {
      if (el.type === "checkbox") el.checked = !!draft[key]; else el.value = draft[key];
    }
    el.addEventListener(el.type === "checkbox" ? "change" : "input", () => {
      draft[key] = el.type === "checkbox" ? el.checked : el.value;
      saveDraft();
    });
  }

  function render() {
    runCleanups();
    const step = steps[index];
    root.querySelectorAll(".player-progress span").forEach((s, i) => {
      s.className = i < index ? "done" : (i === index ? "active" : "");
    });
    backBtn.style.visibility = index === 0 ? "hidden" : "visible";
    const last = index === steps.length - 1;
    const inActivity = step.key === "activity";
    nextBtn.querySelector(".btn-label").textContent = last ? completeLabel
      : (inActivity && sub === 0 ? "Begin activity" : (inActivity && sub < actScreens - 1 ? "Continue" : "Next"));
    nextBtn.querySelector("i").className = last ? "bi bi-check2-circle" : "bi bi-arrow-right";

    const head = `<div class="step-head"><span class="step-ico"><i class="bi ${step.icon}"></i></span><div><span class="step-count">Step ${index + 1} of ${steps.length}</span><h2>${step.label}</h2></div></div>`;

    if (step.key === "understand" || step.key === "watch") {
      const intro = step.key === "watch" ? `
        ${m.before ? `
          <details class="before-begin" ${draft.beforeSeen ? "" : "open"}>
            <summary><i class="bi bi-compass"></i> Before you begin</summary>
            ${m.before.map(t => `<p>${esc(t)}</p>`).join("")}
            ${m.quote ? `<blockquote>${esc(m.quote)}</blockquote>` : ""}
          </details>` : ""}
        ${head}
        ${videoHtml(m.video, m.title)}
        <p class="watch-q">${esc(m.question)}</p>
        <p class="step-idea">${esc(m.idea)}</p>` : `${head}<p class="step-idea">${esc(m.idea)}</p><p class="form-hint">Read it slowly. One idea is enough for today.</p>`;
      body.innerHTML = `${m.yesterday ? `
        <div class="yday">
          <span class="today-label"><i class="bi bi-arrow-counterclockwise"></i> Yesterday's 24-hour challenge</span>
          <p>${esc(m.yesterday)}</p>
          <div class="chip-choices">${["I did it", "Partly", "Not yet"].map((o, i) => `
            <input type="radio" name="pYday" id="py${i}" value="${o}" ${draft.yesterday === o ? "checked" : ""}><label for="py${i}">${o}</label>`).join("")}</div>
          <p class="yday-reply form-hint"></p>
        </div>` : ""}
        ${intro}`;
      const bb = body.querySelector(".before-begin");
      if (bb) bb.addEventListener("toggle", () => { if (!bb.open) { draft.beforeSeen = true; saveDraft(); } });
      const reply = { "I did it": "Wonderful. That's how change actually happens — one real day at a time.", "Partly": "Partly still counts. You moved.", "Not yet": "That's okay. Today is another chance to begin again." };
      const showReply = () => { const r = body.querySelector(".yday-reply"); if (r) r.textContent = reply[draft.yesterday] || ""; };
      body.querySelectorAll('input[name="pYday"]').forEach(r => r.addEventListener("change", () => { draft.yesterday = r.value; saveDraft(); showReply(); }));
      showReply();
    }
    if (step.key === "reflect") {
      body.innerHTML = `${head}
        ${m.reflect.map((q, i) => `
          <div class="form-group">
            <label for="pr${i}" class="step-q">${esc(q)}</label>
            <textarea id="pr${i}" rows="4" placeholder="Write freely — or leave blank and simply sit with it."></textarea>
          </div>`).join("")}
        <p class="form-hint"><i class="bi bi-lock-fill icon-inline"></i>Your reflections are private to you.</p>`;
      m.reflect.forEach((_, i) => bindInput(body.querySelector(`#pr${i}`), `reflect${i}`));
    }
    if (step.key === "practise") {
      body.innerHTML = `${head}<p class="step-q">${esc(m.practice)}</p><div class="tool"></div>
        <label class="consent-check" style="margin-top:14px;"><input type="checkbox" id="practiceDone"><span>I did this practice</span></label>
        ${m.practiceNotice ? `<div class="form-group" style="margin-top:12px;"><label class="step-q" for="pNoticed">What did I notice during this practice?</label>
          <textarea id="pNoticed" rows="3" placeholder="Anything at all — a feeling, a thought, a sensation."></textarea></div>` : ""}`;
      bindInput(body.querySelector("#practiceDone"), "practiceDone");
      bindInput(body.querySelector("#pNoticed"), "practiceNote");
      mountTool(body.querySelector(".tool"), toolFor(m.practice, m.tool));
    }
    if (step.key === "activity") {
      renderActivity();
    }
    if (step.key === "reset") {
      body.innerHTML = `${head}
        <p class="step-q">${esc(m.reset.title)}</p>
        <p class="step-idea">${esc(m.reset.wonder)}</p>
        <a class="btn btn-block btn-lg" href="${escAttr(m.reset.href)}">${m.reset.done ? "Open it again" : "Do today's activity"}</a>
        <p class="form-hint" style="margin-top:12px;">${m.reset.done ? "Done. " : ""}About ${m.reset.minutes} minutes. We keep your place here, so come back and press Next when you're ready.</p>`;
    }
    if (step.key === "act") {
      const ch = m.activity && m.activity.challenge;
      let chosen = ch && ch.fromKey ? (draft.act || {})[ch.fromKey] : "";
      if (Array.isArray(chosen)) chosen = chosen.join(" · ");
      body.innerHTML = `${head}
        ${ch ? `
          <div class="challenge-card">
            <span class="today-label"><i class="bi bi-hourglass-split"></i> ${esc(ch.title || "Your 24-hour challenge")}</span>
            <p>${esc(ch.text)}</p>
            ${chosen ? `<p class="challenge-chosen"><i class="bi bi-pin-angle-fill"></i> You chose: <strong>${esc(chosen)}</strong></p>` : ""}
            ${ch.items ? `<ul>${ch.items.map(it => `<li>${esc(it)}</li>`).join("")}</ul>` : ""}
          </div>
          <p class="mini-label">From today's lesson</p>` : ""}
        <div class="act-card"><i class="bi bi-lightning-charge-fill"></i><p>${esc(m.action)}</p></div>
        <div class="form-group"><label for="pCommit">Today I will… <span class="form-hint">(optional)</span></label>
          <input type="text" id="pCommit" placeholder="Your own version of the action"></div>
        <label class="consent-check"><input type="checkbox" id="pActionOk"><span>${ch ? "I accept today's challenge" : "I'll do this today"}</span></label>`;
      bindInput(body.querySelector("#pCommit"), "commitment");
      bindInput(body.querySelector("#pActionOk"), "actionCommitted");
    }
    if (step.key === "affirm") {
      const { saidToday, days } = m.affirm.status();
      body.innerHTML = `${head}
        <div class="affirm-step">
          <span class="affirm-kicker">${esc(AFFIRMATIONS.title)}</span>
          <span class="affirm-big gold">${esc(AFFIRMATIONS.opening)}</span>
          <span class="affirm-sub">${esc(AFFIRMATIONS.openingSub)}</span>
          ${saidToday ? `<span class="affirm-sub"><i class="bi bi-check-circle-fill"></i> Said today · ${days} day${days === 1 ? "" : "s"} practised</span>` : ""}
          <button type="button" class="btn btn-block btn-lg" id="affirmStepOpen">${saidToday ? "Say them again" : "Say today's affirmations"}</button>
        </div>
        <p class="form-hint center">${saidToday ? "Already done today — say them again if you'd like, or carry on." : "About a minute. If now isn't the moment, tap Next — you can say them later from My Learning."}</p>`;
      body.querySelector("#affirmStepOpen").addEventListener("click", () => openAffirmations({
        saidToday,
        onSaid: async () => { await m.affirm.onSaid(); render(); }
      }));
    }
    if (step.key === "evening") {
      body.innerHTML = `${head}
        <p class="watch-q">${esc(m.evening)}</p>
        <div class="form-group"><textarea id="pEvening" rows="5" placeholder="Write it tonight before you sleep — or now, if your day is done."></textarea></div>
        <p class="step-q">How did today land?</p>
        <div class="chip-choices">${m.notice.options.map((o, i) => `
          <input type="radio" name="pNotice" id="pn${i}" value="${esc(o)}" ${draft.notice === o ? "checked" : ""}>
          <label for="pn${i}">${esc(o)}</label>`).join("")}</div>`;
      bindInput(body.querySelector("#pEvening"), "evening");
      body.querySelectorAll('input[name="pNotice"]').forEach(r => r.addEventListener("change", () => { draft.notice = r.value; saveDraft(); }));
    }
    if (step.key === "review") {
      body.innerHTML = `${head}
        <p class="step-idea" style="font-size:1.05rem;">${esc(m.review.intro || "Seven days. Before your closing check-in, look back at the week as a whole.")}</p>
        ${m.review.items.map((it, i) => `
          <div class="review-item">
            <span class="mini-label" style="margin-top:0;">${esc(it.title)}</span>
            <label class="step-q" for="pRev${i}">${esc(it.q)}</label>
            <textarea id="pRev${i}" rows="3"></textarea>
          </div>`).join("")}`;
      m.review.items.forEach((_, i) => bindInput(body.querySelector(`#pRev${i}`), `review${i}`));
    }
    if (step.key === "notice") {
      const n = m.notice;
      let control = "";
      if (n.type === "options" || n.type === "scale") {
        control = `<div class="chip-choices">${n.options.map((o, i) => `
          <input type="radio" name="pNotice" id="pn${i}" value="${esc(o)}" ${draft.notice === o ? "checked" : ""}>
          <label for="pn${i}">${esc(o)}</label>`).join("")}</div>
          ${n.type === "options" ? `<div class="form-group" style="margin-top:14px;"><textarea id="pNoticeText" rows="3" placeholder="Anything else you noticed? (optional)"></textarea></div>` : ""}`;
      } else {
        control = `<div class="form-group"><textarea id="pNoticeText" rows="5" placeholder="${esc(n.placeholder || "Write a sentence or two…")}"></textarea></div>
          ${n.type === "testimonial" ? `<label class="consent-check"><input type="checkbox" id="pShareOk"><span>You may share this on the website (first name only). Optional — you can say no.</span></label>` : ""}`;
      }
      body.innerHTML = `${head}
        ${n.intro ? `<p class="step-idea" style="font-size:1.02rem;">${esc(n.intro)}</p>` : ""}
        <p class="step-q">${esc(n.question)}</p>${control}`;
      body.querySelectorAll('input[name="pNotice"]').forEach(r => r.addEventListener("change", () => { draft.notice = r.value; saveDraft(); }));
      bindInput(body.querySelector("#pNoticeText"), "noticeText");
      bindInput(body.querySelector("#pShareOk"), "shareOk");
    }
    body.scrollTop = 0;
    const top = root.getBoundingClientRect().top + window.scrollY - 80;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
  }

  // ---------------- Activity (one part per screen) ----------------
  function renderActivity() {
    const a = m.activity;
    const dots = Array.from({ length: actScreens }, (_, i) => `<span class="${i < sub ? "done" : (i === sub ? "on" : "")}"></span>`).join("");
    const top = `
      <div class="act-head">
        <span class="step-ico gold"><i class="bi ${a.icon || "bi-stars"}"></i></span>
        <div><span class="step-count">Today's activity${sub ? ` · part ${sub} of ${actScreens - 1}` : ""}</span><strong>${esc(a.title)}</strong></div>
      </div>
      <div class="act-dots" aria-hidden="true">${dots}</div>`;
    if (sub === 0) {
      body.innerHTML = `${top}
        <div class="act-cover">
          <div class="act-cover-ico"><i class="bi ${a.icon || "bi-stars"}"></i></div>
          <h2>${esc(a.title)}</h2>
          <p>${esc(a.tagline || "")}</p>
          <div class="act-cover-meta"><span><i class="bi bi-clock"></i> About ${a.minutes || 10} min</span><span><i class="bi bi-layers"></i> ${actScreens - 1} part${actScreens - 1 === 1 ? "" : "s"}</span><span><i class="bi bi-lock-fill"></i> Private</span></div>
          <p class="form-hint">Find a quiet spot. There are no right answers — only honest ones.</p>
        </div>`;
      return;
    }
    body.innerHTML = `${top}<div class="act-block"></div>`;
    renderBlock(body.querySelector(".act-block"), a.blocks[sub - 1], {
      get: (k) => (draft.act || {})[k],
      set: (k, v) => { draft.act = { ...(draft.act || {}), [k]: v }; saveDraft(); },
      onCleanup: (fn) => cleanups.push(fn),
      keepAwake,
      buzz: () => { if (navigator.vibrate) navigator.vibrate(18); }
    });
  }

  // ---------------- Guided tools ----------------
  function markPracticeDone() {
    draft.practiceDone = true;
    saveDraft();
    const cb = body.querySelector("#practiceDone");
    if (cb) cb.checked = true;
    if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
  }
  async function keepAwake() {
    try { if ("wakeLock" in navigator && !wakeLock) wakeLock = await navigator.wakeLock.request("screen"); } catch (e) { /* not supported */ }
  }

  function mountTool(el, tool) {
    if (tool.kind === "breath") return breathTool(el);
    if (tool.kind === "journal") return journalTool(el);
    if (tool.kind === "three") return threeTool(el);
    if (tool.kind === "rating") return ratingTool(el, tool.items);
    if (tool.kind === "life") return lifeTool(el);
    return timerTool(el, tool.minutes);
  }

  function breathTool(el) {
    const PHASES = [["Breathe in", "in"], ["Hold", "hold"], ["Breathe out", "out"], ["Hold", "hold2"]];
    const ROUNDS = 4, SECS = 4;
    el.innerHTML = `
      <div class="breath">
        <div class="breath-circle"><span class="breath-word">Ready</span><span class="breath-count"></span></div>
        <p class="form-hint breath-sub">Box breathing · 4 rounds · in 4, hold 4, out 4, hold 4</p>
        <button class="btn btn-sm tool-btn" type="button">Start</button>
      </div>`;
    const circle = el.querySelector(".breath-circle"), word = el.querySelector(".breath-word"), count = el.querySelector(".breath-count");
    const sub = el.querySelector(".breath-sub"), btn = el.querySelector(".tool-btn");
    let timer = null, phase = 0, round = 0, sec = 0;
    const tick = () => {
      if (sec === 0) {
        word.textContent = PHASES[phase][0];
        circle.dataset.phase = PHASES[phase][1];
      }
      count.textContent = SECS - sec;
      sec++;
      if (sec >= SECS) {
        sec = 0;
        phase = (phase + 1) % 4;
        if (phase === 0) {
          round++;
          sub.textContent = `Round ${Math.min(round + 1, ROUNDS)} of ${ROUNDS}`;
          if (round >= ROUNDS) { stop(); word.textContent = "Well done"; count.textContent = ""; circle.dataset.phase = ""; btn.textContent = "Again"; markPracticeDone(); return; }
        }
      }
    };
    const stop = () => { clearInterval(timer); timer = null; };
    btn.addEventListener("click", () => {
      if (timer) { stop(); btn.textContent = "Resume"; return; }
      if (round >= ROUNDS) { round = 0; phase = 0; sec = 0; }
      keepAwake();
      btn.textContent = "Pause";
      sub.textContent = `Round ${round + 1} of ${ROUNDS}`;
      tick();
      timer = setInterval(tick, 1000);
    });
    cleanups.push(stop);
  }

  function timerTool(el, minutes) {
    let total = minutes * 60, left = total, endAt = null, iv = null;
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
    el.innerHTML = `
      <div class="timer">
        <div class="timer-ring" style="--p:0"><span class="timer-time">${fmt(left)}</span></div>
        <div class="timer-presets">${[3, 5, 10, 15].map(n => `<button type="button" class="chip ${n === minutes ? "on" : ""}" data-min="${n}">${n} min</button>`).join("")}</div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="btn btn-sm tool-btn" type="button">Start</button>
          <button class="btn btn-ghost btn-sm tool-reset" type="button">Reset</button>
        </div>
        <p class="form-hint" style="text-align:center;">Your screen stays awake while the timer runs.</p>
      </div>`;
    const ring = el.querySelector(".timer-ring"), time = el.querySelector(".timer-time");
    const btn = el.querySelector(".tool-btn");
    const paint = () => { time.textContent = fmt(Math.ceil(left)); ring.style.setProperty("--p", ((total - left) / total * 100).toFixed(1)); };
    const stop = () => { clearInterval(iv); iv = null; };
    const tick = () => {
      left = Math.max(0, (endAt - Date.now()) / 1000);
      paint();
      if (left <= 0) { stop(); btn.textContent = "Start"; time.textContent = "Done"; markPracticeDone(); left = total; }
    };
    btn.addEventListener("click", () => {
      if (iv) { stop(); btn.textContent = "Resume"; return; }
      keepAwake();
      endAt = Date.now() + left * 1000;
      btn.textContent = "Pause";
      iv = setInterval(tick, 250);
    });
    el.querySelector(".tool-reset").addEventListener("click", () => { stop(); left = total; btn.textContent = "Start"; paint(); });
    el.querySelectorAll(".chip").forEach(c => c.addEventListener("click", () => {
      stop();
      el.querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x === c));
      total = left = parseInt(c.dataset.min, 10) * 60;
      btn.textContent = "Start";
      paint();
    }));
    cleanups.push(stop);
  }

  // The Three Questions: Who am I? Who is mine? What do I need to do?
  function threeTool(el) {
    const qs = ["Who am I?", "Who is mine?", "What do I need to do?"];
    el.innerHTML = qs.map((q, i) => `
      <label class="three-q"><span>${i + 1}</span><strong>${q}</strong><textarea rows="2" id="pThree${i}" placeholder="Take a breath, then answer…"></textarea></label>`).join("");
    qs.forEach((_, i) => {
      const ta = el.querySelector(`#pThree${i}`);
      bindInput(ta, `three${i}`);
      ta.addEventListener("input", () => {
        if (qs.every((__, k) => (draft[`three${k}`] || "").trim()) && !draft.practiceDone) markPracticeDone();
      });
    });
  }

  // Rate each life area 1-10, then see where to start.
  function ratingTool(el, items) {
    const vals = { ...(draft.rating || {}) };
    el.innerHTML = `
      ${items.map(it => `
        <label class="rate-row"><span>${esc(it)}</span>
          <input type="range" min="1" max="10" step="1" value="${vals[it] || 5}" data-k="${esc(it)}">
          <output>${vals[it] || "–"}</output></label>`).join("")}
      <p class="rate-sum form-hint"></p>`;
    const sum = () => {
      const done = items.filter(it => vals[it]);
      const p = el.querySelector(".rate-sum");
      if (done.length < items.length) { p.textContent = `Move each slider to rate it — ${done.length} of ${items.length} rated.`; return; }
      const avg = (done.reduce((a, it) => a + vals[it], 0) / done.length).toFixed(1);
      const low = items.reduce((a, it) => (vals[it] < vals[a] ? it : a), items[0]);
      p.innerHTML = `Average <strong>${avg}</strong> / 10. The area asking for the most attention: <strong>${esc(low)}</strong>.`;
      if (!draft.practiceDone) markPracticeDone();
    };
    el.querySelectorAll("input[type=range]").forEach(r => r.addEventListener("input", () => {
      vals[r.dataset.k] = +r.value;
      r.nextElementSibling.textContent = r.value;
      draft.rating = { ...vals };
      saveDraft();
      sum();
    }));
    sum();
  }

  // Practices that happen out in the day (a conversation, a repair, a joyful hour).
  function lifeTool(el) {
    el.innerHTML = `
      <div class="life-practice">
        <i class="bi bi-sun"></i>
        <p><strong>This practice happens in your day, not on this screen.</strong> You can carry on and complete today's module now — then come back to tick it off, or note what happened in your evening reflection.</p>
      </div>`;
  }

  function journalTool(el) {
    el.innerHTML = `
      <div class="form-group" style="margin:0;">
        <textarea id="pJournal" rows="7" placeholder="Set a gentle pace — just keep writing for a few minutes."></textarea>
        <div class="form-hint" style="display:flex;justify-content:space-between;"><span>Private to you</span><span class="wc">0 words</span></div>
      </div>`;
    const ta = el.querySelector("#pJournal"), wc = el.querySelector(".wc");
    bindInput(ta, "journal");
    const count = () => {
      const n = (ta.value.trim().match(/\S+/g) || []).length;
      wc.textContent = `${n} word${n === 1 ? "" : "s"}`;
      if (n >= 25 && !draft.practiceDone) markPracticeDone();
    };
    ta.addEventListener("input", count);
    count();
  }

  // ---------------- Navigation ----------------
  backBtn.addEventListener("click", () => {
    if (steps[index].key === "activity" && sub > 0) { sub--; saveDraft(); render(); return; }
    if (index > 0) {
      index--;
      if (steps[index].key === "activity") sub = actScreens - 1; // step back into the last part
      saveDraft();
      render();
    }
  });
  nextBtn.addEventListener("click", async () => {
    if (steps[index].key === "activity" && sub < actScreens - 1) { sub++; saveDraft(); render(); return; }
    if (index < steps.length - 1) {
      index++;
      if (steps[index].key === "activity") sub = 0;
      saveDraft();
      render();
      return;
    }
    const n = m.notice;
    let problem = "";
    if (journal) {
      if (!draft.notice && !(draft.evening || "").trim()) problem = "Write a line of evening reflection, or choose how today landed.";
    } else if ((n.type === "options" || n.type === "scale") && !draft.notice) {
      problem = "Choose the option that feels closest — there's no wrong answer.";
    } else if ((n.type === "text" || n.type === "testimonial") && !(draft.noticeText || "").trim()) {
      problem = "Write a short answer first — a sentence is enough.";
    }
    if (problem) {
      window.astitvaToast && window.astitvaToast(problem, "error");
      const at = steps.findIndex(st => st.key === "evening" || st.key === "notice");
      if (at !== -1 && at !== index) { index = at; saveDraft(); render(); }
      return;
    }
    nextBtn.disabled = true;
    nextBtn.querySelector(".btn-label").textContent = "Saving…";
    const payload = {
      reflect: m.reflect.map((_, i) => (draft[`reflect${i}`] || "").trim()),
      practiceDone: !!draft.practiceDone,
      journal: (draft.journal || "").trim(),
      commitment: (draft.commitment || "").trim(),
      actionCommitted: !!draft.actionCommitted,
      notice: draft.notice || "",
      noticeText: (draft.noticeText || "").trim(),
      shareOk: !!draft.shareOk,
      activity: draft.act || {},
      activityTitle: m.activity ? m.activity.title : "",
      challenge: m.activity && m.activity.challenge ? m.activity.challenge.text : "",
      yesterday: draft.yesterday || "",
      ...(journal ? {
        practiceNote: (draft.practiceNote || "").trim(),
        evening: (draft.evening || "").trim(),
        ...(draft.rating ? { rating: draft.rating } : {}),
        ...(m.tool && m.tool.kind === "three" ? { three: [0, 1, 2].map(k => (draft[`three${k}`] || "").trim()) } : {}),
        ...(m.review ? { review: m.review.items.map((it, i) => ({ title: it.title, answer: (draft[`review${i}`] || "").trim() })) } : {})
      } : {})
    };
    try {
      runCleanups();
      await onComplete(payload);
      try { localStorage.removeItem(draftKey); } catch (e) { /* ignore */ }
    } catch (e) {
      nextBtn.disabled = false;
      nextBtn.querySelector(".btn-label").textContent = completeLabel;
      window.astitvaToast && window.astitvaToast("Couldn't save — check your connection and try again.", "error");
    }
  });

  render();
  return { destroy: runCleanups };
}

// Shared "module complete" celebration.
export function celebrationHtml({ streak, title, nextLine, primaryHref, primaryLabel, secondaryHref, secondaryLabel }) {
  return `
    <div class="celebrate">
      <div class="celebrate-flame"><i class="bi bi-fire"></i><span>${streak}</span></div>
      <h1>${esc(title)}</h1>
      <p class="lede center">${streak > 1 ? `${streak}-day streak. ` : "Your streak has begun. "}${esc(nextLine)}</p>
      <div class="celebrate-actions">
        <a href="${primaryHref}" class="btn">${esc(primaryLabel)}</a>
        ${secondaryHref ? `<a href="${secondaryHref}" class="btn btn-ghost">${esc(secondaryLabel)}</a>` : ""}
      </div>
    </div>`;
}
