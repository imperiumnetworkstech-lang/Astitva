// ===================== Profile: identity, streak, details, data rights =====================
// Photos are resized/compressed client-side to a small JPEG data URL and stored
// directly on the Firestore user doc (no Firebase Storage / Blaze plan needed).
// Google sign-ins start with their Google photo, which a member can replace here.
import { db, doc, getDoc, updateDoc, updateProfile, auth, PRICING } from "./firebase-config.js";
import {
  watchAuth, ensureUserDoc, ensureConsent, resetPassword, friendlyAuthError, logOut,
  exportMyData, deleteMyAccount
} from "./auth.js";
import { toast } from "./main.js";
import { liveStreak, activeDays, dayKey, toDate, loadGrant, accessFor, completedJourneySlugs } from "./course-logic.js";

const $ = (id) => document.getElementById(id);
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12MB raw file cap before we ever touch it
const AVATAR_SIZE = 320;

let currentUser = null;
let userData = null;
let access = null;
let pendingPhoto = null; // data URL staged from a new photo pick, saved on submit

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}
function setAvatar(el, name, photoURL) {
  el.innerHTML = photoURL
    ? `<img class="avatar-img" src="${escapeHtml(photoURL)}" alt="" referrerpolicy="no-referrer">`
    : escapeHtml((name || "?").charAt(0).toUpperCase());
}
const isGoogle = () => (currentUser.providerData || []).some(p => p.providerId === "google.com");

watchAuth(async (user) => {
  if (!user) { location.href = "login.html"; return; }
  currentUser = user;
  // Profile and free-access grant in parallel — each round trip is ~0.4s.
  const [snap, grant] = await Promise.all([ensureUserDoc(user), loadGrant(user)]);
  await ensureConsent(user, snap.data());
  access = accessFor(user, grant);
  userData = snap.data() || {};
  render();
  $("pageLoader").style.display = "none";
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView({ behavior: "smooth" });
});

function render() {
  const name = userData.displayName || currentUser.displayName || currentUser.email.split("@")[0];
  setAvatar($("avatarPreview"), name, userData.photoURL);
  $("profileNameDisplay").textContent = name;
  $("infoEmail").textContent = currentUser.email;

  $("pfName").value = name || "";
  $("pfPhone").value = userData.phone || "";
  $("pfCity").value = userData.city || "";
  $("pfAbout").value = userData.about || "";

  const joined = toDate(userData.createdAt);
  $("infoJoined").textContent = joined ? joined.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—";
  $("infoProvider").innerHTML = isGoogle() ? '<i class="bi bi-google"></i> Google' : "Email & password";
  $("resetPwBtn").style.display = isGoogle() ? "none" : "block";
  $("delPwWrap").style.display = isGoogle() ? "none" : "block";

  const consentAt = userData.consent && toDate(userData.consent.at);
  $("infoConsent").textContent = consentAt ? consentAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
  if (userData.nominee) {
    $("nmName").value = userData.nominee.name || "";
    $("nmEmail").value = userData.nominee.email || "";
  }

  // Courses summary + badges
  const completed = completedJourneySlugs(userData).length;
  const journeysState = userData.journeys || {};
  const inProgress = Object.values(journeysState).filter(j => j.started && !j.completed).length;
  const parts = [];
  if (completed) parts.push(`${completed} journey${completed === 1 ? "" : "s"} done`);
  else if (inProgress) parts.push("7-day journey in progress");
  if (userData.enrolled || access.admin) parts.push(userData.challengeCompleted ? "21 days complete" : "21 days enrolled");
  $("infoPlan").textContent = parts.join(" · ") || "Not started yet";

  const badges = [];
  if (access.admin) badges.push(`<span class="badge badge-warn">Admin</span>`);
  else if (access.granted) badges.push(`<span class="badge badge-warn">Gifted access</span>`);
  if (completed) badges.push(`<span class="badge badge-success">${completed} Journey${completed === 1 ? "" : "s"}</span>`);
  if (userData.enrolled) badges.push(`<span class="badge badge-success">21-Day ${userData.enrolledPlan === "founding" ? "· Founding" : ""}</span>`);
  if (userData.challengeCompleted) badges.push(`<span class="badge badge-success">21 Days Complete</span>`);
  $("profileBadges").innerHTML = badges.join("");

  renderStreak();
}

