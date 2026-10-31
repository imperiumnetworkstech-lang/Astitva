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
      b.innerHTML = "This page was opened directly as a file, so sign-in can't load. Run <code>npx serve .</code> in this folder and open the http://localhost link it prints — see README.md.";
      document.body.prepend(b);
    });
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
    msg.innerHTML = text + '<br><button type="button" class="btn btn-primary btn-sm">Reload</button>';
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
