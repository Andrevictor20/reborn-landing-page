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
      // As classes entram antes da primeira pintura para evitar flash (FOUC) de conteúdo antes da intro.
      root.classList.add("motion-ready");
      root.classList.add("stage-ready");
      // Top bar só aparece junto com o título e o texto principal (revelação do hero)
      root.classList.add("hero-awaiting");
    }
  } catch (error) {}
})();
