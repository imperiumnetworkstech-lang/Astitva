// ===================== I AM – The Power Within (daily affirmations) =====================
// Source: "I AM – The Power Within" section (Murti Kerkar). Shown as a card on My
// Learning that opens a full-screen moment: one affirmation per screen, tap to continue.
// Saying them is recorded once a day on the user doc as affirmations: { lastDay, days }.
// This is separate from the module streak, which only counts completed modules.
// Members can also say them from the Affirm step of a 7-day module; both places
// share the same once-a-day record.
import { db, doc, updateDoc } from "./firebase-config.js";
import { dayKey } from "./course-logic.js";

export const AFFIRMATIONS = {
  title: "I AM – The Power Within",
  label: "My Daily Affirmations",
  opening: "I AM POWERFUL",
  openingSub: "I am blessed. I am lucky. I am abundant.",
  lines: [
    "I believe in myself.",
    "My destiny is beautiful.",
    "Everything is always working out for me.",
    "I am worthy of love, happiness and success.",
    "I welcome wealth, peace and prosperity.",
    "I trust myself and I trust my journey.",
    "I am creating a beautiful life every single day."
  ],
  closing: "I AM ENOUGH. I AM WORTHY. I AM BLESSED.",
  closingSub: "Repeat with belief. Practise with consistency. Live with gratitude.",
  motto: "Repeat. Believe. Practise. Become."
};

export function affirmationStatus(userData) {
  const a = userData.affirmations || {};
  return { saidToday: a.lastDay === dayKey(), days: a.days || 0 };
}

// Records today once, and keeps the caller's copy of the user doc in step.
export async function recordAffirmations(uid, userData) {
  const { saidToday, days } = affirmationStatus(userData);
  if (saidToday) return;
  const next = { lastDay: dayKey(), days: days + 1 };
  await updateDoc(doc(db, "users", uid), { affirmations: next });
  userData.affirmations = next;
}

export function affirmationsCardHtml(saidToday, days) {
  const A = AFFIRMATIONS;
  const practised = days ? `${days} day${days === 1 ? "" : "s"} practised` : "";
  return `
    <div class="affirm-card">
      <span class="affirm-ico"><i class="bi bi-stars"></i></span>
      <div class="affirm-text">
        <span class="today-label">${A.label}</span>
        <strong>${A.title}</strong>
        <span class="affirm-meta">${saidToday ? `<i class="bi bi-check-circle-fill"></i> Said today${practised ? ` · ${practised}` : ""}` : (practised || A.motto)}</span>
      </div>
      <button type="button" class="btn ${saidToday ? "btn-outline" : "btn-gold"} btn-sm" id="affirmOpen">${saidToday ? "Repeat" : "Begin"}</button>
    </div>`;
}

/**
 * Opens the full-screen affirmations.
 * saidToday: already recorded today, so the last screen doesn't record it again.
 * onSaid: async, called when the member taps "I said it today". If it throws, the
 * screen stays open so they can retry.
 */
export function openAffirmations({ saidToday, onSaid }) {
  const A = AFFIRMATIONS;
  const LAST = A.lines.length + 1; // 0 = opening, 1..n = lines, LAST = closing
  const previousFocus = document.activeElement;
  let screen = 0;

  const overlay = document.createElement("div");
  overlay.className = "affirm-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", A.title);
  overlay.innerHTML = `
    <button type="button" class="affirm-close" aria-label="Close"><i class="bi bi-x-lg"></i></button>
    <div class="affirm-dots" aria-hidden="true">${Array.from({ length: LAST + 1 }, () => "<span></span>").join("")}</div>
    <div class="affirm-stage" aria-live="polite"></div>`;
  document.body.appendChild(overlay);
  document.body.classList.add("no-scroll");

  const stage = overlay.querySelector(".affirm-stage");
  const close = () => {
    document.removeEventListener("keydown", onKey);
    overlay.remove();
    document.body.classList.remove("no-scroll");
    if (previousFocus && previousFocus.focus) previousFocus.focus();
  };

  function paint() {
    overlay.querySelectorAll(".affirm-dots span").forEach((d, i) => d.classList.toggle("on", i <= screen));
    if (screen === 0) {
      stage.innerHTML = `
        <button type="button" class="affirm-tap" data-next>
          <span class="affirm-kicker">${A.label}</span>
          <span class="affirm-big gold">${A.opening}</span>
          <span class="affirm-sub">${A.openingSub}</span>
          <span class="affirm-hint">Say it aloud, then tap to continue</span>
        </button>`;
    } else if (screen < LAST) {
      stage.innerHTML = `
        <button type="button" class="affirm-tap" data-next>
          <i class="bi bi-stars affirm-spark"></i>
          <span class="affirm-big">${A.lines[screen - 1]}</span>
          <span class="affirm-hint">${screen} of ${A.lines.length}</span>
        </button>`;
    } else {
      stage.innerHTML = `
        <div class="affirm-end">
          <span class="affirm-big gold">${A.closing.split(". ").map((s, i, all) => s + (i < all.length - 1 ? "." : "")).join("<br>")}</span>
          <span class="affirm-sub">${A.closingSub}</span>
          <span class="affirm-motto">${A.motto}</span>
          ${saidToday
            ? `<button type="button" class="btn btn-gold btn-block btn-lg" id="affirmDone">Close</button>`
            : `<button type="button" class="btn btn-gold btn-block btn-lg" id="affirmSaid"><i class="bi bi-check2-circle"></i> I said it today</button>`}
          <button type="button" class="btn btn-ghost btn-block" id="affirmAgain">Repeat from the start</button>
        </div>`;
      const said = stage.querySelector("#affirmSaid");
      if (said) said.addEventListener("click", async () => {
        said.disabled = true;
        try {
          await onSaid();
          close();
        } catch (e) {
          said.disabled = false;
          window.astitvaToast && window.astitvaToast("Couldn't save — check your connection and try again.", "error");
        }
      });
      const done = stage.querySelector("#affirmDone");
      if (done) done.addEventListener("click", close);
      stage.querySelector("#affirmAgain").addEventListener("click", () => { screen = 0; paint(); });
    }
    const first = stage.querySelector("button");
    if (first) first.focus({ preventScroll: true });
    const tap = stage.querySelector("[data-next]");
    if (tap) tap.addEventListener("click", () => { screen++; paint(); });
  }

  function onKey(e) {
    if (e.key === "Escape") close();
  }
  document.addEventListener("keydown", onKey);
  overlay.querySelector(".affirm-close").addEventListener("click", close);
  paint();
}
