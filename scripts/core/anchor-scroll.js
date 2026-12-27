// Rolagem suave unificada (Lenis quando ativo, fallback rAF em easeOutExpo)
import { isReducedMotion } from "./env.js";

export const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

export function createAnchorScroller({ getLenis, isPaused, kickLenis }) {
  let raf = 0;

  const cancel = () => {
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const scrollToY = (targetY, duration = 820, onDone = null) => {
    if (isReducedMotion()) {
      window.scrollTo(0, targetY);
      onDone?.();
      return;
    }
    const lenis = getLenis();
    if (lenis && !isPaused()) {
      lenis.scrollTo(targetY, {
        duration: Math.max(0.85, duration / 1000),
        easing: easeOutExpo,
        onComplete: () => onDone?.(),
      });
      kickLenis();
      return;
    }
    cancel();
    const startY = window.scrollY || 0;
    const delta = targetY - startY;
    if (Math.abs(delta) < 2) {
      onDone?.();
      return;
    }
    const startTime = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      window.scrollTo({ top: Math.round(startY + delta * easeOutExpo(t)), behavior: "instant" });
      if (t < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        raf = 0;
        onDone?.();
      }
    };
    raf = window.requestAnimationFrame(step);
  };

  window.addEventListener("wheel", cancel, { passive: true });
  window.addEventListener("touchstart", cancel, { passive: true });

  return { scrollToY, cancel };
}
