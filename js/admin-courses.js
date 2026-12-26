// ===================== Admin: build, publish and manage courses =====================
// The editor keeps the whole course in `draft` and saves it in one go.
import { call, friendlyError } from "./api.js";
import { toast } from "./main.js";
import { parseVideo } from "./videos.js";
import { videoHtml } from "./module-player.js";
import { CURRENCIES, priceLabel } from "./courses.js";

const $ = (id) => document.getElementById(id);
const esc = (str) => {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML.replace(/"/g, "&quot;");
};
const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 12);
const COVERS = { "asset/area-self.webp": "Self", "asset/area-relationships.webp": "Relationships", "asset/area-purpose.webp": "Purpose", "asset/area-life.webp": "Life" };

let courses = [], members = []; // members: who has (or had) access to which course
export const courseList = () => courses;
let draft = null;   // the course being edited
let dirty = false;

window.addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });

export async function refreshCourses() {
  try {
    ({ courses, members } = await call("admin.courses"));
  } catch (e) {
    $("coursesList").innerHTML = `<p style="color:var(--danger);">Couldn't load your courses. Please reload the page.</p>`;
    return;
  }
  renderList();
  renderAccess();
}

// ---------------- Course list ----------------
function renderList() {
  $("coursesList").innerHTML = courses.length ? courses.map(c => {
    const buyers = members.filter(p => p.courseId === c.id && p.active).length;
    return `
      <div class="ac-row">
        <img src="${esc(c.cover)}" alt="">
        <div class="ac-info">
          <strong>${esc(c.title || "Untitled course")}</strong>
          <span>${c.lessons.length} lesson${c.lessons.length === 1 ? "" : "s"} · ${c.price ? priceLabel(c) : "no price yet"} · ${buyers} member${buyers === 1 ? "" : "s"} with access</span>
        </div>
        <span class="badge ${c.published ? "badge-success" : "badge-lock"}">${c.published ? "On sale" : "Draft"}</span>
        <div class="ac-actions">
          <a class="btn btn-sm btn-ghost" href="courses.html#${c.id}" target="_blank">View</a>
          <button class="btn btn-sm" type="button" data-edit="${c.id}">Edit</button>
        </div>
      </div>`;
  }).join("") : `<p class="form-hint" style="font-size:.9rem;">No courses yet. Create your first one.</p>`;
  $("coursesList").querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => openEditor(b.dataset.edit, b)));
}

$("courseNew").addEventListener("click", () => {
  if (!okToLeave()) return;
  draft = { id: newId(), isNew: true, title: "", summary: "", about: "", cover: "asset/area-self.webp", price: "", currency: "GBP", published: false, lessons: [blankLesson()] };
  dirty = false;
  renderEditor();
  $("ceTitle").focus();
});

const blankLesson = () => ({ id: newId(), title: "", video: "", note: "", tasks: [blankTask()] });
const blankTask = () => ({ id: newId(), type: "tick", text: "" });
const okToLeave = () => !dirty || confirm("You have changes that aren't saved. Leave them behind?");

async function openEditor(id, btn) {
  if (!okToLeave()) return;
  btn.disabled = true;
  try {
    const { content } = await call("admin.course.content", { id });
    const c = courses.find(x => x.id === id);
    draft = { ...c, lessons: c.lessons.map(l => {
      const x = content[l.id] || {};
      return { id: l.id, title: l.title, video: x.video || "", note: x.note || "", tasks: (x.tasks || []).map(t => ({ ...t })) };
    }) };
    dirty = false;
    renderEditor();
    $("courseEditor").scrollIntoView({ behavior: "smooth" });
  } catch (e) {
    toast("Couldn't open that course — please try again.", "error");
  }
  btn.disabled = false;
}

function closeEditor() {
  draft = null;
  dirty = false;
  $("courseEditor").innerHTML = "";
}

