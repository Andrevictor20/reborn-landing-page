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
  scope.querySelectorAll('[data-reveal="head"] h2:not([data-split-text])').forEach((h2) => {
    if (h2.dataset.splitDone === "true") return;
    splitHeadlineElement(h2);
  });
}

/* ---------- Split-Text mascarado (H1 hero + H2s-chave) ---------- */
const MASKED_CHAR_LIMIT = 35;
const MASKED_CHAR_STAGGER = "20ms";
const MASKED_WORD_STAGGER = "40ms";

function normalizeText(value) {
  return (value || "").replace(/\s+/g, " ").trim();
}

function buildMaskUnit(text, ctx) {
  const mask = document.createElement("span");
  mask.className = "split-mask";
  mask.setAttribute("aria-hidden", "true");
  const unit = document.createElement("span");
  unit.className = "split-unit";
  unit.setAttribute("aria-hidden", "true");
  unit.style.setProperty("--split-i", String(ctx.index++));
  unit.textContent = text;
  mask.appendChild(unit);
  return mask;
}

function buildSplitTextFragment(text, ctx) {
  const frag = document.createDocumentFragment();
  if (ctx.mode === "chars") {
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(part));
        continue;
      }
      const group = document.createElement("span");
      group.className = "split-group";
      for (const ch of [...part]) group.appendChild(buildMaskUnit(ch, ctx));
      frag.appendChild(group);
    }
    return frag;
  }
  for (const part of text.split(/(\s+)/)) {
    if (!part) continue;
    if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
    else frag.appendChild(buildMaskUnit(part, ctx));
  }
  return frag;
}

function maskChildNodes(sourceEl, targetEl, ctx) {
  for (const node of [...sourceEl.childNodes]) {
    if (node.nodeType === 3) {
      targetEl.appendChild(buildSplitTextFragment(node.nodeValue || "", ctx));
    } else if (node.nodeType === 1) {
      const tag = node.tagName;
      if (tag === "BR") {
        targetEl.appendChild(document.createElement("br"));
        continue;
      }
      const clone = node.cloneNode(false);
      maskChildNodes(node, clone, ctx);
      targetEl.appendChild(clone);
    }
  }
}

export function splitMaskedElement(el, sourceEl = el) {
  if (!el || !sourceEl) return;
  const rawText = normalizeText(sourceEl.textContent);
  if (!rawText) return;
  const charCount = [...rawText].length;
  const mode = charCount <= MASKED_CHAR_LIMIT ? "chars" : "words";
  const ctx = { mode, index: 0 };
  const builder = document.createElement("span");
  maskChildNodes(sourceEl, builder, ctx);

  el.setAttribute("aria-label", rawText);
  el.dataset.splitSource = rawText;
  el.dataset.splitMode = mode;
  el.style.setProperty("--split-stagger", mode === "chars" ? MASKED_CHAR_STAGGER : MASKED_WORD_STAGGER);
  el.replaceChildren(...builder.childNodes);
  el.dataset.splitDone = "true";
  el.classList.add("is-split-ready");
}

export function syncMaskedSplit(cur, next) {
  if (!cur || !next) return;
  splitMaskedElement(cur, next);
}

function revealMasked(el) {
  if (el.classList.contains("is-split-in")) return;
  el.classList.add("is-split-in");
}

let maskedObserver = null;

function getMaskedObserver() {
  if (!("IntersectionObserver" in window)) return null;
  if (!maskedObserver) {
    maskedObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            revealMasked(entry.target);
            maskedObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
  }
  return maskedObserver;
}

export function initMaskedHeadlines(scope = document) {
  if (isReducedMotion()) return;
  const els = [...scope.querySelectorAll("[data-split-text]")];
  if (!els.length) return;

  const io = getMaskedObserver();
  els.forEach((el) => {
    if (el.dataset.splitDone === "true") return;
    splitMaskedElement(el);
    const isHero = el.tagName === "H1" || Boolean(el.closest(".hero"));
    if (!io || isHero) {
      window.requestAnimationFrame(() => revealMasked(el));
      return;
    }
    io.observe(el);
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
