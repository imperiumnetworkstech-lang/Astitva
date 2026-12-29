// ===================== The admin's own sign-in, shown on admin.html =====================
// Members use login.html. Here only accounts with the role "admin" (make-admin.bat) get through.
import { watchAuth, refreshMe, resume, logIn, googleAuth, prepareGoogle, forgotPassword, logOut, friendlyError } from "./auth.js";

const $ = (id) => document.getElementById(id);
const PARTS = ["alForm", "alDenied"];

export function adminGate(onAdmin) {
  const note = (text, ok = false) => {
    $("alError").textContent = ok ? "" : text;
    $("alOk").textContent = ok ? text : "";
    $("alError").classList.toggle("show", !ok && !!text);
    $("alOk").classList.toggle("show", ok);
  };
  function show(part, me) {
    note("");
    PARTS.forEach(p => { $(p).hidden = p !== part; });
    document.querySelectorAll("[data-al-email]").forEach(e => { e.textContent = me ? me.email : ""; });
    document.title = "Admin login — ASTITVA";
    $("adminLogin").hidden = false;
    $("pageLoader").style.display = "none";
    if (part === "alForm") prepareGoogle().catch(() => {}); // so its window opens straight after the click
  }
  function route(me) {
    if (!me) return show("alForm");
    if (!me.access.admin) return show("alDenied", me);
    $("adminLogin").hidden = true;
    $("pageLoader").style.display = "";
    return onAdmin(me);
  }
  // One thing at a time: the button waits, and a problem is shown in words.
  const doing = async (btn, work) => {
    note("");
    btn.disabled = true;
    try { await work(); }
    catch (e) { const text = friendlyError(e); if (text) note(text); }
    finally { btn.disabled = false; }
  };
  const enter = async () => route(await refreshMe());

  $("alForm").addEventListener("submit", (e) => {
    e.preventDefault();
    doing($("alSubmit"), async () => { await logIn($("alEmail").value.trim(), $("alPassword").value); await enter(); });
  });
  $("alGoogle").addEventListener("click", () => doing($("alGoogle"), async () => { await googleAuth(); await enter(); }));
  $("alForgot").addEventListener("click", () => doing($("alForgot"), async () => {
    const email = $("alEmail").value.trim();
    if (!email || !$("alEmail").checkValidity()) { note("Type your admin email above first."); $("alEmail").focus(); return; }
    await forgotPassword(email);
    note("If that email has an account, a link to choose a password is on its way. Check your inbox and spam folder.", true);
  }));
  $("alEye").addEventListener("click", () => {
    const on = $("alPassword").type === "password";
    $("alPassword").type = on ? "text" : "password";
    $("alEye").setAttribute("aria-pressed", String(on));
    $("alEye").querySelector("i").className = `bi ${on ? "bi-eye-slash" : "bi-eye"}`;
  });
  document.querySelectorAll("[data-al-switch]").forEach(b => b.addEventListener("click", () => doing(b, async () => { await logOut(); show("alForm"); })));

  watchAuth(async (me) => {
    // The cookie ran out, but this browser still knows them.
    if (!me && await resume().catch(() => null)) me = await refreshMe();
    return route(me);
  });
}
