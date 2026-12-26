// ===================== The Digital Life Reset: each day's experience =====================
// TOOLS[day](a) lists what to show, in order. "a" reads the saved answers. Every part has a name
// under which its answer is kept, so later days, the book and the Blueprint can use it.
import { CHOICES as C, PROMISE_LINES } from "./reset-data.js";
import { esc, lower } from "./reset-shared.js";

const h = (text) => ({ type: "h", text });
const p = (text) => ({ type: "p", text });
const chips = (key, list, max = 99) => ({ type: "chips", key, list, max });
const one = (key, list) => ({ type: "chips", key, list, max: 1 });
const slide = (key, label, min, max, start, unit = "") => ({ type: "slide", key, label, min, max, start, unit });
const write = (key, label, rows = 1) => ({ type: "write", key, label, rows });
const say = (title, text) => ({ type: "say", title, text }); // text is a function: it follows what you type
const timer = (title, seconds, text) => ({ type: "timer", title, seconds, text });
const deeper = (...parts) => ({ type: "deeper", parts });

export const reader = (answers) => ({
  all: (k) => Array.isArray(answers[k]) ? answers[k] : [],
  first: (k) => Array.isArray(answers[k]) ? answers[k][0] : undefined,
  text: (k) => typeof answers[k] === "string" ? answers[k].trim() : "",
  num: (k, start = null) => typeof answers[k] === "number" ? answers[k] : start
});
const join = (list) => lower(list.join(", "));
const sentence = (text) => /[.!?…]$/.test(text) ? text : `${text}.`;
const sized = (list, text) => list.length ? `${text}${join(list)}. ` : "";

