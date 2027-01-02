// Coreografia complementar: Text Scrub, Staggered Bento, reveal de Contato e Sticky Stacking
import { isReducedMotion, root } from "../core/env.js";
import { initMaskedHeadlines } from "../core/headline-split.js";

const clamp01 = (v) => Math.min(1, Math.max(0, v));

const BENTO_GROUPS = [
  { selector: ".stats-strip", step: "65ms" },
  { selector: ".support-grid", step: "75ms" },
  { selector: ".blog-editorial-split", step: "65ms" },
];

const STACK_DEFS = [
  { held: "#numeros", front: "#projetos", cover: 2.4 },
  { held: "#trajetoria", front: "#patrocinio" },
];

const OBSERVER_OPTS = { threshold: 0.12, rootMargin: "0px 0px -8% 0px" };

function revealOnEnter(els, className, onReveal) {
  if (!els.length) return;
  if (isReducedMotion() || !("IntersectionObserver" in window) || root.classList.contains("ambient-paused")) return;
  els.forEach((item) => item.el.classList.add(className));
  const map = new Map(els.map((item) => [item.el, item]));
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting && entry.boundingClientRect.top >= 0) return;
      const item = map.get(entry.target);
      if (!item || item.done) return;
      item.done = true;
      obs.unobserve(entry.target);
      onReveal(item);
    });
  }, OBSERVER_OPTS);
  els.forEach((item) => obs.observe(item.el));
}

function observeLayoutSections() {
  if (!("IntersectionObserver" in window)) return;
  const targets = [...document.querySelectorAll("[data-scrub-words], #patrocinio, #trajetoria")];
  if (!targets.length) return;
  const obs = new IntersectionObserver(
    (entries) => {
      let notify = false;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        obs.unobserve(entry.target);
        notify = true;
      });
      if (notify) window.dispatchEvent(new Event("reborn:layout-change"));
    },
    { rootMargin: "40% 0px 40% 0px", threshold: 0 }
  );
  targets.forEach((el) => obs.observe(el));
}

function setupBento() {
  const items = [];
  BENTO_GROUPS.forEach(({ selector, step }) => {
    document.querySelectorAll(selector).forEach((group) => {
      [...group.querySelectorAll("[data-bento]")].forEach((el, i) => {
        el.style.setProperty("--bento-i", String(i));
        el.style.setProperty("--bento-step", step);
        items.push({ el, i, stepMs: parseFloat(step) || 65 });
      });
    });
  });
  revealOnEnter(items, "is-bento-pending", (item) => {
    item.el.classList.add("is-bento-in");
    const holdMs = item.i * item.stepMs + 280 + 120;
    window.setTimeout(() => {
      item.el.classList.remove("is-bento-pending", "is-bento-in");
    }, holdMs);
  });
}

function setupContact() {
  const els = [...document.querySelectorAll("[data-contact-reveal]")].map((el) => ({ el }));
  revealOnEnter(els, "is-contact-pending", (item) => {
    item.el.classList.add("is-contact-in");
    window.setTimeout(() => item.el.classList.remove("is-contact-pending", "is-contact-in"), 360);
  });
}

function buildScrubWords(el, sourceEl = el) {
  const raw = (sourceEl.textContent || "").replace(/\s+/g, " ").trim();
  if (!raw) return false;
  const words = raw.split(" ");
  const frag = document.createDocumentFragment();
  words.forEach((word, idx) => {
    const span = document.createElement("span");
    span.className = "scrub-word";
    span.style.setProperty("--scrub-i", String(idx));
    span.textContent = word;
    frag.appendChild(span);
    if (idx < words.length - 1) frag.appendChild(document.createTextNode(" "));
  });
  el.replaceChildren(frag);
  el.dataset.scrubDone = "true";
  el.classList.add("is-scrub-ready");
  return true;
}

export function syncScrubWords(cur, next) {
  if (!cur || !next) return;
  const prev = [...cur.querySelectorAll(".scrub-word")].map((w) => w.style.getPropertyValue("--scrub-p"));
  if (!buildScrubWords(cur, next)) return;
  cur.querySelectorAll(".scrub-word").forEach((word, i) => {
    if (prev[i]) word.style.setProperty("--scrub-p", prev[i]);
  });
}

function collectScrubEntries() {
  const entries = [];
  if (isReducedMotion()) return entries;
  document.querySelectorAll("[data-scrub-words]").forEach((el) => {
    if (el.dataset.scrubDone !== "true" && !buildScrubWords(el)) return;
    entries.push({ el, words: [], last: [], first: null, top: 0, height: 1 });
  });
  return entries;
}

function refreshScrubWords(entry) {
  const first = entry.el.firstElementChild;
  if (entry.words.length && entry.first === first) return;
  entry.first = first;
  entry.words = [...entry.el.querySelectorAll(".scrub-word")];
  entry.last = new Array(entry.words.length).fill("");
}

