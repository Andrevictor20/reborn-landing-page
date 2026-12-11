// Números — Reveal cinético em slot/odômetro leve ao entrar na viewport
import { isReducedMotion } from "../core/env.js";

export function initStats() {
  const numEls = [...document.querySelectorAll(".stat-num[data-stat-value]")];
  if (!numEls.length || isReducedMotion() || !("IntersectionObserver" in window)) return;

  const animateStat = (el) => {
    const target = Number(el.dataset.statValue);
    const suffix = el.dataset.statSuffix || "";
    if (!Number.isFinite(target)) return;

    const startVal = 0;
    const duration = 680;
    const startTime = performance.now();
    const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    el.classList.add("is-rolling");
    const tick = (now) => {
      const p = Math.min(1, (now - startTime) / duration);
      const current = Math.round(startVal + (target - startVal) * easeOutExpo(p));
      el.textContent = `${current}${suffix}`;
      if (p < 1) {
        window.requestAnimationFrame(tick);
      } else {
        el.textContent = `${target}${suffix}`;
        el.classList.remove("is-rolling");
      }
    };
    window.requestAnimationFrame(tick);
  };

  const pendingTrigger = new Set();

  const tryPlayVisible = () => {
    if (document.body.classList.contains("intro-active")) return;
    pendingTrigger.forEach((el) => {
      if (el.dataset.statPlayed === "true") return;
      el.dataset.statPlayed = "true";
      animateStat(el);
    });
    pendingTrigger.clear();
  };

  if ("MutationObserver" in window && document.body.classList.contains("intro-active")) {
    const mo = new MutationObserver(() => {
      if (!document.body.classList.contains("intro-active")) {
        mo.disconnect();
        tryPlayVisible();
      }
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  const statObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        if (el.dataset.statPlayed === "true") continue;
        pendingTrigger.add(el);
      }
      tryPlayVisible();
    },
    { threshold: 0.25 }
  );

  numEls.forEach((el) => statObserver.observe(el));
}
