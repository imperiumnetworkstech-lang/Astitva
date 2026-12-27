// ===================== Courses page =====================
// courses.html        -> every course on sale (and any you've bought)
// courses.html#ID     -> that course: buy it, or, once bought, its lessons
import { call, friendlyError } from "./api.js";
import { watchAuth, refreshMe, ensureConsent } from "./auth.js";
import { toast } from "./main.js";
import { buy, WAITING_MESSAGE } from "./payment.js";
import { dayKey } from "./course-logic.js";
import { videoHtml } from "./module-player.js";
import { priceLabel, doneCount, loadShelf, openCourse } from "./courses.js";

const $ = (id) => document.getElementById(id);
const root = $("courseRoot");
let user = null, userData = {}, course = null, content = null;

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML.replace(/"/g, "&quot;");
}
const paragraphs = (text) => (text || "").split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join("");
const progress = () => (userData.courses || {})[course.id] || {};
const loaded = () => { $("pageLoader").style.display = "none"; };
const LOAD_ERROR = `<div class="empty-state"><h2>Couldn't load this page</h2><p>Please check your connection and reload.</p></div>`;

const id = location.hash.slice(1);
window.addEventListener("hashchange", () => location.reload());

watchAuth(async (u) => {
  user = u;
  try {
    if (user) {
      userData = user;
      await ensureConsent(user);
    }
    if (id) await showCourse(); else await renderShelf();
  } catch (e) {
    console.warn(e);
    root.innerHTML = LOAD_ERROR;
  }
  loaded();
}, (e) => { console.warn(e); root.innerHTML = LOAD_ERROR; loaded(); });

// ---------------- All courses ----------------
async function renderShelf() {
  const { courses, owned } = await loadShelf();
  root.innerHTML = `
    <header class="page-head"><div class="container center" style="max-width:680px;">
      <h1>Courses</h1>
      <p class="lede center">Watch a short lesson, then do something real with it.</p>
    </div></header>
    <section class="section"><div class="container">
      ${courses.length ? `<div class="course-shelf">${courses.map(c => {
        const mine = owned.has(c.id), done = doneCount(c, (userData.courses || {})[c.id]);
        return `
          <a class="shelf-card" href="#${c.id}">
            <img src="${esc(c.cover)}" alt="" loading="lazy">
            <div>
              <h2>${esc(c.title)}</h2>
              <p>${esc(c.summary)}</p>
              <span class="shelf-meta"><span>${c.lessons.length} lesson${c.lessons.length === 1 ? "" : "s"}</span><strong>${mine ? (done ? `${done} of ${c.lessons.length} done` : "Yours") : priceLabel(c)}</strong></span>
            </div>
          </a>`;
      }).join("")}</div>` : `
      <div class="empty-state"><h2>The first course is on its way</h2><p>Until then, start with a 7-day journey.</p><a href="journeys.html" class="btn">View Journeys</a></div>`}
    </div></section>`;
}

// ---------------- One course ----------------
async function showCourse() {
  const r = /^[a-z0-9]{4,40}$/.test(id) ? await openCourse(id) : { course: null };
  course = r.course;
  if (!course) {
    view(`<div class="empty-state"><h2>This course isn't available</h2><a href="courses.html" class="btn">See all courses</a></div>`);
    return;
  }
  document.title = `${course.title} — ASTITVA`;
  content = r.content;
  if (r.owned) renderLessons();
  else renderOffer();
}

function view(html) {
  root.innerHTML = `<div class="app-main"><div class="container narrow">${html}</div></div>`;
  window.scrollTo({ top: 0 });
}
const backLink = `<a href="courses.html" class="back-link"><i class="bi bi-chevron-left"></i>All courses</a>`;