// ---------------- Editor ----------------
function renderEditor() {
  const ownCover = !COVERS[draft.cover];
  $("courseEditor").innerHTML = `
    <form class="card ce" novalidate>
      <h2>${draft.isNew ? "New course" : "Edit course"}</h2>
      <div class="form-group"><label for="ceTitle">Course name</label><input type="text" id="ceTitle" data-f="title" maxlength="90" value="${esc(draft.title)}" placeholder="e.g. Find Your Purpose"></div>
      <div class="form-group"><label for="ceSummary">One line about it</label><input type="text" id="ceSummary" data-f="summary" maxlength="160" value="${esc(draft.summary)}" placeholder="Shown on the course card"></div>
      <div class="form-group"><label for="ceAbout">Full description</label><textarea id="ceAbout" data-f="about" rows="4" maxlength="3000" placeholder="What it covers and who it's for">${esc(draft.about)}</textarea></div>
      <div class="video-form-row">
        <div class="form-group"><label for="cePrice">Price</label><input type="number" id="cePrice" data-f="price" min="1" step="0.01" inputmode="decimal" value="${esc(draft.price)}"></div>
        <div class="form-group"><label for="ceCurrency">Currency</label><select id="ceCurrency" data-f="currency">${Object.entries(CURRENCIES).map(([k, s]) => `<option value="${k}" ${k === draft.currency ? "selected" : ""}>${s} ${k}</option>`).join("")}</select></div>
      </div>
      <div class="ce-cover">
        <img src="${esc(draft.cover)}" alt="Cover photo">
        <div>
          <div class="form-group"><label for="ceCover">Cover photo</label><select id="ceCover">
            ${Object.entries(COVERS).map(([src, name]) => `<option value="${src}" ${src === draft.cover ? "selected" : ""}>${name} photo</option>`).join("")}
            ${ownCover ? `<option value="own" selected>Your photo</option>` : ""}</select></div>
          <div class="form-group"><label for="ceCoverFile">Or upload your own</label><input type="file" id="ceCoverFile" accept="image/*"></div>
        </div>
      </div>
      <h3 style="margin-top:10px;">Lessons</h3>
      <p class="form-hint" style="margin:-4px 0 14px;">Members watch the video, then do its tasks. Finishing one lesson opens the next.</p>
      <div id="ceLessons">${draft.lessons.map(lessonHtml).join("")}</div>
      <button class="btn btn-sm" type="button" data-act="add-lesson">Add another lesson</button>
      <div class="form-error" id="ceErrors" role="alert" style="margin-top:22px;"></div>
      <div class="ce-save">
        ${draft.published
          ? `<button class="btn" type="button" data-save="publish">Save changes</button><button class="btn btn-ghost" type="button" data-save="draft">Take off the site</button>`
          : `<button class="btn" type="button" data-save="publish">Publish course</button><button class="btn btn-ghost" type="button" data-save="draft">Save as draft</button>`}
        <button class="btn btn-ghost" type="button" data-act="close">Close</button>
        ${draft.isNew ? "" : `<button class="btn btn-ghost ce-delete" type="button" data-act="delete">Delete course</button>`}
      </div>
    </form>`;
}

function lessonHtml(l, i) {
  const n = i + 1, last = draft.lessons.length - 1;
  return `
    <section class="ce-lesson" data-l="${i}">
      <header>
        <strong>Lesson ${n}</strong>
        <button type="button" class="icon-btn" data-act="up" aria-label="Move lesson ${n} up" ${i === 0 ? "disabled" : ""}><i class="bi bi-arrow-up"></i></button>
        <button type="button" class="icon-btn" data-act="down" aria-label="Move lesson ${n} down" ${i === last ? "disabled" : ""}><i class="bi bi-arrow-down"></i></button>
        <button type="button" class="icon-btn" data-act="remove-lesson" aria-label="Remove lesson ${n}" ${last === 0 ? "disabled" : ""}><i class="bi bi-trash3"></i></button>
      </header>
      <div class="form-group"><label for="lt${l.id}">Lesson name</label><input type="text" id="lt${l.id}" data-lf="title" maxlength="120" value="${esc(l.title)}"></div>
      <div class="form-group"><label for="lv${l.id}">Video link</label><input type="url" id="lv${l.id}" data-lf="video" value="${esc(l.video)}" placeholder="https://drive.google.com/file/d/…/view">
        <p class="form-hint ce-video-msg">${videoMsg(l.video)}</p>
        <button type="button" class="btn btn-ghost btn-sm" data-act="preview" style="padding-left:0;">Check the video plays</button>
        <div class="ce-preview"></div></div>
      <div class="form-group"><label for="ln${l.id}">Note under the video <span class="form-hint">(optional)</span></label><textarea id="ln${l.id}" data-lf="note" rows="2" maxlength="3000">${esc(l.note)}</textarea></div>
      <h4 class="mini-label">Tasks after watching</h4>
      ${l.tasks.map((t, k) => `
        <div class="ce-task" data-t="${k}">
          <select data-tf="type" aria-label="Task ${k + 1} type"><option value="tick" ${t.type === "tick" ? "selected" : ""}>Do it and tick</option><option value="write" ${t.type === "write" ? "selected" : ""}>Write an answer</option></select>
          <input type="text" data-tf="text" maxlength="500" value="${esc(t.text)}" aria-label="Task ${k + 1}" placeholder="What should they do?">
          <button type="button" class="icon-btn" data-act="remove-task" aria-label="Remove task ${k + 1}"><i class="bi bi-x-lg"></i></button>
        </div>`).join("")}
      <button type="button" class="btn btn-ghost btn-sm" data-act="add-task" style="padding-left:0;">+ Add a task</button>
    </section>`;
}

