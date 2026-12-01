// Utilitários táteis e de rolagem horizontal
import { isReducedMotion } from "./env.js";

// Detecta swipe horizontal sem bloquear a rolagem vertical da página
export function attachSwipe(el, { onPrev, onNext } = {}) {
  if (!el) return;
  let sx = 0;
  let sy = 0;
  let tracking = false;

  el.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      tracking = true;
    },
    { passive: true }
  );

  el.addEventListener(
    "touchend",
    (e) => {
      if (!tracking || !e.changedTouches.length) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        if (dx < 0) onNext?.();
        else onPrev?.();
      }
    },
    { passive: true }
  );
}

// Centraliza um chip/pill dentro de uma barra horizontal rolável sem rolar a página
export function centerHorizontalItem(container, item) {
  if (!container || !item) return;
  const targetLeft = item.offsetLeft - (container.clientWidth - item.offsetWidth) * 0.5;
  container.scrollTo({
    left: Math.max(0, targetLeft),
    behavior: isReducedMotion() ? "instant" : "smooth",
  });
}
