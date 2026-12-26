// ===================== My Digital Life Blueprint: the gift from the Digital Life Reset =====================
// Starts from the answers given in the 21 days, if there are any. Kept only in this browser.
import { toast } from "./main.js";
import { CHOICES as C } from "./reset-data.js";
import { reader } from "./reset-tools.js";
import { KEYS, load, save, esc, copyText, resetTabs } from "./reset-shared.js";

const SECTIONS = [
  { key: "attention", title: "My attention priorities", about: "Where I want my attention to go most (up to three).", list: C.areas, max: 3, write: ["What I will protect time for…"] },
  { key: "triggers", title: "My habit triggers", about: "What most often pulls me to my phone (up to three).", list: C.triggers.map(t => t[0]), max: 3, write: ["When I notice the pull, I will instead…"] },
  { key: "content", title: "My content choices", about: "What I want my digital world to show me more of (up to four).", list: ["Learning", "Nature", "Friends and family", "Creativity", "Health", "Humour", "Local things"], max: 4, write: ["Something I will mute, unfollow or switch off…"] },
  { key: "offline", title: "My offline discoveries", about: "What I want to keep experiencing away from a screen (up to four).", list: ["Walks", "Cooking", "Reading", "Making things", "Sport", "Time outdoors", "Real conversations", "Letters"], max: 4, write: ["A favourite discovery from the journey…"] },
  { key: "boundaries", title: "My personal boundaries", about: "Three kind rules I give myself.", write: ["Boundary 1, for example: phone away at meals", "Boundary 2, for example: no phone for the first 30 minutes", "Boundary 3, for example: notifications off while I focus"] },
  { key: "ai", title: "My approach to AI and independent thinking", about: "How I want to use AI and information (up to three).", list: ["Try it myself first", "Check important claims", "Use two independent sources", "No private details in AI tools", "Use it as a tutor", "Use it sparingly"], max: 3, write: ["The role I want AI to play in my life…"] },
  { key: "plan", title: "My 30-day plan", about: "Small and real.", write: ["One change I will keep for 30 days", "When an old habit returns, I will…", "Someone I will share this with, or where I will keep it"] }
];
const PROMISE = [
  "I will use technology with purpose. I will make room for my thoughts, my relationships, my health, my creativity and my experiences.",
  "I will not allow every notification, trend or online opinion to decide where my attention goes.",
  "I don't need to reject the modern world. I choose to take part in it consciously.",
  "My attention is valuable. My time is part of my life. I choose how I use both."
];

const root = document.getElementById("resetRoot");
const S = load(KEYS.blueprint, { picked: {}, words: {}, name: "", signed: "" });
const untouched = !Object.keys(S.picked).length && !Object.keys(S.words).length;
const brought = untouched && fromTheJourney();
let warned = false;
function keep() {
  if (save(KEYS.blueprint, S) || warned) return;
  warned = true;
  toast("This browser isn't letting us save. Copy your Blueprint before you close the page.", "error");
}

function fromTheJourney() {
  const a = reader(load(KEYS.course, { answers: {} }).answers);
  const pick = (key, list) => { if (list.length) S.picked[key] = list; };
  const put = (key, i, text) => { if (text) (S.words[key] ||= [])[i] = text; };
  pick("attention", a.all("want"));
  pick("triggers", C.triggers.map(t => t[0]).filter(t => a.first(`pull ${t}`) === "Often").slice(0, 3));
  pick("content", a.all("feed"));
  pick("offline", a.all("offline").filter(x => SECTIONS[3].list.includes(x)));
  put("offline", 0, a.text("sense found"));
  a.all("boundaries").forEach((area, i) => put("boundaries", i, a.first(`rule ${area}`) && `${area}: ${a.first(`rule ${area}`)}`));
  put("ai", 0, a.first("ai role"));
  put("plan", 0, a.text("change"));
  put("plan", 1, a.first("return"));
  return !!(Object.keys(S.picked).length || Object.keys(S.words).length);
}

