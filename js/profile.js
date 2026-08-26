// ===================== Profile page: edit details + photo upload =====================
// Photos are resized/compressed client-side to a small JPEG data URL and stored
// directly on the Firestore user doc (no Firebase Storage / Blaze plan needed).
import { db, doc, getDoc, updateDoc, updateProfile, auth, isAdminEmail, PRICING } from "./firebase-config.js";
import { watchAuth, resetPassword, friendlyAuthError } from "./auth.js";
import { toast } from "./main.js";

const $ = (id) => document.getElementById(id);
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12MB raw file cap before we ever touch it
const AVATAR_SIZE = 320;

let currentUser = null;
let userData = null;
let pendingPhoto = null; // data URL staged from a new photo pick, saved on submit

function toDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === "function") return ts.toDate();
  return new Date(ts);
}
function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}
function setAvatar(el, name, photoURL) {
  el.innerHTML = photoURL
    ? `<img class="avatar-img" src="${photoURL}" alt="">`
    : escapeHtml((name || "?").charAt(0).toUpperCase());
}

watchAuth(async (user) => {
  if (!user) { location.href = "login.html"; return; }
  currentUser = user;
  const snap = await getDoc(doc(db, "users", user.uid));
  userData = snap.data() || {};
  render();
  $("pageLoader").style.display = "none";
});

function render() {
  const name = userData.displayName || currentUser.displayName || currentUser.email.split("@")[0];
  setAvatar($("avatarPreview"), name, userData.photoURL);
  $("profileNameDisplay").textContent = name;

  $("pfName").value = name || "";
  $("pfPhone").value = userData.phone || "";
  $("pfCity").value = userData.city || "";
  $("pfAbout").value = userData.about || "";

  $("infoEmail").textContent = currentUser.email;
  const joined = toDate(userData.createdAt);
  $("infoJoined").textContent = joined ? joined.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—";

  const isAdmin = isAdminEmail(currentUser.email);
  const journeysState = userData.journeys || {};
  const completedCount = Object.values(journeysState).filter(j => j.completed).length;
  const inProgressCount = Object.values(journeysState).filter(j => j.started && !j.completed).length;

  let planText = "Exploring free journeys";
  if (completedCount) planText = `${completedCount} journey${completedCount === 1 ? "" : "s"} completed`;
  else if (inProgressCount) planText = `${inProgressCount} journey${inProgressCount === 1 ? "" : "s"} in progress`;
  if (isAdmin) planText = "Admin — full access";
  else if (userData.enrolled) planText = userData.enrolledPlan === "founding" ? `21-Day Alignment Journey (Founding £${PRICING.founding.amount})` : `21-Day Alignment Journey (£${PRICING.standard.amount})`;
  $("infoPlan").textContent = planText;

  const badges = [];
  if (isAdmin) badges.push(`<span class="badge badge-warn">Admin</span>`);
  if (userData.enrolled) badges.push(`<span class="badge badge-success">21-Day Alignment Journey</span>`);
  if (completedCount) badges.push(`<span class="badge badge-success">${completedCount} Journey${completedCount === 1 ? "" : "s"} Completed</span>`);
  if (!isAdmin && !userData.enrolled && !completedCount) badges.push(`<span class="badge badge-lock">Just Getting Started</span>`);
  if (userData.challengeCompleted) badges.push(`<span class="badge badge-success">21-Day Alignment Complete</span>`);
  $("profileBadges").innerHTML = badges.join("");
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
      toast("Photo ready — click Save Changes to keep it.", "");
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
    okBox.textContent = "Profile updated.";
    okBox.classList.add("show");
    toast("Profile saved.", "success");
    if (window.refreshNavAuth) window.refreshNavAuth();
  } catch (err) {
    errBox.textContent = "Couldn't save your changes — please try again.";
    errBox.classList.add("show");
  }
  btn.disabled = false;
  btn.querySelector(".btn-label").textContent = "Save Changes";
});

// ---------------- Password reset ----------------
$("resetPwBtn").addEventListener("click", async () => {
  try {
    await resetPassword(currentUser.email);
    toast("Password reset email sent — check your inbox.", "success");
  } catch (err) {
    toast(friendlyAuthError(err), "error");
  }
});
