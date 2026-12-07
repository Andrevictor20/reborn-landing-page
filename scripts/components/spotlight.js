// Cursor Spotlight nos cards interativos (.magic-card) e resposta magnética em .btn-cinema
import { finePointerQuery, isReducedMotion } from "../core/env.js";

export function initSpotlight() {
  if (!finePointerQuery.matches) return;
  const spotlightCards = [...document.querySelectorAll("[data-spotlight]")];
  spotlightCards.forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
    });
  });

  if (isReducedMotion()) return;
  const magneticButtons = [...document.querySelectorAll(".btn-cinema")];
  magneticButtons.forEach((btn) => {
    btn.addEventListener("pointermove", (e) => {
      const rect = btn.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
      btn.style.setProperty("--mag-x", `${(nx * 5).toFixed(2)}px`);
      btn.style.setProperty("--mag-y", `${(ny * 3.5).toFixed(2)}px`);
    });
    btn.addEventListener("pointerleave", () => {
      btn.style.setProperty("--mag-x", "0px");
      btn.style.setProperty("--mag-y", "0px");
    });
  });
}