// ---------------- Not bought yet ----------------
function renderOffer() {
  const n = course.lessons.length;
  view(`
    ${backLink}
    <img class="course-cover" src="${esc(course.cover)}" alt="">
    <div class="course-hero"><h1>${esc(course.title)}</h1><p class="lede">${esc(course.summary)}</p></div>
    <div class="card buy-card">
      ${user
        ? `<button class="btn btn-block btn-lg" id="buyBtn" type="button">Buy this course — ${priceLabel(course)}</button>`
        : `<a href="login.html#signup-course-${course.id}" class="btn btn-block btn-lg">Sign in to buy — ${priceLabel(course)}</a>`}
      <p class="form-hint center" style="margin:10px 0 0;">One-time payment. By paying you agree to the <a href="terms.html" style="text-decoration:underline;">Terms</a>, including how your 14-day right to cancel works.</p>
      <div class="form-error" id="buyMsg" role="alert" style="margin:14px 0 0;"></div>
    </div>
    <div style="margin-top:26px;">${paragraphs(course.about)}</div>
    <h2 class="section-label">${n} lesson${n === 1 ? "" : "s"}</h2>
    <ol class="timeline">${course.lessons.map((l, i) => `
      <li class="tl-item locked"><span class="tl-dot"><i class="bi bi-lock-fill"></i></span><div class="tl-body"><strong>${i + 1}. ${esc(l.title)}</strong><span>Opens when you buy the course</span></div></li>`).join("")}</ol>`);
  if (user) $("buyBtn").addEventListener("click", buyCourse);
}

function buyMessage(text) {
  $("buyMsg").textContent = text;
  $("buyMsg").classList.toggle("show", !!text);
}

async function buyCourse() {
  const btn = $("buyBtn");
  btn.disabled = true;
  buyMessage("");
  try {
    const result = await buy("course", course.id, { label: course.title, me: user, onConfirming: () => { btn.textContent = "Confirming your payment…"; } });
    if (result === "paid") {
      toast("Payment received. Your course is open.", "success");
      await showCourse();
      return;
    }
    if (result === "waiting") {
      btn.textContent = "Payment not confirmed yet";
      buyMessage(WAITING_MESSAGE);
      return;
    }
  } catch (e) {
    console.warn(e);
    buyMessage(["payments_off", "not_for_sale", "signed_out"].includes(e.code) ? friendlyError(e) : "We couldn't start the payment. You haven't been charged. Please try again.");
  }
  btn.disabled = false;
}

// ---------------- Bought: the lessons ----------------
// A lesson opens once the one before it is finished. Admins can open any.
function lessonStates() {
  const done = progress().done || {};
  let open = true;
  return course.lessons.map(l => {
    const state = done[l.id] ? "done" : open || user.access.admin ? "open" : "locked";
    if (!done[l.id]) open = false;
    return state;
  });
}

function renderLessons() {
  const states = lessonStates(), total = course.lessons.length;
  const done = states.filter(s => s === "done").length;
  const next = states.indexOf("open");
  view(`
    ${backLink}
    <div class="course-hero compact">
      <h1>${esc(course.title)}</h1>
      <div class="progress-line"><div style="width:${Math.round(done / total * 100)}%"></div></div>
      <div class="progress-meta"><span>${done} of ${total} lessons done</span></div>
    </div>
    ${next >= 0 ? `
    <div class="today-card">
      <span class="today-label">Lesson ${next + 1}</span>
      <h2>${esc(course.lessons[next].title)}</h2>
      <p>Watch the video, then do the tasks.</p>
      <button class="btn btn-block btn-lg" type="button" data-open="${next}">${done ? "Continue" : "Start the course"}</button>
    </div>` : `
    <div class="today-card rest"><span class="today-label"><i class="bi bi-check2-circle"></i> Course complete</span><h2>You did the work, not just the watching.</h2><p>Every lesson stays open, so come back whenever you like.</p></div>`}
    <h2 class="section-label">Lessons</h2>
    <ol class="timeline">${course.lessons.map((l, i) => {
      const st = states[i];
      return `
      <li class="tl-item ${st}" ${st === "locked" ? "" : `data-open="${i}" tabindex="0" role="button"`}>
        <span class="tl-dot">${st === "done" ? '<i class="bi bi-check-lg"></i>' : st === "open" ? i + 1 : '<i class="bi bi-lock-fill"></i>'}</span>
        <div class="tl-body"><strong>${esc(l.title)}</strong><span>${{ done: "Finished", open: "Open now", locked: "Opens after the lesson before" }[st]}</span></div>
      </li>`;
    }).join("")}</ol>
    ${paragraphs(course.about)}`);
  root.querySelectorAll("[data-open]").forEach(el => {
    el.addEventListener("click", () => renderLesson(Number(el.dataset.open)));
    if (el.tagName === "LI") el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); renderLesson(Number(el.dataset.open)); } });
  });
}

