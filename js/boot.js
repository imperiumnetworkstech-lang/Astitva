// ===================== Boot (classic script, runs first in <head>) =====================
// 1. Warns when a page is opened straight from disk (file://), where the app can't run.
// 2. Never leaves a visitor staring at the loading screen: if a script fails to
//    load (e.g. a stale cached file) or the page takes too long, the loader turns
//    into a short message with a Reload button.
(function () {
  if (location.protocol === "file:") {
    document.addEventListener("DOMContentLoaded", function () {
      var b = document.createElement("div");
      b.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99999;background:#C0485A;color:#fff;padding:14px 20px;font-family:sans-serif;font-size:14px;text-align:center;line-height:1.5;";
      b.innerHTML = "This page was opened directly as a file, so sign-in can't load. Double-click <code>start-astitva.bat</code> in this folder instead.";
      document.body.prepend(b);
    });
  }

  // VS Code's Go Live shows the pages but has no server, so nobody can log in there. Move to the
  // real site (started by .vscode/tasks.json); until it's up, say so and keep trying.
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^55\d\d$/.test(location.port)) {
    var note, tries = 0;
    (function look() {
      fetch("http://localhost:5620/asset/favicon.png", { mode: "no-cors" }).then(function () {
        location.replace("http://localhost:5620" + location.pathname + location.search + location.hash);
      }, function () {
        if (!note && document.body && ++tries > 2) {
          note = document.createElement("div");
          note.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99999;background:#C0485A;color:#fff;padding:14px 20px;font-family:sans-serif;font-size:14px;text-align:center;line-height:1.5;";
          note.innerHTML = "ASTITVA's server isn't running yet. Close VS Code and open this project folder again; this page will continue by itself.";
          document.body.prepend(note);
        }
        setTimeout(look, 1000);
      });
    })();
  }

  function loaderMessage(text) {
    var loader = document.getElementById("pageLoader");
    if (!loader || loader.style.display === "none") return;
    var msg = loader.querySelector(".loader-msg");
    if (!msg) {
      msg = document.createElement("p");
      msg.className = "loader-msg";
      loader.appendChild(msg);
    }
    msg.innerHTML = text + '<br><button type="button" class="btn btn-sm">Reload</button>';
    msg.querySelector("button").onclick = function () { location.reload(); };
  }

  window.addEventListener("error", function (e) {
    var t = e && e.target;
    if ((t && t.tagName === "SCRIPT") || (e && e.filename)) {
      loaderMessage("Something didn't load properly.");
    }
  }, true);
  window.addEventListener("unhandledrejection", function () {
    setTimeout(function () { loaderMessage("We couldn't reach the server."); }, 1500);
  });
  setTimeout(function () {
    loaderMessage("This is taking longer than usual — please check your connection.");
  }, 12000);
})();
