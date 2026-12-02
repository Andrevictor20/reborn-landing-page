// Ambiente, preferências de movimento e tema atual
export const root = document.documentElement;
export const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
export const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

export const THEME_KEY = "reborn_theme";
export const INTRO_SEEN_KEY = "reborn_intro_seen";

export const isReducedMotion = () => motionQuery.matches;
export const currentTheme = () => (root.dataset.theme === "light" ? "light" : "dark");
export const isEn = () => (root.lang || "").toLowerCase().startsWith("en");

export function initMotionClass() {
  if (!isReducedMotion()) {
    root.classList.add("motion-ready");
  }
}
