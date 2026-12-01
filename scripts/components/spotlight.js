// Cursor Spotlight nos cards interativos (.magic-card)
import { finePointerQuery } from "../core/env.js";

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
}