root.innerHTML = `
  ${resetTabs("blueprint.html")}
  <section class="la-hero bp-hero"><div class="container">
    <h1>My Digital Life Blueprint</h1>
    <p class="lede">A calm, personal record of the digital life you want, and the life it makes room for. It is yours alone. Everything you tap or write stays on this device, and you can change it whenever you like.</p>
    ${brought ? `<p class="bp-brought">We've started it with your answers from the 21 days. Change anything you like.</p>` : ""}
  </div></section>
  <div class="container bp">
    <div>${SECTIONS.map((s, n) => `
      <section class="bp-part"><h2>${esc(s.title)}</h2><p>${esc(s.about)}</p>
        ${s.list ? `<div class="rs-chips" role="group" aria-label="${esc(s.about)}">${s.list.map(x => `<button type="button" class="rs-chip" data-part="${n}" data-value="${esc(x)}" aria-pressed="${(S.picked[s.key] || []).includes(x)}">${esc(x)}</button>`).join("")}</div>` : ""}
        ${s.write.map((q, i) => `<div class="form-group"><label for="b${n}-${i}">${esc(q)}</label><textarea id="b${n}-${i}" data-part="${n}" data-i="${i}" rows="${s.list ? 3 : 1}">${esc((S.words[s.key] || [])[i] || "")}</textarea></div>`).join("")}
      </section>`).join("")}
    </div>
    <aside class="bp-promise">
      <h2>The ASTITVA promise</h2>
      ${PROMISE.map(p => `<p>${esc(p)}</p>`).join("")}
      <form id="sign"><div class="form-group"><label for="name">My name</label><input type="text" id="name" autocomplete="name" value="${esc(S.name)}"></div>
        <button type="submit" class="btn">Sign my promise</button></form>
      <div id="signature" aria-live="polite"></div>
    </aside>
    <section class="bp-keep"><h2>Keep a copy</h2>
      <p>Print it or save it as a PDF, or copy it as plain text and paste it into a note, an email to yourself, or a message to someone you trust.</p>
      <div class="rs-actions"><button type="button" class="btn" id="print">Print or save as PDF</button><button type="button" class="btn" id="copy">Copy my Blueprint</button></div>
      <textarea id="copyBox" class="rs-copybox" readonly hidden aria-label="My Blueprint as text"></textarea>
      <p class="rs-note">Life education, not therapy or medical advice. If your screen use feels out of control or affects your health, sleep, mood or relationships, please talk to your doctor or a qualified professional.</p></section>
  </div>`;

const nameBox = document.getElementById("name"), grow = (t) => { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 4}px`; };
root.querySelectorAll("textarea[data-part]").forEach(grow);

function drawSignature() {
  const box = document.getElementById("signature");
  document.getElementById("sign").hidden = !!S.signed;
  box.innerHTML = S.signed ? `<p class="bp-sig">${esc(S.name)}</p><p>${esc(S.signed)}</p><button type="button" class="btn btn-ghost" id="unsign">Clear signature</button>` : "";
  if (S.signed) document.getElementById("unsign").addEventListener("click", () => { S.signed = ""; keep(); drawSignature(); nameBox.focus(); });
}
drawSignature();

root.addEventListener("click", (e) => {
  const chip = e.target.closest("[data-value]");
  if (!chip) return;
  const { key, max } = SECTIONS[chip.dataset.part], x = chip.dataset.value, picked = S.picked[key] || [];
  if (!picked.includes(x) && picked.length >= max) return toast(`Choose up to ${max}. Tap one to swap it.`);
  S.picked[key] = picked.includes(x) ? picked.filter(p => p !== x) : [...picked, x];
  chip.setAttribute("aria-pressed", S.picked[key].includes(x));
  keep();
});
root.addEventListener("input", (e) => {
  if (e.target === nameBox) S.name = nameBox.value;
  else if (e.target.dataset.part) { (S.words[SECTIONS[e.target.dataset.part].key] ||= [])[e.target.dataset.i] = e.target.value; grow(e.target); }
  else return;
  keep();
});
document.getElementById("sign").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!S.name.trim()) { toast("Write your name first."); nameBox.focus(); return; }
  S.signed = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  keep();
  drawSignature();
});
document.getElementById("print").addEventListener("click", () => window.print());
document.getElementById("copy").addEventListener("click", (e) => copyText(asText(), e.target, document.getElementById("copyBox")));

function asText() {
  const parts = SECTIONS.map(s => {
    const words = (S.words[s.key] || []).map((w, i) => (w || "").trim() && `${s.write[i].split(",")[0].replace(/…$/, "")}: ${w.trim()}`).filter(Boolean);
    const lines = [(S.picked[s.key] || []).join(", "), ...words].filter(Boolean);
    return lines.length && `${s.title}\n${lines.join("\n")}`;
  }).filter(Boolean);
  return ["MY DIGITAL LIFE BLUEPRINT", S.name, ...parts, `The ASTITVA promise\n${PROMISE.join("\n")}`, S.signed && `Signed ${S.name}, ${S.signed}`].filter(Boolean).join("\n\n");
}