function renderStreak() {
  const now = liveStreak(userData.streak);
  const best = Math.max((userData.streak && userData.streak.best) || 0, now);
  const days = activeDays(userData);
  $("streakNow").textContent = now;
  $("streakTitle").textContent = now === 1 ? "Day streak" : `${now}-day streak`;
  const doneToday = days.has(dayKey());
  $("streakSub").textContent = now
    ? (doneToday ? "Today's module is done — see you tomorrow." : "Complete today's module to keep it alive.")
    : "Complete one module today to start a streak.";
  document.querySelector(".streak-card").classList.toggle("on", now > 0);
  $("streakBest").textContent = best;

  let modules = 0;
  Object.values(userData.journeys || {}).forEach(j => { modules += Object.values(j.days || {}).filter(d => d.completed).length; });
  modules += Object.values(userData.challengeProgress || {}).filter(d => d.completed).length;
  $("statModules").textContent = modules;
  $("statJourneys").textContent = completedJourneySlugs(userData).length;

  // 5 weeks, oldest first, ending today
  const cells = [];
  for (let i = 34; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = dayKey(d);
    cells.push(`<span class="${days.has(k) ? "on" : ""} ${i === 0 ? "today" : ""}" title="${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}"></span>`);
  }
  $("heatmap").innerHTML = cells.join("");
}

// ---------------- Photo pick + client-side resize/compress ----------------
$("photoInput").addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) { toast("Please choose an image file.", "error"); return; }
  if (file.size > MAX_UPLOAD_BYTES) { toast("That image is too large — please pick one under 12MB.", "error"); return; }

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = AVATAR_SIZE;
      canvas.height = AVATAR_SIZE;
      const ctx = canvas.getContext("2d");
      // Cover-crop to a centered square
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
      pendingPhoto = canvas.toDataURL("image/jpeg", 0.78);
      setAvatar($("avatarPreview"), $("pfName").value, pendingPhoto);
      toast("Photo ready — tap Save Changes to keep it.", "");
    };
    img.onerror = () => toast("Couldn't read that image — please try another.", "error");
    img.src = ev.target.result;
  };
  reader.onerror = () => toast("Couldn't read that file.", "error");
  reader.readAsDataURL(file);
});

// ---------------- Save ----------------
$("profileForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errBox = $("formError"), okBox = $("formSuccess");
  errBox.classList.remove("show"); okBox.classList.remove("show");

  const name = $("pfName").value.trim();
  if (!name) { errBox.textContent = "Please enter your name."; errBox.classList.add("show"); return; }

  const btn = $("pfSubmit");
  btn.disabled = true;
  btn.querySelector(".btn-label").textContent = "Saving…";

  const payload = {
    displayName: name,
    phone: $("pfPhone").value.trim(),
    city: $("pfCity").value.trim(),
    about: $("pfAbout").value.trim()
  };
  if (pendingPhoto) payload.photoURL = pendingPhoto;

  try {
    await updateDoc(doc(db, "users", currentUser.uid), payload);
    if (auth.currentUser.displayName !== name) {
      await updateProfile(auth.currentUser, { displayName: name }).catch(() => {});
    }
    userData = { ...userData, ...payload };
    pendingPhoto = null;
    render();
    toast("Profile saved.", "success");
    if (window.refreshNavAuth) window.refreshNavAuth();
  } catch (err) {
    errBox.textContent = "Couldn't save your changes — please try again.";
    errBox.classList.add("show");
  }
  btn.disabled = false;
  btn.querySelector(".btn-label").textContent = "Save Changes";
});

// ---------------- Account ----------------
$("resetPwBtn").addEventListener("click", async () => {
  try {
    await resetPassword(currentUser.email);
    toast("Password reset email sent — check your inbox.", "success");
  } catch (err) {
    toast(friendlyAuthError(err), "error");
  }
});
$("logoutBtn").addEventListener("click", async () => {
  await logOut();
  location.href = "index.html";
});

// ---------------- Data rights ----------------
$("exportBtn").addEventListener("click", async () => {
  const btn = $("exportBtn");
  btn.disabled = true;
  try {
    await exportMyData(currentUser);
    toast("Your data file is downloading.", "success");
  } catch (e) {
    toast("Couldn't prepare your data — please try again.", "error");
  }
  btn.disabled = false;
});

$("nomineeForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const nominee = { name: $("nmName").value.trim(), email: $("nmEmail").value.trim() };
  try {
    await updateDoc(doc(db, "users", currentUser.uid), { nominee: nominee.name || nominee.email ? nominee : null });
    toast("Nominee saved.", "success");
  } catch (err) {
    toast("Couldn't save — please try again.", "error");
  }
});

$("delConfirm").addEventListener("input", () => {
  $("deleteBtn").disabled = $("delConfirm").value.trim().toUpperCase() !== "DELETE";
});
$("deleteBtn").addEventListener("click", async () => {
  const btn = $("deleteBtn");
  btn.disabled = true;
  btn.textContent = "Deleting…";
  try {
    await deleteMyAccount(currentUser, $("delPassword").value);
    toast("Your account and data have been deleted.", "success");
    setTimeout(() => { location.href = "index.html"; }, 1200);
  } catch (err) {
    toast(friendlyAuthError(err), "error");
    btn.disabled = false;
    btn.textContent = "Delete my account";
  }
});
