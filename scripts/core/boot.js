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
})();
