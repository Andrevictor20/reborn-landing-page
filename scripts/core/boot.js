// Inicialização síncrona pré-pintura (permite CSP script-src 'self' sem 'unsafe-inline')
(function () {
  var root = document.documentElement;
  root.classList.replace("no-js", "js");
  try {
    var saved = localStorage.getItem("reborn_theme");
    var theme = saved === "light" || saved === "dark" ? saved : "dark";
    root.dataset.theme = theme;
    var meta = document.getElementById("meta-theme-color");
    if (meta) meta.setAttribute("content", theme === "light" ? "#f8f4ea" : "#050505");
  } catch (error) {}

  try {
    var path = window.location.pathname || "/";
    var isHome = path === "/" || path === "/index.html" || path === "/en" || path === "/en/" || path === "/en/index.html";
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var hash = window.location.hash || "";
    var hasDeepHash = Boolean(hash) && hash !== "#inicio";

    if (!reduced && !("onpagereveal" in window)) {
      var rawTx = sessionStorage.getItem("reborn_page_tx");
      if (rawTx) {
        sessionStorage.removeItem("reborn_page_tx");
        var tx = JSON.parse(rawTx);
        if (tx && Date.now() - Number(tx.ts || 0) < 4000) {
          root.classList.add("page-entering");
          if (tx.dir) root.dataset.txDir = tx.dir;
          window.setTimeout(function () {
            root.classList.remove("page-entering");
            delete root.dataset.txDir;
          }, 900);
        }
      }
    }

    if (isHome && !reduced) {
      // Palco cinematográfico: pin da hero + transições geométricas entre capítulos.
      // A classe entra antes da primeira pintura para não haver salto de layout.
      root.classList.add("stage-ready");
    }
    var isMobileViewport = window.matchMedia && window.matchMedia("(max-width: 768px)").matches;
    if (isHome && !reduced && !hasDeepHash) {
      var force = new URLSearchParams(window.location.search).get("intro") === "1";
      if (isMobileViewport && !force) return;
      var navEntry = window.performance && window.performance.getEntriesByType
        ? window.performance.getEntriesByType("navigation")[0]
        : null;
      var navType = navEntry && navEntry.type ? navEntry.type : "";
      var isReload = navType === "reload";
      var isBackForward = navType === "back_forward";
      var seen = sessionStorage.getItem("reborn_intro_seen") === "1";
      if (force || isReload || (!isBackForward && !seen)) {
        root.classList.add("intro-pending");
        root.dataset.introPending = "1";
        window.setTimeout(function () {
          if (root.classList.contains("intro-pending")) {
            root.classList.remove("intro-pending");
            delete root.dataset.introPending;
          }
        }, 3200);
      }
    }
  } catch (error) {}
})();