function setupStacks() {
  const pairs = [];
  const stackQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(min-height: 681px)")
      : null;
  STACK_DEFS.forEach((def) => {
    const held = document.querySelector(def.held);
    const front = document.querySelector(def.front);
    if (!held || !front) return;
    front.classList.add("is-stack-front");
    pairs.push({ held, front, def, state: { frontTop: 0, heldH: 1, lastP: "", active: false } });
  });
  return { pairs, stackQuery };
}

/* Grade da Equipe: fade + subida suave por célula (topo a 95% da viewport), 1s, delay 0.4s */
function setupTeamGridReveal() {
  if (isReducedMotion() || !("IntersectionObserver" in window) || root.classList.contains("ambient-paused")) return;
  const pending = [];
  document.querySelectorAll("#equipe .team-arch-cell").forEach((el) => {
    if (el.dataset.gridReveal) return;
    el.dataset.gridReveal = "waiting";
    el.classList.add("is-grid-pending");
    pending.push(el);
  });
  if (!pending.length) return;
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const el = entry.target;
        if (!entry.isIntersecting && entry.boundingClientRect.top >= 0) return;
        if (el.dataset.gridReveal !== "waiting") return;
        obs.unobserve(el);
        el.dataset.gridReveal = "done";
        el.classList.remove("is-grid-pending");
        el.classList.add("is-grid-in");
        window.setTimeout(() => el.classList.remove("is-grid-in"), 1600);
      });
    },
    { threshold: 0, rootMargin: "0px 0px -5% 0px" }
  );
  pending.forEach((el) => obs.observe(el));
}

export function wireLangRevealRefresh(revealObs) {
  window.addEventListener("reborn:lang", () => {
    if (isReducedMotion()) return;
    setupTeamGridReveal();
    initMaskedHeadlines();
    const vh = window.innerHeight || 800;
    document.querySelectorAll("[data-reveal]:not([data-contact-reveal])").forEach((el) => {
      if (el.classList.contains("is-revealed")) return;
      if (el.getBoundingClientRect().top < vh * 0.9) el.classList.add("is-revealed");
      else revealObs.reveals?.observe(el);
    });
    document.querySelectorAll(".section-bridge:not(.is-in)").forEach((el) => revealObs.bridges?.observe(el));
  });
}

export function initScrollMotion() {
  setupTeamGridReveal();
  setupBento();
  setupContact();
  observeLayoutSections();
  const scrubEntries = collectScrubEntries();
  const { pairs: stackPairs, stackQuery } = setupStacks();
  const paused = () => root.classList.contains("ambient-paused");

  const measure = (sy) => {
    scrubEntries.forEach((entry) => {
      const rect = entry.el.getBoundingClientRect();
      entry.top = rect.top + sy;
      entry.height = Math.max(1, rect.height);
      refreshScrubWords(entry);
    });
    stackPairs.forEach((pair) => {
      const heldH = Math.max(1, pair.held.offsetHeight || pair.held.getBoundingClientRect().height);
      pair.held.style.setProperty("--stack-h", `${heldH.toFixed(1)}px`);
      pair.state.heldH = heldH;
      pair.state.frontTop = pair.front.getBoundingClientRect().top + sy;
    });
  };

  const update = (y, vh) => {
    if (!isReducedMotion() && !paused()) {
      for (const entry of scrubEntries) {
        refreshScrubWords(entry);
        const { words, last } = entry;
        const n = words.length;
        if (!n) continue;
        const startY = entry.top - vh * 0.78;
        const endY = entry.top + entry.height - vh * 0.42;
        const span = Math.max(120, endY - startY);
        const progress = clamp01((y - startY) / span);
        for (let i = 0; i < n; i++) {
          const p = clamp01(progress * n - i).toFixed(3);
          if (last[i] === p) continue;
          last[i] = p;
          words[i].style.setProperty("--scrub-p", p);
        }
      }
    }

    const stacksOn = stackQuery ? stackQuery.matches && !isReducedMotion() && !paused() : false;
    for (const { held, state, def } of stackPairs) {
      if (!stacksOn) {
        if (state.active) {
          state.active = false;
          state.lastP = "0";
          held.classList.remove("is-stack-held");
          held.style.setProperty("--stack-progress", "0");
        }
        continue;
      }
      let p;
      if (def.cover) {
        const overlap = (y - (state.frontTop - state.heldH)) / Math.max(1, state.heldH);
        p = clamp01(overlap * def.cover);
      } else {
        p = clamp01((y + vh - state.frontTop) / Math.max(1, vh));
      }
      const active = p > 0.001 && y < state.frontTop;
      if (active !== state.active) {
        state.active = active;
        held.classList.toggle("is-stack-held", active);
      }
      const pStr = active ? p.toFixed(3) : "0";
      if (pStr !== state.lastP) {
        state.lastP = pStr;
        held.style.setProperty("--stack-progress", pStr);
      }
    }
  };

  return { measure, update };
}
