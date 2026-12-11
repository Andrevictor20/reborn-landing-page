// Controle de tema claro / escuro com persistência, transição radial suave e evento customizado
import { root, THEME_KEY, currentTheme, isEn, isReducedMotion } from "./env.js";

export function initTheme() {
  const themeMeta = document.getElementById("meta-theme-color");
  const themeButtons = [...document.querySelectorAll("[data-theme-toggle]")];
  let fallbackTimer = 0;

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

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
    syncThemeButtons();
    document.dispatchEvent(new CustomEvent("reborn:theme", { detail: { theme } }));
  };

  const setTheme = (theme, triggerEl) => {
    if (theme === currentTheme()) return;

    if (isReducedMotion()) {
      applyTheme(theme);
      return;
    }

    // Origem da onda circular a partir do botão clicado (ou centro da viewport)
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    if (triggerEl && typeof triggerEl.getBoundingClientRect === "function") {
      const rect = triggerEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      }
    }
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    root.style.setProperty("--theme-tx-x", `${x.toFixed(1)}px`);
    root.style.setProperty("--theme-tx-y", `${y.toFixed(1)}px`);
    root.style.setProperty("--theme-tx-r", `${Math.ceil(maxRadius)}px`);

    themeButtons.forEach((btn) => {
      btn.classList.remove("is-theme-switching");
      void btn.offsetWidth;
      btn.classList.add("is-theme-switching");
    });

    if (typeof document.startViewTransition === "function") {
      root.classList.add("is-theme-transition");
      const cleanup = () => {
        root.classList.remove("is-theme-transition");
        themeButtons.forEach((btn) => btn.classList.remove("is-theme-switching"));
      };

      try {
        const vt = document.startViewTransition(() => applyTheme(theme));
        vt.finished.then(cleanup, cleanup);
      } catch {
        cleanup();
        applyTheme(theme);
      }
      return;
    }

    // Fallback suave para navegadores sem startViewTransition
    window.clearTimeout(fallbackTimer);
    root.classList.add("is-theme-fading");
    applyTheme(theme);
    fallbackTimer = window.setTimeout(() => {
      root.classList.remove("is-theme-fading");
      themeButtons.forEach((btn) => btn.classList.remove("is-theme-switching"));
    }, 320);
  };

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setTheme(currentTheme() === "light" ? "dark" : "light", btn);
    });
  });

  document.addEventListener("reborn:lang", syncThemeButtons);

  syncThemeButtons();
}
