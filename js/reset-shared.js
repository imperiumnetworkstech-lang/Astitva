// ===================== The Digital Life Reset: shared by its three pages =====================
// Answers live only in this browser. Nothing here is sent to the server, and the pages say so:
// keep it that way, or change what they promise.
export const KEYS = { course: "astitva_reset_course", assessment: "astitva_reset_assessment", blueprint: "astitva_reset_blueprint" };

export function load(key, empty) {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(key)) }; } catch (e) { return empty; }
}
export function save(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); return true; } catch (e) { return false; }
}
export function forgetEverything() {
  Object.values(KEYS).forEach(k => localStorage.removeItem(k));
}

export function esc(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML.replace(/"/g, "&quot;");
}
// "Messages I do not need" reads wrongly as "messages i do not need" mid-sentence.
export const lower = (str) => str.toLowerCase().replace(/\bi\b/g, "I").replace(/\bai\b/g, "AI");

// Copies text, or shows it in the box ready to copy when the browser won't allow it.
export async function copyText(text, button, box) {
  try {
    await navigator.clipboard.writeText(text);
    const was = button.textContent;
    button.textContent = "Copied";
    setTimeout(() => { button.textContent = was; }, 2500);
  } catch (e) {
    box.hidden = false;
    box.value = text;
    box.focus();
    box.select();
  }
}

// Links between the three pages.
export const resetTabs = (here) => `
  <nav class="rs-tabs" aria-label="The Digital Life Reset"><div class="container">
    <a href="challenge.html"><i class="bi bi-chevron-left" aria-hidden="true"></i> My course</a>
    ${[["reset.html", "Digital Reset"], ["reset-assessment.html", "Assessment"], ["blueprint.html", "My Blueprint"]]
      .map(([href, label]) => `<a href="${href}" ${href === here ? 'aria-current="page"' : ""}>${label}</a>`).join("")}
  </div></nav>`;

// 21 petals: one opens for each finished day.
const SLIM = "M0-66C-25-98-20-160 0-204 20-160 25-98 0-66Z";
export function petals21(done, now = 0) {
  const n = Array.from({ length: 21 }, (_, i) => done[i + 1]).filter(Boolean).length;
  return `<svg class="flower" viewBox="-215 -215 430 430" role="img" aria-label="${n} of 21 days complete">
    ${Array.from({ length: 21 }, (_, i) => `<path class="${done[i + 1] ? "fp" : i + 1 === now ? "fp now" : "fp-ghost"}" d="${SLIM}" transform="rotate(${(i * 360 / 21).toFixed(2)})"/>`).join("")}
    <text class="rs-count" y="6" text-anchor="middle">${n}</text><text class="fp-num" y="32" text-anchor="middle">of 21 days</text></svg>`;
}

// One petal per assessment pillar, clockwise from the top. grow(i) = petal length 0-1, cls(i) = its colour.
export const PETAL = "M0 0C-66-44-60-134 0-190C60-134 66-44 0 0Z";
export function pillarFlower(titles, { grow = () => 1, was = () => null, cls = () => "", sub = null, label }) {
  const parts = titles.map((title, i) => {
    const turn = i * 72, a = turn * Math.PI / 180;
    const x = Math.round(Math.sin(a) * 212), y = Math.round(-Math.cos(a) * 212);
    const side = i === 1 ? "start" : i === 4 ? "end" : "middle";
    const ty = i === 0 ? y - (sub ? 22 : 0) : i === 2 || i === 3 ? y + 14 : y;
    const tx = i === 1 ? x - 14 : i === 4 ? x + 14 : x;
    const before = was(i);
    return {
      petals: `<path class="fp-ghost" d="${PETAL}" transform="rotate(${turn})"/><path class="fp ${cls(i)}" d="${PETAL}" transform="rotate(${turn}) scale(${grow(i)})"/>${before === null ? "" : `<path class="fp-was" d="${PETAL}" transform="rotate(${turn}) scale(${before})"/>`}`,
      text: `<text x="${tx}" y="${ty}" text-anchor="${side}" class="${cls(i)}">${esc(title)}${sub ? `<tspan class="fp-num" x="${tx}" dy="30">${sub(i)}</tspan>` : ""}</text>`
    };
  });
  return `<svg class="flower" viewBox="-335 -262 670 510" role="img" aria-label="${esc(label)}">
    ${parts.map(p => p.petals).join("")}<circle class="fp-core" r="15"/>${parts.map(p => p.text).join("")}</svg>`;
}
