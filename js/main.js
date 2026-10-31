// ===================== Shared site chrome: nav auth state, mobile menu, toast, polish =====================
import { watchAuth, logOut } from "./auth.js";
import { db, doc, getDoc, updateDoc, serverTimestamp, isAdminEmail } from "./firebase-config.js";

// Mobile nav toggle
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
  navLinks.querySelectorAll("a").forEach(a => a.addEventListener("click", () => navLinks.classList.remove("open")));
}

// Toast helper (global)
export function toast(message, type = "") {
  let el = document.getElementById("__toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "__toast";
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.className = "toast show" + (type ? " " + type : "");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 3200);
}
window.astitvaToast = toast;

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}

function avatarHtml(name, photoURL, sizeClass) {
  const initial = escapeHtml((name || "?").charAt(0).toUpperCase());
  if (photoURL) {
    return `<span class="avatar ${sizeClass}"><img class="avatar-img" src="${escapeHtml(photoURL)}" alt="" referrerpolicy="no-referrer"></span>`;
  }
  return `<span class="avatar ${sizeClass}">${initial}</span>`;
}

// Auth-driven nav slot: expects <div id="navAuthSlot"></div> in the header markup
const slot = document.getElementById("navAuthSlot");

// The same menu on every page, depending on whether you're signed in. A hint in
// localStorage lets the signed-in menu show immediately on the next page load,
// instead of flashing the public one while Firebase checks the session.
const PAGE = location.pathname.split("/").pop() || "index.html";
const PUBLIC_LINKS = [["index.html", "Home"], ["journeys.html", "Journeys"], ["life-assessment.html", "Life Assessment"], ["expert.html", "Talk to Murti"]];
const MEMBER_LINKS = [["dashboard.html", "My Learning"], ["journeys.html", "Journeys"], ["challenge.html", "21 Days"], ["expert.html", "Talk to Murti"]];
const ACTIVE_ALIAS = { "journey.html": "journeys.html" };
function renderNavLinks(signedIn) {
  if (!navLinks) return;
  navLinks.querySelectorAll("li:not(.nav-mobile-auth)").forEach(li => li.remove());
  const active = ACTIVE_ALIAS[PAGE] || PAGE;
  const items = (signedIn ? MEMBER_LINKS : PUBLIC_LINKS).map(([href, label]) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    if (href === active) a.className = "active";
    a.addEventListener("click", () => navLinks.classList.remove("open"));
    li.appendChild(a);
    return li;
  });
  navLinks.prepend(...items);
}
let signedInHint = false;
try { signedInHint = localStorage.getItem("astitva_signed_in") === "1"; } catch (e) { /* no storage */ }
renderNavLinks(signedInHint);
function rememberSignedIn(on) {
  try { on ? localStorage.setItem("astitva_signed_in", "1") : localStorage.removeItem("astitva_signed_in"); } catch (e) { /* no storage */ }
}

// On phones the auth slot is hidden (no room beside the logo) and these same
// links are appended to the slide-down menu instead — see .nav-mobile-auth in CSS.
function renderMobileAuthLinks(items) {
  if (!navLinks) return;
  navLinks.querySelectorAll(".nav-mobile-auth").forEach(li => li.remove());
  items.forEach(({ href, label, logout }) => {
    const li = document.createElement("li");
    li.className = "nav-mobile-auth";
    const a = document.createElement("a");
    a.href = href || "#";
    a.textContent = label;
    if (logout) a.addEventListener("click", (e) => { e.preventDefault(); handleLogout(); });
    a.addEventListener("click", () => navLinks.classList.remove("open"));
    li.appendChild(a);
    navLinks.appendChild(li);
  });
}

async function handleLogout() {
  await logOut();
  toast("You've been logged out.");
  setTimeout(() => location.href = "index.html", 600);
}

async function renderNavAuth(user) {
  if (!slot) return;
  rememberSignedIn(!!user);
  renderNavLinks(!!user);
  if (!user) {
    slot.innerHTML = `
      <a href="login.html" class="btn btn-ghost btn-sm">Log in</a>
      <a href="login.html#signup" class="btn btn-primary btn-sm">Get Started</a>
    `;
    renderMobileAuthLinks([
      { href: "login.html", label: "Log in" },
      { href: "login.html#signup", label: "Get Started" }
    ]);
    renderTabBar(null);
    return;
  }
  const admin = isAdminEmail(user.email);
  // Homepage: members get a straight route back into their courses.
  const heroCta = document.querySelector(".hero-cta");
  if (heroCta) {
    heroCta.innerHTML = `
      <a href="dashboard.html" class="btn btn-primary">Continue learning <i class="bi bi-arrow-right"></i></a>
      <a href="journeys.html" class="btn btn-outline">Explore journeys</a>`;
  }
  let name = (user.displayName || user.email || "").split(" ")[0];
  let photoURL = null;
  try {
    const snap = await getDoc(doc(db, "users", user.uid));
    if (snap.exists()) {
      const d = snap.data();
      if (d.displayName) name = d.displayName.split(" ")[0];
      photoURL = d.photoURL || null;
    }
  } catch (e) { /* fine — falls back to auth-only name */ }

  slot.innerHTML = `
    <a href="dashboard.html" class="btn btn-outline btn-sm">My Learning</a>
    ${admin ? '<a href="admin.html" class="btn btn-ghost btn-sm">Admin</a>' : ""}
    <a href="profile.html" class="user-chip" style="text-decoration:none;">
      ${avatarHtml(name, photoURL, "avatar-nav")}
      <span class="chip-name">${escapeHtml(name)}</span>
    </a>
    <button class="btn btn-ghost btn-sm" id="__logoutBtn" type="button" aria-label="Log out" title="Log out"><i class="bi bi-box-arrow-right"></i></button>
  `;
  const btn = document.getElementById("__logoutBtn");
  if (btn) btn.addEventListener("click", handleLogout);
  renderMobileAuthLinks([
    ...(admin ? [{ href: "admin.html", label: "Admin" }] : []),
    { href: "profile.html", label: "My Profile" },
    { label: "Log out", logout: true }
  ]);
  renderTabBar(user);
}

