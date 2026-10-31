// ===================== Module player =====================
// One module = one day. Shown one step per screen (comfortable on a phone):
//   Understand -> Reflect -> Practise (guided tool) -> Act -> Notice -> complete.
// Typed answers are kept as a draft in localStorage until the module is completed,
// so closing the tab halfway loses nothing.
//
// module: {
//   kicker, title,
//   idea, reflect: [questions], practice: "text" | null, action,
//   notice: { intro?, type: "options"|"scale"|"text"|"testimonial", question, options?, placeholder? }
// }

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}

// Pick a guided tool from the practice text.
export function toolFor(practice) {
  const t = (practice || "").toLowerCase();
  const mins = (t.match(/(\d+)\s*(?:–\d+\s*)?min/) || [])[1];
  if (/breath/.test(t)) return { kind: "breath" };
  if (/journal|write|letter|values exercise|list/.test(t)) return { kind: "journal" };
  return { kind: "timer", minutes: mins ? Math.min(30, parseInt(mins, 10)) : 5 };
}

export function mountPlayer(root, m, { draftKey, onComplete, onExit, completeLabel = "Complete today's module" }) {
  const steps = [
    { key: "understand", label: "Understand", icon: "bi-lightbulb-fill" },
    { key: "reflect", label: "Reflect", icon: "bi-chat-square-heart-fill" },
    ...(m.practice ? [{ key: "practise", label: "Practise", icon: "bi-wind" }] : []),
    { key: "act", label: "Act", icon: "bi-lightning-charge-fill" },
    { key: "notice", label: "Notice", icon: "bi-eye-fill" }
  ];
  let draft = {};
  try { draft = JSON.parse(localStorage.getItem(draftKey) || "{}") || {}; } catch (e) { draft = {}; }
  let index = Math.min(draft._step || 0, steps.length - 1);
  let cleanups = [];
  let wakeLock = null;

  const saveDraft = () => {
    try { localStorage.setItem(draftKey, JSON.stringify({ ...draft, _step: index })); } catch (e) { /* ignore */ }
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
        <button class="btn btn-primary player-next" type="button"><span class="btn-label">Next</span> <i class="bi bi-arrow-right"></i></button>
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
    nextBtn.querySelector(".btn-label").textContent = last ? completeLabel : "Next";
    nextBtn.querySelector("i").className = last ? "bi bi-check2-circle" : "bi bi-arrow-right";

    const head = `<div class="step-head"><span class="step-ico"><i class="bi ${step.icon}"></i></span><div><span class="step-count">Step ${index + 1} of ${steps.length}</span><h2>${step.label}</h2></div></div>`;

    if (step.key === "understand") {
      body.innerHTML = `${head}<p class="step-idea">${esc(m.idea)}</p><p class="form-hint">Read it slowly. One idea is enough for today.</p>`;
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
        <label class="consent-check" style="margin-top:14px;"><input type="checkbox" id="practiceDone"><span>I did this practice</span></label>`;
      bindInput(body.querySelector("#practiceDone"), "practiceDone");
      mountTool(body.querySelector(".tool"), toolFor(m.practice));
    }
    if (step.key === "act") {
      body.innerHTML = `${head}
        <div class="act-card"><i class="bi bi-lightning-charge-fill"></i><p>${esc(m.action)}</p></div>
        <div class="form-group"><label for="pCommit">Today I will… <span class="form-hint">(optional)</span></label>
          <input type="text" id="pCommit" placeholder="Your own version of the action"></div>
        <label class="consent-check"><input type="checkbox" id="pActionOk"><span>I'll do this today</span></label>`;
      bindInput(body.querySelector("#pCommit"), "commitment");
      bindInput(body.querySelector("#pActionOk"), "actionCommitted");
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
    return timerTool(el, tool.minutes);
  }

  function breathTool(el) {
    const PHASES = [["Breathe in", "in"], ["Hold", "hold"], ["Breathe out", "out"], ["Hold", "hold2"]];
    const ROUNDS = 4, SECS = 4;
    el.innerHTML = `
      <div class="breath">
        <div class="breath-circle"><span class="breath-word">Ready</span><span class="breath-count"></span></div>
        <p class="form-hint breath-sub">Box breathing · 4 rounds · in 4, hold 4, out 4, hold 4</p>
        <button class="btn btn-outline btn-sm tool-btn" type="button">Start</button>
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
          <button class="btn btn-outline btn-sm tool-btn" type="button">Start</button>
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
  backBtn.addEventListener("click", () => { if (index > 0) { index--; saveDraft(); render(); } });
  nextBtn.addEventListener("click", async () => {
    if (index < steps.length - 1) { index++; saveDraft(); render(); return; }
    const n = m.notice;
    if ((n.type === "options" || n.type === "scale") && !draft.notice) {
      window.astitvaToast && window.astitvaToast("Choose the option that feels closest — there's no wrong answer.", "error");
      return;
    }
    if ((n.type === "text" || n.type === "testimonial") && !(draft.noticeText || "").trim()) {
      window.astitvaToast && window.astitvaToast("Write a short answer first — a sentence is enough.", "error");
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
      shareOk: !!draft.shareOk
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
        <a href="${primaryHref}" class="btn btn-primary">${esc(primaryLabel)}</a>
        ${secondaryHref ? `<a href="${secondaryHref}" class="btn btn-ghost">${esc(secondaryLabel)}</a>` : ""}
      </div>
    </div>`;
}