export const TOOLS = {
  1: (a) => [
    h("Three tokens each time"),
    p("Where I most want my attention to go"), chips("want", C.areas, 3),
    p("Where most of my attention goes today"), chips("gets", C.areas, 3),
    say("The gap, gently", () => {
      const want = a.all("want"), gets = a.all("gets");
      if (!want.length || !gets.length) return "Choose up to three in each list to see it.";
      return sized(want.filter(x => gets.includes(x)), "Already getting your attention and wanted: ")
        + sized(want.filter(x => !gets.includes(x)), "Wanted, but waiting for more of your attention: ")
        + sized(gets.filter(x => !want.includes(x)), "Getting a lot of attention today: ")
        + "This is not a score. It is simply the difference between the life you want to give attention to and the life receiving it.";
    })
  ],
  2: (a) => [
    ...C.triggers.flatMap(([name]) => [h(name), one(`pull ${name}`, ["Rarely", "Sometimes", "Often"])]),
    say("What this suggests", () => {
      const often = oftenPulled(a);
      return often.length
        ? `You said ${lower(often.map(t => t[0]).join(" and "))} pull${often.length > 1 ? "" : "s"} you often. ${often.map(t => `When it is ${lower(t[0])}, you may need ${t[1]}.`).join(" ")} These are patterns, not a diagnosis.`
        : "Tap how often each one pulls you. When you notice a trigger, ask what you actually need.";
    })
  ],
  3: (a) => [
    slide("scroll", "On a typical day, how long do I scroll when I would rather not?", 0, 300, 60, " minutes"),
    say("Over a year", () => {
      const m = a.num("scroll", 60), hours = Math.round(m * 365 / 60);
      return `${m} minutes a day is about ${hours} hours a year, or roughly ${(hours / 16).toFixed(1)} waking days. No judgement. It is simply your own time.`;
    }),
    p("What could some of it become? (choose up to two)"), chips("swap", C.swaps.map(s => s[0]), 2),
    ...(a.all("swap").length ? [say("Even a part of it", () => `${a.all("swap").map(s => {
      const mins = C.swaps.find(x => x[0] === s)[1];
      return `${Math.floor(a.num("scroll", 60) / mins * 365)} times a year for ${lower(s)} (${mins} minutes each)`;
    }).join(", or ")}.`)] : [])
  ],
  4: (a) => [
    p("Open your own feed now. Look at the first three posts."),
    ...[1, 2, 3].flatMap(i => [h(`Post ${i}`), p("It is mostly…"), one(`post ${i}`, C.posts), p("It makes me feel…"), one(`feel ${i}`, C.feelings)]),
    say("What I noticed", () => {
      const kinds = [1, 2, 3].map(i => a.first(`post ${i}`)).filter(Boolean);
      if (!kinds.length) return "Tap what each post is and how it makes you feel.";
      const count = (x) => kinds.filter(k => k === x).length, most = [...kinds].sort((x, y) => count(y) - count(x))[0];
      const hard = [1, 2, 3].filter(i => ["Envious", "Angry", "Anxious"].includes(a.first(`feel ${i}`))).length;
      return `Mostly: ${lower(most)}.${hard ? ` ${hard} of the 3 left me feeling envious, angry or anxious. That is worth knowing, and you can change what you see.` : ""}`;
    }),
    p("I want my digital world to show me more of (up to three)"), chips("feed", ["Learning", "Nature", "Friends and family", "Creativity", "Health", "Humour", "Local things"], 3)
  ],
  5: (a) => [
    ...C.alerts.flatMap(n => [h(n), one(`alert ${n}`, C.when)]),
    say("Your sort", () => {
      const now = alerts(a, "Now"), never = alerts(a, "Never");
      return (sized(now, "Worth interrupting you: ") + (never.length ? `You could switch off today: ${join(never)}.` : "")) || "Tap now, later or never for each.";
    })
  ],
  6: () => [
    timer("Five quiet minutes", 300, "Sit, look outside, stretch or rest. No screen and no goal. Whatever happens is fine."),
    h("What I noticed"), p("After your quiet minutes, tap what applies. All answers are fine."), chips("quiet", C.noticed, 3)
  ],
  7: (a) => [
    p("Optional digital things I will reduce for a day (up to three). Essential tools stay."), chips("reduce", C.reduce, 3),
    ...C.cards.flatMap(([name, list]) => [h(name), one(`card ${name}`, list)]),
    say("My 24 hours", () => {
      const picked = C.cards.filter(([n]) => a.first(`card ${n}`)).map(([n]) => `${n}: ${lower(a.first(`card ${n}`))}`);
      return picked.length ? `${sized(a.all("reduce"), "I will reduce: ")}${picked.join(". ")}.` : "Pick one card in each area to see your plan.";
    })
  ],
  8: (a) => [
    p("The moments I usually fill with a screen (up to three)"), chips("gaps", C.gaps, 3),
    ...(a.all("gaps").length ? [p("Today I will leave this one empty"), one("empty gap", a.all("gaps"))] : []),
    slide("gap before", "Before: how uncomfortable do I expect it to be?", 0, 10, 5, " out of 10"),
    slide("gap after", "After: how uncomfortable was it, really?", 0, 10, 5, " out of 10"),
    say("Expected and real", () => {
      const before = a.num("gap before"), after = a.num("gap after");
      if (before === null || after === null) return "Set both sliders after you try it.";
      return after < before ? "It was easier than you expected. Our minds often predict that stillness is worse than it is."
        : after > before ? "It was harder than you expected, and that is fine. Notice what came up." : "It was about what you expected.";
    })
  ],
  9: (a) => [
    p("What I will make"), one("make", C.make), p("How big"), one("make size", C.sizes),
    write("make needs", "What I need"), write("make done", "Finished looks like"),
    say("My project", () => a.first("make")
      ? `${a.first("make")}${a.first("make size") ? ` (${lower(a.first("make size"))})` : ""}.${a.text("make needs") ? ` I need: ${sentence(a.text("make needs"))}` : ""}${a.text("make done") ? ` Finished looks like: ${sentence(a.text("make done"))}` : ""}`
      : "Choose a project to begin.")
  ],
  10: (a) => [
    p("Who I want to reconnect with"), one("person", C.people), write("person name", "Their name (optional)"),
    p("How I will give my attention (up to three)"), chips("person how", C.attention, 3), p("When"), one("person when", C.soon),
    say("My plan", () => a.first("person")
      ? `${a.first("person when") || "Today"} I will give ${who(a)} 20 to 30 minutes of whole attention${a.all("person how").length ? `: ${join(a.all("person how"))}` : ""}.`
      : "Choose who, how and when.")
  ],
  11: (a) => [
    write("letter to", "Who it is for"),
    p("What I would like to include (up to three)"), chips("letter parts", Object.keys(C.letter), 3),
    ...(a.all("letter parts").length ? [say("Starter lines, if they help", () => a.all("letter parts").map(x => C.letter[x]).join("  "))] : []),
    deeper(write("letter draft", "Draft it here (optional, you can write it by hand)", 8))
  ],
  12: () => [
    p("My place or activity"), one("place", C.places),
    ...C.senses.map(([sense, q]) => say(sense, () => q)),
    p("Afterwards: my favourite sense today"), one("sense", C.senses.map(s => s[0])),
    write("sense found", "My favourite discovery", 2)
  ],
  13: (a) => [
    p("Activity"), one("move", C.outdoors), slide("move time", "How long?", 10, 90, 30, " minutes"), p("How hard"), one("move effort", C.effort),
    say("My plan", () => a.first("move")
      ? `${a.first("move")}, ${a.num("move time", 30)} minutes, ${lower(a.first("move effort") || "Steady")}. Choose something that suits your body and abilities.` : "Choose an activity."),
    p("Afterwards: what it added"), chips("move added", C.added, 3)
  ],
  14: (a) => [
    ...C.day.flatMap(([q, list]) => [h(q), one(`day ${q}`, list)]),
    say("My day", () => {
      const labels = ["Morning", "Body", "People", "Learn or create", "Evening rest", "Tools that help"];
      const lines = C.day.map(([q], i) => a.first(`day ${q}`) ? `${labels[i]}: ${lower(a.first(`day ${q}`))}.` : "").filter(Boolean);
      return lines.join(" ") || "Tap an answer to each question.";
    })
  ],
  15: (a) => [
    p("Where I notice myself comparing (up to three)"), chips("compare", C.compare, 3),
    slide("compare pull", "How strongly does it pull me?", 0, 10, 4, " out of 10"),
    p("What I will do instead (up to two)"), chips("compare instead", C.instead, 2),
    say("One lens to try", () => "The next time you compare, ask: what is visible? what is claimed? what is supported? what is unknown? You are seeing a selected moment, not a whole life."),
    say("What I noticed", () => a.all("compare").length ? `Comparing mostly around ${join(a.all("compare"))}, at strength ${a.num("compare pull", 4)} out of 10. Noticing is the first step.` : "Tap where you compare.")
  ],
  16: (a) => [
    write("claim", "A claim I have seen or heard recently", 2),
    ...C.truth.flatMap(([q, list]) => [h(q), one(`claim ${q}`, list)]),
    write("claim unsure", "What is still uncertain (optional)"),
    say("What your answers say", () => {
      const answers = C.truth.map(([q]) => a.first(`claim ${q}`)).filter(Boolean);
      if (answers.length < 3) return "Answer at least three questions to see.";
      const careful = ["Someone anonymous", "Not sure", "A quote", "None that I can see", "No", "I don't know", "I have not looked yet"];
      return answers.filter(x => careful.includes(x)).length >= 2
        ? "Several answers suggest this is worth checking before you rely on it or share it. That is not the same as it being false. It means you do not yet know."
        : "Your answers suggest reasonable grounds. Even then, a second independent source is a good habit.";
    })
  ],
  17: () => [
    p("My task"), one("ai task", C.aiTasks),
    say("The order", () => "1. Try it yourself first. 2. Then use an AI tool to improve what you made. 3. Check anything important. Do not put private or sensitive details into an AI tool."),
    p("What AI added"), chips("ai added", C.aiAdded, 2), p("Mistakes"), one("ai mistakes", C.aiMistakes),
    slide("ai understood", "How much did I understand better?", 0, 10, 5, " out of 10"), p("Next time"), chips("ai next", C.aiNext, 2)
  ],
  18: (a) => [
    p("The kinds of app I open without meaning to (up to four)"), chips("apps", C.apps, 4), p("My three changes"), chips("changes", C.changes, 3),
    say("My makeover", () => a.all("changes").length ? `${a.all("changes").join(". ")}.` : "Choose three changes to make today.")
  ],
  19: (a) => [
    p("Three areas that need a boundary"), chips("boundaries", Object.keys(C.boundaries), 3),
    ...a.all("boundaries").flatMap(area => [h(area), one(`rule ${area}`, C.boundaries[area]), slide(`real ${area}`, "How realistic does this feel?", 0, 10, 6, " out of 10")]),
    say("My boundaries", () => a.all("boundaries").length
      ? `${a.all("boundaries").map(area => `${area}: ${a.first(`rule ${area}`) ? lower(a.first(`rule ${area}`)) : "…"}`).join(". ")}. If a rule feels under 5, make it smaller.` : "Choose three areas.")
  ],
  20: (a) => [
    p("Technology I will use on purpose"), chips("tech use", C.techUse, 3), p("Habits I will reduce"), chips("tech reduce", C.techReduce, 3),
    p("The role I want AI to play"), one("ai role", C.aiRole),
    say("So far", () => (sized(a.all("tech use"), "I use technology for ") + sized(a.all("tech reduce"), "I am reducing ") + (a.first("ai role") ? `AI is ${lower(a.first("ai role"))}.` : "")) || "Tap your choices to see them together."),
    deeper(p("People I want to stay connected with"), chips("connections", C.connections, 3), p("Offline joys"), chips("offline", C.offline, 3), p("Skills I want to develop"), chips("skills", C.skills, 3))
  ],
  21: (a) => [
    h("Where my attention goes now"), p("The three areas getting most of my attention today"), chips("gets now", C.areas, 3),
    say("Day 1 and now", () => {
      const want = a.all("want"), now = a.all("gets now");
      if (!want.length || !now.length) return "Compare with your Day 1 choices once you have picked.";
      const match = (list) => list.filter(x => want.includes(x)).length;
      return `${match(now)} of your ${now.length} area${now.length === 1 ? "" : "s"} now match${match(now) === 1 ? "es" : ""} what you wanted on Day 1.${match(now) > match(a.all("gets")) ? " That is a change you made." : ""}`;
    }),
    h("My 30-day change"), write("change", "One change I will continue for 30 days is…", 2), p("When old habits return, I will"), one("return", C.returnTo),
    h("My Life Promise: tap the lines that are yours"), chips("promise", PROMISE_LINES), write("promise own", "A line of my own"),
    deeper(p("I want more time for"), chips("more time", C.areas, 2), p("I want less of"), chips("less", C.less, 2), p("I will use technology to"), chips("tech to", C.techTo, 2),
      p("I will protect my attention by"), chips("protect", C.protect, 2), write("reconnect", "I want to reconnect with…"), write("experience", "I want to experience…"), write("create", "I want to create…"))
  ]
};