function videoMsg(link) {
  if (!link.trim()) return `In Google Drive, share the video as <strong>Anyone with the link</strong>, then copy the link here.`;
  if (parseVideo(link)) return "";
  return `<span style="color:var(--danger);">${/folders\//.test(link) ? "That's a folder link. Copy the link of one video inside it." : "This doesn't look like a Google Drive, YouTube or Vimeo video link."}</span>`;
}

const editor = $("courseEditor");
const at = (el) => {
  const l = el.closest("[data-l]"), t = el.closest("[data-t]");
  const lesson = l && draft.lessons[l.dataset.l];
  return { l, i: l && Number(l.dataset.l), lesson, k: t && Number(t.dataset.t), task: t && lesson.tasks[t.dataset.t] };
};

editor.addEventListener("submit", (e) => e.preventDefault()); // Enter in a box shouldn't publish
editor.addEventListener("input", (e) => {
  const el = e.target, { l, lesson, task } = at(el);
  if (el.dataset.f) draft[el.dataset.f] = el.value;
  else if (el.dataset.lf) lesson[el.dataset.lf] = el.value;
  else if (el.dataset.tf) task[el.dataset.tf] = el.value;
  else return;
  dirty = true;
  if (el.dataset.lf === "video") { l.querySelector(".ce-video-msg").innerHTML = videoMsg(el.value); l.querySelector(".ce-preview").innerHTML = ""; }
});
editor.addEventListener("change", (e) => {
  if (e.target.id === "ceCover" && e.target.value !== "own") setCover(e.target.value);
  if (e.target.id === "ceCoverFile" && e.target.files[0]) readCover(e.target.files[0]);
});

function setCover(src) {
  draft.cover = src;
  dirty = true;
  editor.querySelector(".ce-cover img").src = src;
}
// Cropped and shrunk here, then kept on the course itself, so no paid file storage is needed.
async function readCover(file) {
  try {
    const img = await createImageBitmap(file);
    const W = 960, H = 600, scale = Math.max(W / img.width, H / img.height);
    const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(img, (W - img.width * scale) / 2, (H - img.height * scale) / 2, img.width * scale, img.height * scale);
    const sel = $("ceCover");
    if (!sel.querySelector('[value="own"]')) sel.add(new Option("Your photo", "own"));
    sel.value = "own";
    setCover(canvas.toDataURL("image/jpeg", 0.8));
  } catch (e) {
    toast("Couldn't read that photo — try a JPG or PNG.", "error");
  }
}

editor.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act],[data-save]");
  if (!btn) return;
  if (btn.dataset.save) { save(btn.dataset.save === "publish"); return; }
  const { l, i, lesson, k } = at(btn);
  const act = btn.dataset.act;
  if (act === "close") { if (okToLeave()) closeEditor(); return; }
  if (act === "delete") { removeCourse(btn); return; }
  if (act === "preview") {
    l.querySelector(".ce-preview").innerHTML = parseVideo(lesson.video) ? videoHtml(lesson.video, lesson.title) : "";
    return;
  }
  const list = draft.lessons;
  let focus = null;
  if (act === "add-lesson") { const x = blankLesson(); list.push(x); focus = `lt${x.id}`; }
  if (act === "remove-lesson") {
    if ((lesson.title || lesson.video) && !confirm(`Remove lesson ${i + 1}? Anything members wrote for it is removed too when you save. The video stays in your Google Drive.`)) return;
    list.splice(i, 1);
  }
  if (act === "up") list.splice(i - 1, 0, list.splice(i, 1)[0]);
  if (act === "down") list.splice(i + 1, 0, list.splice(i, 1)[0]);
  if (act === "add-task") lesson.tasks.push(blankTask());
  if (act === "remove-task") lesson.tasks.splice(k, 1);
  dirty = true;
  $("ceLessons").innerHTML = list.map(lessonHtml).join("");
  if (focus) $(focus).focus();
  if (act === "add-task") [...$("ceLessons").querySelector(`[data-l="${i}"]`).querySelectorAll('[data-tf="text"]')].pop().focus();
});

function problems() {
  const out = [];
  if (!draft.title.trim()) out.push("Give the course a name.");
  if (!draft.summary.trim()) out.push("Write one line about it.");
  if (!(Number(draft.price) >= 1)) out.push("Set a price of at least 1.");
  draft.lessons.forEach((l, i) => {
    if (!l.title.trim()) out.push(`Lesson ${i + 1} needs a name.`);
    if (!parseVideo(l.video)) out.push(`Lesson ${i + 1} needs a working video link.`);
  });
  return out;
}