// App-style bottom tab bar for signed-in members on phones (CSS shows it ≤760px).
function renderTabBar(user) {
  let bar = document.querySelector(".tabbar");
  if (!user) {
    if (bar) bar.remove();
    document.body.classList.remove("has-tabbar");
    return;
  }
  if (!bar) {
    bar = document.createElement("nav");
    bar.className = "tabbar";
    bar.setAttribute("aria-label", "App");
    document.body.appendChild(bar);
  }
  const page = location.pathname.split("/").pop() || "index.html";
  const tabs = [
    { href: "dashboard.html", icon: "bi-house-heart-fill", label: "Learn", match: ["dashboard.html", "journey.html"] },
    { href: "challenge.html", icon: "bi-stars", label: "21 Days", match: ["challenge.html"] },
    { href: "expert.html", icon: "bi-camera-video-fill", label: "1:1", match: ["expert.html"] },
    { href: "profile.html", icon: "bi-person-circle", label: "Profile", match: ["profile.html", "admin.html"] }
  ];
  bar.innerHTML = tabs.map(t => `<a href="${t.href}" class="${t.match.includes(page) ? "active" : ""}"><i class="bi ${t.icon}"></i>${t.label}</a>`).join("");
  document.body.classList.add("has-tabbar");
}
if (slot) {
  watchAuth((user) => { renderNavAuth(user); });
}

// ---------------- Life Assessment taken while logged out ----------------
// life-assessment-runner.js stashes the result here; save it to the account on
// the first page load after sign-up / log-in. If the user doc doesn't exist yet,
// the update fails and we simply try again on the next page.
export const PENDING_ASSESSMENT_KEY = "astitva_pending_assessment";
watchAuth(async (user) => {
  if (!user) return;
  let pending = null;
  try { pending = JSON.parse(localStorage.getItem(PENDING_ASSESSMENT_KEY) || "null"); } catch (e) { return; }
  if (!pending || !pending.scores) return;
  try {
    await updateDoc(doc(db, "users", user.uid), {
      lifeAssessment: { scores: pending.scores, overall: pending.overall, completedAt: serverTimestamp() }
    });
    localStorage.removeItem(PENDING_ASSESSMENT_KEY);
  } catch (e) { /* user doc not created yet — retry next page load */ }
});
// Profile page calls this after saving so the nav avatar updates without a reload.
window.refreshNavAuth = () => {
  import("./firebase-config.js").then(({ auth }) => renderNavAuth(auth.currentUser));
};

// Footer year
document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

// ---------------- Scroll-reveal ----------------
// Applies to common content blocks across every page — no per-page markup needed.
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  const revealSelectors = ".card, .pricing-card, .journey-card, .testimonial, .stage-block, .callout, .usp-table, .gate-card, .faq-item";
  const targets = document.querySelectorAll(revealSelectors);
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  targets.forEach((el, i) => {
    el.classList.add("reveal");
    el.style.transitionDelay = (i % 3) * 0.06 + "s";
    io.observe(el);
  });
}

// ---------------- Back to top ----------------
const backToTop = document.createElement("button");
backToTop.className = "back-to-top";
backToTop.type = "button";
backToTop.setAttribute("aria-label", "Back to top");
backToTop.innerHTML = '<i class="bi bi-arrow-up"></i>';
document.body.appendChild(backToTop);
backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
window.addEventListener("scroll", () => {
  backToTop.classList.toggle("show", window.scrollY > 700);
}, { passive: true });

// ---------------- Cookie notice (UK PECR) ----------------
// Only strictly-necessary storage is used today; this is a transparency notice.
try {
  if (!localStorage.getItem("astitva_cookie_ok")) {
    const bar = document.createElement("div");
    bar.className = "cookie-bar";
    bar.innerHTML = '<span><strong>ASTITVA</strong> uses only the cookies needed to keep you signed in. <a href="privacy.html">Read more</a></span><button type="button">I agree</button>';
    bar.querySelector("button").addEventListener("click", () => {
      localStorage.setItem("astitva_cookie_ok", "1");
      bar.remove();
    });
    document.body.appendChild(bar);
  }
} catch (e) { /* storage unavailable — skip the banner */ }

// ---------------- Show / hide password ----------------
// <div class="pw-wrap"><input type="password" id="x"><button class="pw-toggle" data-for="x"></button></div>
document.querySelectorAll(".pw-toggle").forEach(btn => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.for);
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.setAttribute("aria-pressed", String(show));
    btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    btn.innerHTML = `<i class="bi ${show ? "bi-eye-slash" : "bi-eye"}"></i>`;
    input.focus();
  });
});
