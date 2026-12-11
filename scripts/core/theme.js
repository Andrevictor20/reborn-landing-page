// Controle de tema claro / escuro com persistência e evento customizado
import { root, THEME_KEY, currentTheme, isEn } from "./env.js";

export function initTheme() {
  const themeMeta = document.getElementById("meta-theme-color");
  const themeButtons = [...document.querySelectorAll("[data-theme-toggle]")];

  const syncThemeButtons = () => {
    const theme = currentTheme();
    const en = isEn();
    const nextLabel = en
      ? (theme === "light" ? "Dark theme" : "Light theme")
      : (theme === "light" ? "Tema escuro" : "Tema claro");
    themeButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(theme === "light"));
      btn.setAttribute("aria-label", en ? `Switch to ${nextLabel.toLowerCase()}` : `Alternar para ${nextLabel.toLowerCase()}`);
      const label = btn.querySelector("[data-theme-label]");
      if (label) label.textContent = nextLabel;
    });
    if (themeMeta) {
      themeMeta.setAttribute("content", theme === "light" ? "#f8f4ea" : "#050505");
    }
  };

  const setTheme = (theme) => {
    root.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
    syncThemeButtons();
    document.dispatchEvent(new CustomEvent("reborn:theme", { detail: { theme } }));
  };

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => setTheme(currentTheme() === "light" ? "dark" : "light"));
  });

  syncThemeButtons();
}