async function save(publish) {
  const errors = publish ? problems() : [];
  const box = $("ceErrors");
  box.innerHTML = errors.map(esc).join("<br>");
  box.classList.toggle("show", errors.length > 0);
  if (errors.length) return;
  if (!publish && draft.published && !confirm("Take this course off the site? People who already bought it keep it.")) return;

  const buttons = editor.querySelectorAll("[data-save]");
  buttons.forEach(b => { b.disabled = true; });
  try {
    await call("admin.course.save", {
      id: draft.id, title: draft.title.trim(), summary: draft.summary.trim(), about: draft.about.trim(), cover: draft.cover,
      price: Number(draft.price) || 0, currency: draft.currency, published: publish,
      lessons: draft.lessons.map(l => ({
        id: l.id, title: l.title.trim(), video: l.video.trim(), note: l.note.trim(),
        tasks: l.tasks.filter(t => t.text.trim()).map(t => ({ id: t.id, type: t.type, text: t.text.trim() }))
      }))
    });
    toast(publish ? "Saved — the course is on sale." : "Saved. Only you can see it.", "success");
    closeEditor();
    await refreshCourses();
  } catch (e) {
    console.warn(e);
    toast(e.code === "bad_link" ? "Couldn't save — one of the video links isn't a web address." : friendlyError(e), "error");
    buttons.forEach(b => { b.disabled = false; });
  }
}

async function removeCourse(btn) {
  if (members.some(p => p.courseId === draft.id)) {
    toast("People have had access to this course, so it can't be deleted. Take it off the site instead.", "error");
    return;
  }
  if (!confirm(`Delete “${draft.title || "this course"}” for good? This can't be undone. The videos stay in your Google Drive.`)) return;
  btn.disabled = true;
  try {
    await call("admin.course.delete", { id: draft.id });
    toast("Course deleted.", "success");
    closeEditor();
    await refreshCourses();
  } catch (e) {
    toast("Couldn't delete it — please try again.", "error");
    btn.disabled = false;
  }
}

// ---------------- Who has access ----------------
function renderAccess() {
  const sel = $("caCourse"), keep = sel.value;
  sel.innerHTML = courses.map(c => `<option value="${c.id}">${esc(c.title || "Untitled course")}</option>`).join("");
  if (courses.some(c => c.id === keep)) sel.value = keep;
  $("courseAccess").style.display = courses.length ? "" : "none";

  $("purchasesBody").innerHTML = members.length ? members.map((p, i) => {
    const c = courses.find(x => x.id === p.courseId);
    return `
      <tr>
        <td>${esc(p.name || "—")}<br><span class="form-hint">${esc(p.email)}</span></td>
        <td>${esc(c ? c.title : "Deleted course")}</td>
        <td>${p.amount ? `${priceLabel({ price: p.amount, currency: p.currency })}<br><span class="form-hint">${p.isTest ? "Test payment" : esc(p.paymentId)}</span>` : "Given by you"}</td>
        <td>${new Date(p.createdAt).toLocaleDateString("en-GB")}</td>
        <td><button class="btn btn-sm ${p.active ? "btn-ghost" : ""}" type="button" data-pid="${i}">${p.active ? "Remove access" : "Give back access"}</button></td>
      </tr>`;
  }).join("") : `<tr><td colspan="5" style="text-align:center;color:var(--ink-faint);">No one yet.</td></tr>`;

  $("purchasesBody").querySelectorAll("[data-pid]").forEach(btn => btn.addEventListener("click", async () => {
    const p = members[btn.dataset.pid];
    if (p.active && !confirm(`Lock this course for them again?${p.amount ? " This doesn't refund the payment; do that in Razorpay." : ""}`)) return;
    btn.disabled = true;
    try {
      await call("admin.course.access", { uid: p.uid, course: p.courseId, active: !p.active });
      await refreshCourses();
    } catch (e) {
      toast("Couldn't change it — please try again.", "error");
      btn.disabled = false;
    }
  }));
}

$("accessForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("caSubmit"), email = $("caEmail").value.trim().toLowerCase();
  btn.disabled = true;
  try {
    if ((await call("admin.course.give", { email, course: $("caCourse").value })).found) {
      toast(`Done — ${email} can open the course now.`, "success");
      $("caEmail").value = "";
      await refreshCourses();
    } else toast("No account with that email yet. Ask them to sign up first.", "error");
  } catch (err) {
    toast(friendlyError(err), "error");
  }
  btn.disabled = false;
});