const oftenPulled = (a) => C.triggers.filter(([name]) => a.first(`pull ${name}`) === "Often");
const alerts = (a, when) => C.alerts.filter(n => a.first(`alert ${n}`) === when);
const who = (a) => a.text("person name") || lower(a.first("person"));

// ---------------- Everything found in the 21 days, as [title, text] ----------------
export function bookPages(a) {
  const list = (k) => a.all(k).join(", "), out = [];
  const add = (title, ...lines) => { const text = lines.filter(Boolean).join("\n"); if (text) out.push([title, text]); };
  const row = (label, value) => value ? `${label}: ${value}` : "";
  add("Where my attention goes", row("I want my attention to go to", list("want")), row("Most of it went on Day 1 to", list("gets")), row("Most of it goes now to", list("gets now")));
  add("My triggers", row("Pulled most often by", oftenPulled(a).map(t => t[0]).join(", ")));
  if (a.num("scroll") !== null) add("My time swap", `${a.num("scroll")} minutes a day is about ${Math.round(a.num("scroll") * 365 / 60)} hours a year.`, row("I could swap some for", list("swap")));
  add("What I want my feed to show me", list("feed"));
  add("Notifications I can switch off", alerts(a, "Never").join(", "));
  add("My five quiet minutes", list("quiet"));
  add("My 24-hour experiment", row("Reduced", list("reduce")));
  add("Something I made", list("make"), row("Finished looks like", a.text("make done")));
  if (a.first("person")) add("My connection", `Someone I chose to give my whole attention: ${who(a)}.`);
  add("My favourite discovery", a.text("sense found"));
  if (a.first("move")) add("How I move", `${a.first("move")}, ${a.num("move time", 30)} minutes`);
  add("My comparison triggers", list("compare"));
  add("My phone makeover", list("changes"));
  add("My boundaries", ...a.all("boundaries").map(area => row(area, a.first(`rule ${area}`))));
  add("My digital life", row("Technology I use on purpose", list("tech use")), row("Habits I am reducing", list("tech reduce")), row("AI is", list("ai role")), row("Staying connected with", list("connections")), row("Offline joys", list("offline")), row("Skills to develop", list("skills")));
  add("My 30-day promise", row("I want more time for", list("more time")), row("I want less of", list("less")), row("I will use technology to", list("tech to")), row("I will protect my attention by", list("protect")),
    row("I want to reconnect with", a.text("reconnect")), row("I want to experience", a.text("experience")), row("I want to create", a.text("create")), row("When old habits return, I will", list("return")), row("One change I will continue for 30 days", a.text("change")));
  add("My Life Promise", ...a.all("promise"), a.text("promise own"));
  return out;
}