function renderLesson(i) {
  const lesson = course.lessons[i];
  const { video = "", note = "", tasks = [] } = content[lesson.id] || {};
  const saved = (progress().done || {})[lesson.id];
  const draftKey = `astitva_draft_${user.uid}_course_${course.id}_${lesson.id}`;
  let draft = {};
  try { draft = JSON.parse(localStorage.getItem(draftKey)) || {}; } catch (e) { /* none saved */ }
  const answers = { ...((saved && saved.answers) || {}), ...(draft.answers || {}) };
  let watched = !!saved || !!draft.watched;
  const keep = () => { try { localStorage.setItem(draftKey, JSON.stringify({ watched, answers })); } catch (e) { /* storage full or off */ } };

  view(`
    <button class="back-link" type="button" id="toLessons"><i class="bi bi-chevron-left"></i>${esc(course.title)}</button>
    <div class="course-hero compact"><h1>${esc(lesson.title)}</h1></div>
    ${videoHtml(video, lesson.title)}
    ${paragraphs(note)}
    <button class="btn btn-block btn-lg" type="button" id="watchedBtn">${tasks.length ? "I've watched it, show my tasks" : "I've watched it"}</button>
    <form id="taskForm" class="card" hidden>
      ${tasks.length ? `<h2 class="section-label" style="margin-top:0;">Now it's your turn</h2>` : ""}
      ${tasks.map(t => t.type === "write"
        ? `<div class="form-group"><label for="t${t.id}">${esc(t.text)}</label><textarea id="t${t.id}" data-task="${t.id}" rows="4" maxlength="5000">${esc(answers[t.id] || "")}</textarea></div>`
        : `<label class="consent-check"><input type="checkbox" data-task="${t.id}" ${answers[t.id] ? "checked" : ""}><span>${esc(t.text)}</span></label>`).join("")}
      <button class="btn btn-block btn-lg" type="submit" id="finishBtn" style="margin-top:14px;">${saved ? "Save my answers" : "Finish this lesson"}</button>
    </form>`);

  const showTasks = () => { $("watchedBtn").hidden = true; $("taskForm").hidden = false; };
  if (watched && tasks.length) showTasks();
  $("toLessons").addEventListener("click", renderLessons);
  $("watchedBtn").addEventListener("click", () => {
    watched = true;
    if (!tasks.length) { finish($("watchedBtn")); return; }
    keep();
    showTasks();
    $("taskForm").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("taskForm").addEventListener("input", (e) => {
    answers[e.target.dataset.task] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    keep();
  });
  $("taskForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const left = tasks.find(t => t.type === "write" ? !(answers[t.id] || "").trim() : !answers[t.id]);
    if (left) {
      toast(left.type === "write" ? "Write an answer first, even a short one." : "Do each task and tick it first.", "error");
      root.querySelector(`[data-task="${left.id}"]`).focus();
      return;
    }
    finish($("finishBtn"));
  });

  async function finish(btn) {
    btn.disabled = true;
    try {
      await call("lesson.done", { course: course.id, lesson: lesson.id, answers: Object.fromEntries(tasks.map(t => [t.id, answers[t.id]])), today: dayKey() });
      userData = await refreshMe();
      try { localStorage.removeItem(draftKey); } catch (e) { /* ignore */ }
      toast(saved ? "Saved." : lessonStates().includes("open") ? "Lesson finished. The next one is open." : "That was the last lesson. Well done.", "success");
      renderLessons();
    } catch (e) {
      console.warn(e);
      toast("Couldn't save — please try again. Your answers are still here.", "error");
      btn.disabled = false;
    }
  }
}
