// Inicialização síncrona pré-pintura (permite CSP script-src 'self' sem 'unsafe-inline')
(function () {
  var root = document.documentElement;
  root.classList.replace("no-js", "js");
  try {
    var saved = localStorage.getItem("reborn_theme");
    var theme = saved === "light" || saved === "dark" ? saved : "dark";
    root.dataset.theme = theme;
    var meta = document.getElementById("meta-theme-color");
    if (meta) meta.setAttribute("content", theme === "light" ? "#f6f3ec" : "#0b0a09");
  } catch (error) {}

  try {
    var path = window.location.pathname || "/";
    var isHome = path === "/" || path === "/index.html" || path === "/en" || path === "/en/" || path === "/en/index.html";
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var hash = window.location.hash || "";
    var hasDeepHash = Boolean(hash) && hash !== "#inicio";
    if (isHome && !reduced && !hasDeepHash) {
      var force = new URLSearchParams(window.location.search).get("intro") === "1";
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