// ---------------- Drawing the parts ----------------
export function toolsHtml(parts, answers, open) {
  const a = reader(answers);
  return parts.map((t, i) => {
    const id = `rs-${(t.key || "").replace(/[^a-z0-9]+/gi, "-")}`;
    switch (t.type) {
      case "h": return `<h3>${esc(t.text)}</h3>`;
      case "p": return `<p class="rs-ask">${esc(t.text)}</p>`;
      case "chips": {
        const asked = [...parts.slice(0, i)].reverse().find(x => x.text && x.type !== "say");
        return `<div class="rs-chips" role="group" aria-label="${esc(asked ? asked.text : "Choose")}">${t.list.map(x => `<button type="button" class="rs-chip" data-chip="${esc(t.key)}" data-max="${t.max}" data-value="${esc(x)}" aria-pressed="${a.all(t.key).includes(x)}">${esc(x)}</button>`).join("")}</div>`;
      }
      case "slide": {
        const v = a.num(t.key, t.start);
        return `<div class="rs-slide"><label for="${id}">${esc(t.label)}</label><input type="range" id="${id}" data-slide="${esc(t.key)}" data-unit="${esc(t.unit)}" min="${t.min}" max="${t.max}" value="${v}" aria-valuetext="${v}${esc(t.unit)}"><output for="${id}">${v}${esc(t.unit)}</output></div>`;
      }
      case "write": {
        const v = esc(answers[t.key] || "");
        return `<div class="form-group"><label for="${id}">${esc(t.label)}</label>${t.rows > 1 ? `<textarea id="${id}" data-write="${esc(t.key)}" rows="${t.rows}">${v}</textarea>` : `<input type="text" id="${id}" data-write="${esc(t.key)}" value="${v}">`}</div>`;
      }
      case "say": return `<div class="rs-say"><strong>${esc(t.title)}</strong><span data-say="${esc(t.title)}">${esc(t.text())}</span></div>`;
      case "timer": return `<div class="rs-timer timer"><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p><div class="timer-ring"><div class="timer-time">${clock(t.seconds)}</div></div><button type="button" class="btn" data-timer="${t.seconds}">Start</button><p role="status"></p></div>`;
      case "deeper": return `<details class="rs-more" ${open ? "open" : ""}><summary>Want to go deeper? (optional)</summary>${toolsHtml(t.parts, answers)}</details>`;
    }
  }).join("");
}
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
