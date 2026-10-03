// ===================== Shared site chrome: nav auth state, mobile menu, toast, polish =====================
import { watchAuth, logOut } from "./auth.js";
import { db, doc, getDoc, isAdminEmail } from "./firebase-config.js";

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
    return `<span class="avatar ${sizeClass}"><img class="avatar-img" src="${photoURL}" alt=""></span>`;
  }
  return `<span class="avatar ${sizeClass}">${initial}</span>`;
}

// Auth-driven nav slot: expects <div id="navAuthSlot"></div> in the header markup
const slot = document.getElementById("navAuthSlot");
async function renderNavAuth(user) {
  if (!slot) return;
  if (!user) {
    slot.innerHTML = `
      <a href="login.html" class="btn btn-ghost btn-sm">Log in</a>
      <a href="login.html#signup" class="btn btn-primary btn-sm">Start Free</a>
    `;
    return;
  }
  const admin = isAdminEmail(user.email);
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
    <a href="dashboard.html" class="btn btn-outline btn-sm">My Program</a>
    ${admin ? '<a href="admin.html" class="btn btn-ghost btn-sm">Admin</a>' : ""}
    <a href="profile.html" class="user-chip" style="text-decoration:none;">
      ${avatarHtml(name, photoURL, "avatar-nav")}
      <span>${escapeHtml(name)}</span>
    </a>
    <button class="btn btn-ghost btn-sm" id="__logoutBtn" type="button">Log out</button>
  `;
  const btn = document.getElementById("__logoutBtn");
  if (btn) btn.addEventListener("click", async () => {
    await logOut();
    toast("You've been logged out.");
    setTimeout(() => location.href = "index.html", 600);
  });
}
if (slot) {
  watchAuth((user) => { renderNavAuth(user); });
}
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
