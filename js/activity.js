// ===================== Activity blocks =====================
// Renders one "block" of a 7-day activity (js/activities-data.js) into an element.
// The module player shows one block per screen inside its Activity step.
//
// ctx: { get(key), set(key, value), onCleanup(fn), keepAwake(), buzz() }
// Answers are stored with ctx.set(block.key, value) — except `letgo`, which is
// deliberately never saved: what someone writes there is torn up, not kept.

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}

const head = (b) => `
  ${b.title ? `<h3 class="ab-title">${esc(b.title)}</h3>` : ""}
  ${b.text ? `<p class="ab-text">${esc(b.text)}</p>` : ""}`;

// Keep an array value in sync with a list of inputs.
function bindList(el, selector, ctx, key, size) {
  const vals = Array.isArray(ctx.get(key)) ? ctx.get(key).slice() : new Array(size).fill("");
  el.querySelectorAll(selector).forEach((input, i) => {
    input.value = vals[i] || "";
    input.addEventListener("input", () => { vals[i] = input.value; ctx.set(key, vals.slice()); });
  });
}

export function renderBlock(el, b, ctx) {
  const R = RENDERERS[b.type];
  if (!R) { el.innerHTML = head(b); return; }
  R(el, b, ctx);
}

const RENDERERS = {
  intro(el, b) {
    el.innerHTML = `${head(b)}<div class="ab-lines">${b.lines.map((l, i) => `<p style="animation-delay:${i * 0.35}s">${esc(l)}</p>`).join("")}</div>`;
  },

  write(el, b, ctx) {
    el.innerHTML = `${head(b)}
      <div class="form-group"><label class="step-q" for="abw">${esc(b.label)}${b.optional ? ' <span class="form-hint">(optional)</span>' : ""}</label>
      <textarea id="abw" rows="4" placeholder="${esc(b.placeholder || "Write freely…")}"></textarea></div>`;
    const ta = el.querySelector("textarea");
    ta.value = ctx.get(b.key) || "";
    ta.addEventListener("input", () => ctx.set(b.key, ta.value));
  },

  prompts(el, b, ctx) {
    el.innerHTML = `${head(b)}
      ${b.items.map((it, i) => `
        <div class="form-group ab-prompt">
          <label class="step-q" for="abp${i}"><span class="ab-num">${i + 1}</span>${esc(it.label)}</label>
          ${it.hint ? `<p class="form-hint" style="margin:-2px 0 8px;">${esc(it.hint)}</p>` : ""}
          <textarea id="abp${i}" rows="3" placeholder="Write whatever comes to you…"></textarea>
        </div>`).join("")}
      ${b.after ? `<div class="ab-after">${esc(b.after)}</div>` : ""}`;
    bindList(el, "textarea", ctx, b.key, b.items.length);
  },

  sentences(el, b, ctx) {
    el.innerHTML = `${head(b)}
      <div class="ab-sentences">
        ${b.items.map((s, i) => `
          <label class="ab-sentence"><span>${esc(s)}</span><input type="text" id="abs${i}" placeholder="…"></label>`).join("")}
      </div>
      ${b.after ? `<div class="ab-after">${esc(b.after)}</div>` : ""}`;
    bindList(el, "input", ctx, b.key, b.items.length);
  },

  columns(el, b, ctx) {
    const vals = Array.isArray(ctx.get(b.key)) ? ctx.get(b.key).map(r => r.slice()) : b.rows.map(() => ["", ""]);
    el.innerHTML = `${head(b)}
      <div class="ab-cols-legend"><span class="now">${esc(b.left)}</span><i class="bi bi-arrow-right"></i><span class="want">${esc(b.right)}</span></div>
      ${b.rows.map((r, i) => `
        <div class="ab-col-row">
          ${b.rowLabels ? `<div class="ab-col-label">${esc(r[0])}</div>` : ""}
          <div class="ab-col-pair">
            <label class="now"><span>${esc(b.rowLabels ? b.left : r[0])}</span><textarea rows="2" data-r="${i}" data-c="0"></textarea></label>
            <label class="want"><span>${esc(b.rowLabels ? b.right : r[1])}</span><textarea rows="2" data-r="${i}" data-c="1"></textarea></label>
          </div>
        </div>`).join("")}`;
    el.querySelectorAll("textarea").forEach(ta => {
      const r = +ta.dataset.r, c = +ta.dataset.c;
      ta.value = (vals[r] && vals[r][c]) || "";
      ta.addEventListener("input", () => { vals[r][c] = ta.value; ctx.set(b.key, vals.map(x => x.slice())); });
    });
  },

  table(el, b, ctx) {
    el.innerHTML = `${head(b)}
      <div class="ab-table">
        ${b.rows.map((r, i) => `
          <label class="ab-table-row"><span>${esc(r)}</span>
            ${b.long ? `<textarea rows="3" placeholder="Goal — then three small steps…"></textarea>` : `<input type="text" placeholder="What success means to me…">`}
          </label>`).join("")}
      </div>`;
    bindList(el, "input, textarea", ctx, b.key, b.rows.length);
  },

  choose(el, b, ctx) {
    const multi = !!b.multi;
    let sel = ctx.get(b.key);
    sel = multi ? (Array.isArray(sel) ? sel : []) : (sel || "");
    el.innerHTML = `${head(b)}
      ${b.max ? `<p class="ab-counter"><span>0</span> of ${b.max} chosen</p>` : ""}
      <div class="ab-choices ${b.options.some(o => o.length > 40) ? "wide" : ""}">
        ${b.options.map((o, i) => `<button type="button" class="ab-choice" data-i="${i}" aria-pressed="false">${esc(o)}</button>`).join("")}
      </div>
      ${b.note ? `<div class="form-group" style="margin-top:14px;"><textarea rows="3" placeholder="${esc(b.note)}"></textarea></div>` : ""}
      ${b.promise ? `<div class="ab-promise"><span>${esc(b.promise)}</span> <strong></strong></div>` : ""}`;
    const paint = () => {
      el.querySelectorAll(".ab-choice").forEach(btn => {
        const v = b.options[+btn.dataset.i];
        const on = multi ? sel.includes(v) : sel === v;
        btn.classList.toggle("on", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      const c = el.querySelector(".ab-counter span");
      if (c) c.textContent = sel.length;
      const p = el.querySelector(".ab-promise strong");
      if (p) p.textContent = sel.length ? sel.join(", ").toLowerCase() + "." : "…";
    };
    el.querySelectorAll(".ab-choice").forEach(btn => btn.addEventListener("click", () => {
      const v = b.options[+btn.dataset.i];
      if (multi) {
        if (sel.includes(v)) sel = sel.filter(x => x !== v);
        else if (!b.max || sel.length < b.max) sel = [...sel, v];
        else { window.astitvaToast && window.astitvaToast(`Choose up to ${b.max} — tap one to swap it.`); return; }
      } else {
        sel = v;
      }
      ctx.set(b.key, multi ? sel.slice() : sel);
      ctx.buzz();
      paint();
    }));
    const note = el.querySelector("textarea");
    if (note) {
      note.value = ctx.get(b.key + "Note") || "";
      note.addEventListener("input", () => ctx.set(b.key + "Note", note.value));
    }
    paint();
  },

  menu(el, b, ctx) {
    let sel = ctx.get(b.key) || "";
    el.innerHTML = `${head(b)}
      <div class="ab-menu">
        ${b.groups.map((g, gi) => `
          <div class="ab-menu-group">
            <strong>${esc(g.name)}</strong>
            <div class="ab-choices">${g.items.map((it, i) => `<button type="button" class="ab-choice" data-v="${esc(it)}">${esc(it)}</button>`).join("")}</div>
          </div>`).join("")}
      </div>`;
    const paint = () => el.querySelectorAll(".ab-choice").forEach(btn => btn.classList.toggle("on", btn.dataset.v === sel));
    el.querySelectorAll(".ab-choice").forEach(btn => btn.addEventListener("click", () => {
      sel = btn.dataset.v;
      ctx.set(b.key, sel);
      ctx.buzz();
      paint();
    }));
    paint();
  },

  quiz(el, b, ctx) {
    const ans = Array.isArray(ctx.get(b.key)) ? ctx.get(b.key).slice() : new Array(b.items.length).fill("");
    el.innerHTML = `${head(b)}
      ${b.items.map((it, qi) => `
        <div class="ab-quiz">
          <p class="step-q">${esc(it.q)}</p>
          <div class="ab-choices">${it.options.map(o => `<button type="button" class="ab-choice" data-q="${qi}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>
        </div>`).join("")}
      <div class="ab-mirror" hidden></div>`;
    const paint = () => {
      el.querySelectorAll(".ab-choice").forEach(btn => btn.classList.toggle("on", ans[+btn.dataset.q] === btn.dataset.v));
      const done = ans.every(Boolean);
      const box = el.querySelector(".ab-mirror");
      box.hidden = !done;
      if (done) box.innerHTML = `<i class="bi bi-person-hearts"></i><div><strong>Around people, you are…</strong><span>${ans.map(esc).join(" · ")}</span></div>`;
    };
    el.querySelectorAll(".ab-choice").forEach(btn => btn.addEventListener("click", () => {
      ans[+btn.dataset.q] = btn.dataset.v;
      ctx.set(b.key, ans.slice());
      ctx.buzz();
      paint();
    }));
    paint();
  },

  ask(el, b) {
    el.innerHTML = `${head(b)}
      ${b.groups.map(g => `
        <div class="ab-ask">
          ${g.name ? `<strong>${esc(g.name)}</strong>` : ""}
          ${g.items.map(q => `<button type="button" class="ab-ask-q"><i class="bi bi-circle"></i><span>${esc(q)}</span></button>`).join("")}
        </div>`).join("")}
      <p class="form-hint">Tap each question once you've sat with it.</p>
      ${b.after ? `<div class="ab-after">${esc(b.after)}</div>` : ""}`;
    el.querySelectorAll(".ab-ask-q").forEach(q => q.addEventListener("click", () => {
      q.classList.toggle("done");
      q.querySelector("i").className = q.classList.contains("done") ? "bi bi-check-circle-fill" : "bi bi-circle";
    }));
  },

  quote(el, b) {
    el.innerHTML = `
      ${b.title ? `<h3 class="ab-title">${esc(b.title)}</h3>` : ""}
      <blockquote class="ab-quote"><i class="bi bi-quote"></i>${esc(b.quote)}</blockquote>
      ${b.after ? `<p class="ab-text center" style="font-weight:700;">${esc(b.after)}</p>` : ""}`;
  },

  // "Who is yours?" — name what matters, then cross each circle out until only you remain.
  circles(el, b, ctx) {
    const names = Array.isArray(ctx.get(b.key)) ? ctx.get(b.key).slice() : b.rings.map(() => "");
    const crossed = new Set();
    const fill = () => {
      el.innerHTML = `${head(b)}
        <div class="ab-ring-inputs">
          ${b.rings.map((r, i) => `<label><span>${esc(r)}</span><input type="text" data-i="${i}" placeholder="Names, things…"></label>`).join("")}
        </div>
        <button type="button" class="btn btn-primary btn-block" id="abStart">Start the experiment <i class="bi bi-arrow-right"></i></button>`;
      el.querySelectorAll("input").forEach(inp => {
        inp.value = names[+inp.dataset.i] || "";
        inp.addEventListener("input", () => { names[+inp.dataset.i] = inp.value; ctx.set(b.key, names.slice()); });
      });
      el.querySelector("#abStart").addEventListener("click", play);
    };
    const play = () => {
      el.innerHTML = `
        <p class="ab-text center">Now imagine, one by one, that these are not there. <strong>Tap each circle to cross it out.</strong></p>
        <div class="ab-orbit">
          <div class="ab-orbit-centre"><span>${esc(b.centre)}</span><em hidden>${esc(b.reveal)}</em></div>
          ${b.rings.map((r, i) => `
            <button type="button" class="ab-orbit-ring" style="--a:${i * 60 - 90}deg" data-i="${i}">
              <strong>${esc(r)}</strong><small>${esc(names[i] || "")}</small>
            </button>`).join("")}
        </div>
        <p class="ab-after" hidden>${esc(b.after)}</p>
        <button type="button" class="btn btn-ghost btn-sm" id="abAgain" style="margin:8px auto 0;display:flex;">Edit my circles</button>`;
      el.querySelectorAll(".ab-orbit-ring").forEach(btn => btn.addEventListener("click", () => {
        crossed.add(+btn.dataset.i);
        btn.classList.add("gone");
        ctx.buzz();
        if (crossed.size === b.rings.length) {
          const c = el.querySelector(".ab-orbit-centre");
          c.classList.add("alone");
          c.querySelector("em").hidden = false;
          el.querySelector(".ab-after").hidden = false;
        }
      }));
      el.querySelector("#abAgain").addEventListener("click", () => { crossed.clear(); fill(); });
    };
    fill();
  },

  breathe(el, b, ctx) {
    el.innerHTML = `${head(b)}
      <div class="ab-breathe">
        <div class="ab-breath-orb"><span>Ready</span></div>
        <p class="ab-breath-count form-hint">${b.count} slow, deep breaths</p>
        <button type="button" class="btn btn-outline btn-sm">Begin</button>
        <p class="ab-mantra" hidden>“${esc(b.mantra)}”</p>
      </div>`;
    const orb = el.querySelector(".ab-breath-orb"), word = orb.querySelector("span");
    const count = el.querySelector(".ab-breath-count"), btn = el.querySelector("button");
    let timers = [];
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    ctx.onCleanup(clear);
    btn.addEventListener("click", () => {
      clear();
      ctx.keepAwake();
      btn.hidden = true;
      let t = 0;
      for (let i = 0; i < b.count; i++) {
        timers.push(setTimeout(() => { orb.className = "ab-breath-orb in"; word.textContent = "Breathe in"; count.textContent = `Breath ${i + 1} of ${b.count}`; }, t));
        t += 4000;
        timers.push(setTimeout(() => { orb.className = "ab-breath-orb out"; word.textContent = "Breathe out"; }, t));
        t += 5000;
      }
      timers.push(setTimeout(() => {
        orb.className = "ab-breath-orb";
        word.textContent = "Well done";
        el.querySelector(".ab-mantra").hidden = false;
        btn.hidden = false;
        btn.textContent = "Again";
        ctx.buzz();
      }, t));
    });
  },

  // Written, read once, then torn up. Never stored anywhere.
  letgo(el, b, ctx) {
    el.innerHTML = `${head(b)}
      <div class="ab-paper">
        ${b.prompts.map(p => `<p class="ab-paper-q">${esc(p)}</p>`).join("")}
        <textarea rows="6" placeholder="Write freely. When you're finished, read it once."></textarea>
        <p class="form-hint"><i class="bi bi-shield-lock-fill icon-inline"></i>This page is never saved — not on this device, not on our servers.</p>
      </div>
      <button type="button" class="btn btn-primary btn-block" id="abTear"><i class="bi bi-scissors"></i> Tear it up</button>
      <div class="ab-released" hidden>
        <p class="ab-mantra">${b.words.map(esc).join("<br>")}</p>
        <p class="form-hint">${esc(b.note)}</p>
      </div>`;
    const paper = el.querySelector(".ab-paper"), ta = el.querySelector("textarea");
    el.querySelector("#abTear").addEventListener("click", (e) => {
      if (!ta.value.trim()) { window.astitvaToast && window.astitvaToast("Write what you're carrying first — no one else will see it."); return; }
      e.currentTarget.hidden = true;
      paper.classList.add("tearing");
      ctx.buzz();
      const t = setTimeout(() => {
        ta.value = "";
        paper.hidden = true;
        el.querySelector(".ab-released").hidden = false;
      }, 900);
      ctx.onCleanup(() => clearTimeout(t));
    });
    ctx.onCleanup(() => { ta.value = ""; });
  },

  silence(el, b, ctx) {
    let total = b.minutes * 60, left = total, endAt = 0, iv = null;
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.max(0, Math.ceil(s)) % 60).padStart(2, "0")}`;
    el.innerHTML = `${head(b)}
      <div class="timer">
        <div class="timer-ring" style="--p:0"><span class="timer-time">${fmt(left)}</span></div>
        <button type="button" class="btn btn-outline btn-sm">Start ${b.minutes} minutes</button>
        <p class="form-hint center">You can also come back to this later today.</p>
      </div>`;
    const ring = el.querySelector(".timer-ring"), time = el.querySelector(".timer-time"), btn = el.querySelector("button");
    const stop = () => { clearInterval(iv); iv = null; };
    ctx.onCleanup(stop);
    btn.addEventListener("click", () => {
      if (iv) { stop(); btn.textContent = "Resume"; return; }
      ctx.keepAwake();
      endAt = Date.now() + left * 1000;
      btn.textContent = "Pause";
      iv = setInterval(() => {
        left = Math.max(0, (endAt - Date.now()) / 1000);
        time.textContent = fmt(left);
        ring.style.setProperty("--p", ((total - left) / total * 100).toFixed(1));
        if (left <= 0) { stop(); time.textContent = "Done"; btn.textContent = "Again"; left = total; ctx.buzz(); }
      }, 250);
    });
  },

  // Read-aloud words, revealed one line at a time.
  affirm(el, b, ctx) {
    let shown = 1;
    el.innerHTML = `${head(b)}
      <div class="ab-affirm" role="button" tabindex="0" aria-label="Show the next line">
        ${b.lines.map((l, i) => `<p class="${i === 0 ? "on" : ""}">${esc(l)}</p>`).join("")}
      </div>
      <button type="button" class="btn btn-outline btn-block" id="abNextLine">Next line <i class="bi bi-chevron-down"></i></button>
      ${b.note ? `<p class="form-hint" style="margin-top:10px;">${esc(b.note)}</p>` : ""}`;
    const card = el.querySelector(".ab-affirm"), btn = el.querySelector("#abNextLine");
    const advance = () => {
      if (shown >= b.lines.length) return;
      card.querySelectorAll("p")[shown].classList.add("on");
      shown++;
      if (shown >= b.lines.length) {
        btn.innerHTML = `<i class="bi bi-check2-circle"></i> I said it`;
        btn.className = "btn btn-primary btn-block";
        btn.onclick = () => { card.classList.add("sealed"); btn.innerHTML = `<i class="bi bi-heart-fill"></i> Beautiful`; btn.disabled = true; ctx.buzz(); };
      }
    };
    btn.onclick = advance;
    card.addEventListener("click", advance);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); advance(); } });
  },

  checklist(el, b, ctx) {
    const vals = Array.isArray(ctx.get(b.key)) ? ctx.get(b.key).slice() : b.items.map(() => false);
    el.innerHTML = `${head(b)}
      <div class="ab-checklist">
        ${b.items.map((it, i) => `<label class="ab-check"><input type="checkbox" data-i="${i}"><span>${esc(it)}</span></label>`).join("")}
      </div>
      <p class="ab-counter"><span>0</span> of ${b.items.length}</p>`;
    const paint = () => { el.querySelector(".ab-counter span").textContent = vals.filter(Boolean).length; };
    el.querySelectorAll("input").forEach(cb => {
      cb.checked = !!vals[+cb.dataset.i];
      cb.addEventListener("change", () => { vals[+cb.dataset.i] = cb.checked; ctx.set(b.key, vals.slice()); if (cb.checked) ctx.buzz(); paint(); });
    });
    paint();
  },

  // Thought detective: catch a thought, call it fact / fear / assumption, rewrite it.
  thoughts(el, b, ctx) {
    const cases = Array.isArray(ctx.get(b.key)) ? ctx.get(b.key).map(c => ({ ...c })) : Array.from({ length: b.count }, () => ({ thought: "", verdict: "", found: "", fresh: "" }));
    el.innerHTML = `${head(b)}
      <details class="ab-example"><summary><i class="bi bi-eye"></i> See an example case</summary>
        <p><strong>Thought:</strong> “${esc(b.example.old)}”</p>
        <p><strong>Investigation:</strong> ${esc(b.example.found)}</p>
        <p><strong>New thought:</strong> “${esc(b.example.fresh)}”</p>
      </details>
      ${cases.map((c, i) => `
        <div class="ab-case" data-i="${i}">
          <span class="ab-case-tag">Case #${i + 1}</span>
          <label class="ab-sentence"><span>The thought I catch myself thinking</span><input type="text" data-f="thought" placeholder="e.g. “Nobody understands me.”"></label>
          <p class="step-q" style="margin:10px 0 6px;">Is it a…</p>
          <div class="ab-choices verdict">
            ${["Fact", "Fear", "Assumption"].map(v => `<button type="button" class="ab-choice" data-v="${v}">${v === "Fact" ? "📄" : v === "Fear" ? "😟" : "🤔"} ${v}</button>`).join("")}
          </div>
          <label class="ab-sentence"><span>What I discovered</span><input type="text" data-f="found" placeholder="What proof do I really have?"></label>
          <label class="ab-sentence fresh"><span>My new thought</span><input type="text" data-f="fresh" placeholder="Another way to see it…"></label>
        </div>`).join("")}`;
    const save = () => ctx.set(b.key, cases.map(c => ({ ...c })));
    el.querySelectorAll(".ab-case").forEach(card => {
      const c = cases[+card.dataset.i];
      card.querySelectorAll("input").forEach(inp => {
        inp.value = c[inp.dataset.f] || "";
        inp.addEventListener("input", () => { c[inp.dataset.f] = inp.value; save(); });
      });
      const paint = () => card.querySelectorAll(".ab-choice").forEach(btn => btn.classList.toggle("on", btn.dataset.v === c.verdict));
      card.querySelectorAll(".ab-choice").forEach(btn => btn.addEventListener("click", () => { c.verdict = btn.dataset.v; save(); ctx.buzz(); paint(); }));
      paint();
    });
  },

  situations(el, b, ctx) {
    const vals = Array.isArray(ctx.get(b.key)) ? ctx.get(b.key).map(r => r.slice()) : Array.from({ length: b.count }, () => b.fields.map(() => ""));
    el.innerHTML = `${head(b)}
      ${vals.map((row, i) => `
        <div class="ab-case">
          <span class="ab-case-tag">Moment ${i + 1}</span>
          ${b.fields.map((f, fi) => `<label class="ab-sentence"><span>${esc(f)}</span><input type="text" data-r="${i}" data-c="${fi}"></label>`).join("")}
        </div>`).join("")}`;
    el.querySelectorAll("input").forEach(inp => {
      const r = +inp.dataset.r, c = +inp.dataset.c;
      inp.value = vals[r][c] || "";
      inp.addEventListener("input", () => { vals[r][c] = inp.value; ctx.set(b.key, vals.map(x => x.slice())); });
    });
  },

  // Flip cards: old belief on the front, a new possibility on the back.
  flip(el, b, ctx) {
    const v = ctx.get(b.key) || { old: "", fresh: "" };
    el.innerHTML = `${head(b)}
      <p class="ab-text">Tap a card to turn the belief upside down.</p>
      <div class="ab-flips">
        ${b.examples.map(([o, n]) => `
          <button type="button" class="ab-flip"><span class="front">${esc(o)}</span><span class="back">${esc(n)}</span></button>`).join("")}
      </div>
      <h3 class="ab-title" style="margin-top:20px;">Now it's your turn</h3>
      <label class="ab-sentence"><span>The belief I want to break</span><input type="text" data-f="old"></label>
      <label class="ab-sentence fresh"><span>A new possibility</span><input type="text" data-f="fresh"></label>`;
    el.querySelectorAll(".ab-flip").forEach(card => card.addEventListener("click", () => { card.classList.toggle("flipped"); ctx.buzz(); }));
    el.querySelectorAll("input").forEach(inp => {
      inp.value = v[inp.dataset.f] || "";
      inp.addEventListener("input", () => { v[inp.dataset.f] = inp.value; ctx.set(b.key, { ...v }); });
    });
  },

  energy(el, b, ctx) {
    const v = ctx.get(b.key) || { more: [], less: [] };
    v.more = v.more || []; v.less = v.less || [];
    const extra = { more: v.more.filter(x => !b.more.includes(x)), less: v.less.filter(x => !b.less.includes(x)) };
    const col = (side, label, list) => `
      <div class="ab-energy-col ${side}">
        <strong>${label}</strong>
        <div class="ab-choices">${[...list, ...extra[side]].map(w => `<button type="button" class="ab-choice" data-s="${side}" data-v="${esc(w)}">${esc(w)}</button>`).join("")}</div>
        <input type="text" placeholder="Add your own…" data-add="${side}">
      </div>`;
    const draw = () => {
      el.innerHTML = `${head(b)}
        <div class="ab-energy">${col("more", "What I want more of", b.more)}${col("less", "What I want less of", b.less)}</div>
        <div class="ab-meter"><div class="ab-meter-bar"><span class="m"></span><span class="l"></span></div><p class="form-hint center"></p></div>`;
      el.querySelectorAll(".ab-choice").forEach(btn => btn.addEventListener("click", () => {
        const s = btn.dataset.s, w = btn.dataset.v;
        v[s] = v[s].includes(w) ? v[s].filter(x => x !== w) : [...v[s], w];
        ctx.set(b.key, { more: v.more.slice(), less: v.less.slice() });
        ctx.buzz();
        paint();
      }));
      el.querySelectorAll("[data-add]").forEach(inp => inp.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || !inp.value.trim()) return;
        e.preventDefault();
        const s = inp.dataset.add, w = inp.value.trim();
        if (!extra[s].includes(w)) extra[s].push(w);
        if (!v[s].includes(w)) v[s].push(w);
        ctx.set(b.key, { more: v.more.slice(), less: v.less.slice() });
        draw();
      }));
      paint();
    };
    const paint = () => {
      el.querySelectorAll(".ab-choice").forEach(btn => btn.classList.toggle("on", v[btn.dataset.s].includes(btn.dataset.v)));
      const m = v.more.length, l = v.less.length, t = m + l || 1;
      el.querySelector(".ab-meter .m").style.width = `${(m / t) * 100}%`;
      el.querySelector(".ab-meter .l").style.width = `${(l / t) * 100}%`;
      el.querySelector(".ab-meter p").textContent = m + l === 0
        ? "Tap the words that have been in your mind lately."
        : (m >= l ? "More light than heaviness lately — keep feeding it." : "Heavier energy has been taking up space. Noticing it is the first step.");
    };
    draw();
  },

  // Gratitude chest: a gem lights up for each treasure you name.
  chest(el, b, ctx) {
    const vals = Array.isArray(ctx.get(b.key)) ? ctx.get(b.key).slice() : b.items.map(() => "");
    el.innerHTML = `${head(b)}
      <div class="ab-chest">
        <div class="ab-chest-box"><i class="bi bi-box2-heart"></i><div class="ab-gems">${b.items.map(() => `<i class="bi bi-gem"></i>`).join("")}</div></div>
        <p class="ab-counter center"><span>0</span> of ${b.items.length} treasures</p>
      </div>
      ${b.items.map(([t, h], i) => `
        <label class="ab-sentence"><span>${i + 1}. ${esc(t)}</span><input type="text" data-i="${i}" placeholder="${esc(h)}"></label>`).join("")}`;
    const paint = () => {
      const n = vals.filter(x => (x || "").trim()).length;
      el.querySelectorAll(".ab-gems i").forEach((g, i) => g.classList.toggle("lit", (vals[i] || "").trim() !== ""));
      el.querySelector(".ab-counter span").textContent = n;
      el.querySelector(".ab-chest").classList.toggle("full", n === b.items.length);
    };
    el.querySelectorAll("input").forEach(inp => {
      inp.value = vals[+inp.dataset.i] || "";
      inp.addEventListener("input", () => { vals[+inp.dataset.i] = inp.value; ctx.set(b.key, vals.slice()); paint(); });
      inp.addEventListener("change", () => { if (inp.value.trim()) ctx.buzz(); });
    });
    paint();
  },

  reminders(el, b) {
    el.innerHTML = `${head(b)}
      <ol class="ab-reminders">${b.items.map(([t, d]) => `<li><strong>${esc(t)}</strong><span>${esc(d)}</span></li>`).join("")}</ol>`;
  },

  share(el, b, ctx) {
    const v = ctx.get(b.key) || {};
    el.innerHTML = `${head(b)}
      <div class="form-group"><label class="step-q" for="abShare1">What has genuinely changed for you this week?</label>
        <textarea id="abShare1" rows="4" data-f="text" placeholder="Share as much or as little as you like…"></textarea></div>
      <div class="form-group"><label class="step-q" for="abShare2">One thing I'll carry forward</label>
        <input type="text" id="abShare2" data-f="carry"></div>
      <label class="consent-check"><input type="checkbox" data-f="shareOk"><span>You may share what I wrote above on the website, first name only. Optional — you can say no.</span></label>`;
    el.querySelectorAll("[data-f]").forEach(inp => {
      const f = inp.dataset.f;
      if (inp.type === "checkbox") inp.checked = !!v[f]; else inp.value = v[f] || "";
      inp.addEventListener(inp.type === "checkbox" ? "change" : "input", () => {
        v[f] = inp.type === "checkbox" ? inp.checked : inp.value;
        ctx.set(b.key, { ...v });
      });
    });
  }
};
