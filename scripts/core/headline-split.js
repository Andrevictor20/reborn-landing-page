// Split títulos, wordmark e sincronização de palavras entre idiomas
import { isReducedMotion } from "./env.js";

function computeWordStagger(total) {
  if (total <= 1) return 0;
  return Math.min(28, 240 / (total - 1));
}

function buildWordFragment(h2, rawText) {
  const words = rawText.split(" ");
  const staggerMs = computeWordStagger(words.length);
  h2.style.setProperty("--word-stagger", `${staggerMs.toFixed(1)}ms`);

  const frag = document.createDocumentFragment();
  words.forEach((word, idx) => {
    const mask = document.createElement("span");
    mask.className = "reveal-word-mask";
    mask.setAttribute("aria-hidden", "true");
    const inner = document.createElement("span");
    inner.className = "reveal-word";
    inner.style.setProperty("--word-i", String(idx));
    inner.textContent = word;
    mask.appendChild(inner);
    frag.appendChild(mask);
    if (idx < words.length - 1) frag.appendChild(document.createTextNode(" "));
  });
  return frag;
}

export function splitHeadlineElement(h2) {
  if (!h2) return;
  const rawText = (h2.textContent || "").replace(/\s+/g, " ").trim();
  if (!rawText) return;
  h2.setAttribute("aria-label", rawText);
  h2.replaceChildren(buildWordFragment(h2, rawText));
  h2.dataset.splitDone = "true";
  h2.classList.add("is-split-ready");
}

export function syncHeadlineWords(h2, nextH2) {
  if (!h2 || !nextH2) return;
  const rawText = (nextH2.textContent || "").replace(/\s+/g, " ").trim();
  if (!rawText) return;
  h2.setAttribute("aria-label", rawText);
  h2.replaceChildren(buildWordFragment(h2, rawText));
}

export function splitHeadlineWords(scope = document) {
  if (isReducedMotion()) return;
  scope.querySelectorAll('[data-reveal="head"] h2').forEach((h2) => {
    if (h2.dataset.splitDone === "true") return;
    splitHeadlineElement(h2);
  });
}

export function splitWordmarkChars(footerWordmark) {
  if (!footerWordmark || isReducedMotion() || footerWordmark.dataset.splitDone === "true") return;
  footerWordmark.querySelectorAll(".wordmark-outline, .wordmark-fill, .wordmark-ember").forEach((layer) => {
    const text = (layer.textContent || "").trim();
    if (!text) return;
    const frag = document.createDocumentFragment();
    [...text].forEach((ch, idx) => {
      const mask = document.createElement("span");
      mask.className = "wordmark-char-mask";
      const span = document.createElement("span");
      span.className = "wordmark-char";
      span.style.setProperty("--char-i", String(idx));
      span.textContent = ch;
      mask.appendChild(span);
      frag.appendChild(mask);
    });
    layer.replaceChildren(frag);
  });
  footerWordmark.dataset.splitDone = "true";
  footerWordmark.classList.add("is-split-ready");
}

export function scheduleHeadlineSplit({ footerWordmark = null, timeoutMs = 4500 } = {}) {
  let scheduled = false;
  const events = ["pointerdown", "scroll", "wheel", "touchstart", "keydown"];
  const run = () => {
    if (scheduled) return;
    scheduled = true;
    events.forEach((ev) => window.removeEventListener(ev, run));
    const runSplit = () => {
      splitHeadlineWords();
      splitWordmarkChars(footerWordmark);
    };
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(runSplit, { timeout: 1500 });
    } else {
      window.setTimeout(runSplit, 200);
    }
  };
  events.forEach((ev) => window.addEventListener(ev, run, { once: true, passive: true }));
  window.setTimeout(run, timeoutMs);
}
