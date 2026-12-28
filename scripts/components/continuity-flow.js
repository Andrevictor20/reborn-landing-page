// Reborn — Palavras acendendo conforme o scroll em títulos de seções (reusa .reveal-word) e no lema de Contato
import { isReducedMotion } from "../core/env.js";

function clamp(n, min = 0, max = 1) {
  return Math.max(min, Math.min(max, n));
}

/* ---------- 1. Acendimento palavra a palavra nos textos das seções ---------- */
function initScrollLitWords() {
  if (isReducedMotion()) return () => {};

  const targets = [];

  const registerWords = (el, words) => {
    if (!words.length) return;
    el.classList.add("is-scroll-lit");
    targets.push({ el, words, lastCount: -1 });
  };

  // Lema de Contato (texto próprio para acendimento progressivo)
  document.querySelectorAll(".join-motto-quote").forEach((el) => {
    if (el.dataset.litSplit === "true") return;
    const raw = (el.textContent || "").trim();
    if (!raw) return;
    const parts = raw.split(/\s+/);
    el.dataset.litSplit = "true";
    el.setAttribute("aria-label", raw);
    el.innerHTML = parts
      .map((w) => `<span class="scroll-lit-word" aria-hidden="true">${w}</span>`)
      .join(" ");
    registerWords(el, [...el.querySelectorAll(".scroll-lit-word")]);
  });

  // Títulos h2 das seções (reusa os spans .reveal-word criados por headline-split.js)
  const attachHeadline = (h2) => {
    if (h2.dataset.litAttached === "true") return false;
    const words = [...h2.querySelectorAll(".reveal-word")];
    if (!words.length) return false;
    h2.dataset.litAttached = "true";
    registerWords(h2, words);
    return true;
  };

  document.querySelectorAll('[data-reveal="head"] h2').forEach((h2) => {
    if (attachHeadline(h2)) return;
    const mo = new MutationObserver(() => {
      if (attachHeadline(h2)) {
        mo.disconnect();
        update();
      }
    });
    mo.observe(h2, { childList: true });
  });

  const update = () => {
    const vh = window.innerHeight || 800;
    const startLine = vh * 0.92;
    const endLine = vh * 0.48;
    const span = Math.max(120, startLine - endLine);

    for (let i = 0; i < targets.length; i++) {
      const item = targets[i];
      const r = item.el.getBoundingClientRect();
      const progress = clamp((startLine - r.top) / (span + r.height * 0.35));
      const total = item.words.length;
      const litFloat = progress * total;
      const key = Math.round(litFloat * 10);
      if (key === item.lastCount) continue;
      item.lastCount = key;

      for (let j = 0; j < total; j++) {
        const wProg = clamp(litFloat - j, 0, 1);
        const opacity = 0.22 + wProg * 0.78;
        item.words[j].style.setProperty("--lit-o", opacity.toFixed(3));
      }
    }
  };

  return update;
}

export function initContinuityFlow() {
  const updateWords = initScrollLitWords();

  let raf = 0;
  const flush = () => {
    raf = 0;
    updateWords();
  };
  const onScroll = () => {
    if (!raf) raf = window.requestAnimationFrame(flush);
  };

  flush();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
}
