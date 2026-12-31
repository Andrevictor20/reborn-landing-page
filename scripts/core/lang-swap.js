// Troca de idioma in-place com View Transition e fallback suave, sem recarregar do início
import { isReducedMotion } from "./env.js";
import { syncHeadlineWords, syncMaskedSplit } from "./headline-split.js";
import { syncScrubWords } from "../components/scroll-motion.js";

const TRANSLATABLE_ATTRS = [
  "aria-label",
  "placeholder",
  "title",
  "alt",
  "data-label",
  "href",
  "hreflang",
  "lang",
  "aria-current",
  "data-stat-suffix",
  "data-contact-preset",
];

function normalizePath(pathname = "/") {
  let clean = pathname || "/";
  if (clean.length > 1 && clean.endsWith("/")) clean = clean.slice(0, -1);
  return clean.replace(/\/index\.html$/, "") || "/";
}

function syncElementAttrs(cur, next) {
  for (const attr of TRANSLATABLE_ATTRS) {
    if (next.hasAttribute(attr)) {
      const val = next.getAttribute(attr);
      if (cur.getAttribute(attr) !== val) cur.setAttribute(attr, val);
    } else if (attr === "aria-current" && cur.hasAttribute("aria-current")) {
      cur.removeAttribute("aria-current");
    }
  }
}

function canSkipElement(el) {
  const tag = el.tagName;
  return tag === "CANVAS" || tag === "VIDEO" || tag === "SVG" || tag === "SCRIPT" || tag === "STYLE" || tag === "IFRAME";
}

function syncTextNodesInElement(cur, next) {
  const curTexts = [...cur.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.nodeValue.trim().length > 0);
  const nextTexts = [...next.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.nodeValue.trim().length > 0);
  if (curTexts.length === nextTexts.length) {
    for (let i = 0; i < curTexts.length; i++) {
      if (curTexts[i].nodeValue !== nextTexts[i].nodeValue) {
        curTexts[i].nodeValue = nextTexts[i].nodeValue;
      }
    }
    return true;
  }
  return false;
}

export function syncDomSubtree(cur, next) {
  if (!cur || !next) return;
  if (canSkipElement(cur)) return;

  syncElementAttrs(cur, next);

  if (cur.hasAttribute?.("data-scrub-words") && cur.dataset.scrubDone === "true") {
    syncScrubWords(cur, next);
    return;
  }
  if (cur.hasAttribute?.("data-split-text") && cur.dataset.splitDone === "true") {
    syncMaskedSplit(cur, next);
    return;
  }
  if (cur.tagName === "H2" && cur.dataset.splitDone === "true") {
    syncHeadlineWords(cur, next);
    return;
  }
  if (cur.classList?.contains("footer-wordmark") && cur.dataset.splitDone === "true") {
    return;
  }

  const curElems = [...cur.children];
  const nextElems = [...next.children];

  if (curElems.length === 0 && nextElems.length === 0) {
    if (cur.textContent !== next.textContent) cur.textContent = next.textContent;
    return;
  }

  if (curElems.length === nextElems.length && curElems.every((el, i) => el.tagName === nextElems[i].tagName)) {
    const textsSynced = syncTextNodesInElement(cur, next);
    if (!textsSynced && !cur.querySelector("canvas, video, iframe")) {
      const imported = [...next.childNodes].map((node) => document.importNode(node, true));
      cur.replaceChildren(...imported);
      return;
    }
    for (let i = 0; i < curElems.length; i++) {
      syncDomSubtree(curElems[i], nextElems[i]);
    }
    return;
  }

  if (!cur.querySelector("canvas, video, iframe")) {
    const imported = [...next.childNodes].map((node) => document.importNode(node, true));
    cur.replaceChildren(...imported);
    return;
  }

  for (let i = 0; i < curElems.length; i++) {
    const cEl = curElems[i];
    const nEl = cEl.id ? next.querySelector(`#${CSS.escape(cEl.id)}`) : nextElems[i];
    if (nEl && cEl.tagName === nEl.tagName) syncDomSubtree(cEl, nEl);
  }
}

function syncHeadMeta(nextDoc) {
  document.documentElement.lang = nextDoc.documentElement.lang || "pt-BR";
  if (nextDoc.title) document.title = nextDoc.title;

  const selectors = [
    ['meta[name="description"]', "content"],
    ['link[rel="canonical"]', "href"],
    ['meta[property="og:title"]', "content"],
    ['meta[property="og:description"]', "content"],
    ['meta[property="og:url"]', "content"],
    ['meta[property="og:locale"]', "content"],
  ];
  for (const [sel, attr] of selectors) {
    const cur = document.head.querySelector(sel);
    const nxt = nextDoc.head.querySelector(sel);
    if (cur && nxt && nxt.hasAttribute(attr)) {
      cur.setAttribute(attr, nxt.getAttribute(attr));
    }
  }
}

let langSwapInFlight = false;

export async function performLanguageSwap(url, { pushHistory = true } = {}) {
  if (langSwapInFlight) return;
  langSwapInFlight = true;
  const root = document.documentElement;
  const savedScrollY = window.scrollY;

  try {
    const res = await fetch(url.href, { credentials: "same-origin" });
    if (!res.ok) {
      window.location.assign(url.href);
      return;
    }
    const html = await res.text();
    const nextDoc = new DOMParser().parseFromString(html, "text/html");

    const applySwap = () => {
      syncHeadMeta(nextDoc);
      syncDomSubtree(document.getElementById("site-header"), nextDoc.getElementById("site-header"));
      syncDomSubtree(document.getElementById("mobile-menu"), nextDoc.getElementById("mobile-menu"));
      syncDomSubtree(document.querySelector("main"), nextDoc.querySelector("main"));
      syncDomSubtree(document.querySelector("footer.site-footer"), nextDoc.querySelector("footer.site-footer"));

      if (pushHistory) {
        window.history.pushState({ langSwap: true, href: url.href }, "", url.href);
      }
      if (Math.abs(window.scrollY - savedScrollY) > 2) {
        window.scrollTo({ top: savedScrollY, behavior: "instant" });
      }
      document.dispatchEvent(new CustomEvent("reborn:lang", { detail: { lang: document.documentElement.lang } }));
      window.dispatchEvent(new Event("reborn:layout-change"));
    };

    if (isReducedMotion()) {
      applySwap();
      return;
    }

    if (typeof document.startViewTransition === "function") {
      root.classList.add("is-lang-transition");
      const cleanup = () => root.classList.remove("is-lang-transition");
      try {
        const vt = document.startViewTransition(applySwap);
        await vt.finished.then(cleanup, cleanup);
      } catch {
        cleanup();
        applySwap();
      }
      return;
    }

    root.classList.add("is-lang-fading");
    await new Promise((r) => window.setTimeout(r, 150));
    applySwap();
    root.classList.remove("is-lang-fading");
    root.classList.add("is-lang-entering");
    window.setTimeout(() => root.classList.remove("is-lang-entering"), 280);
  } catch {
    window.location.assign(url.href);
  } finally {
    langSwapInFlight = false;
  }
}

export function setupLanguageTransitions() {
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const langAnchor = e.target.closest?.(".lang-switch a[href]");
    if (!langAnchor) return;

    let url;
    try {
      url = new URL(langAnchor.href, window.location.href);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin) return;
    if (normalizePath(url.pathname) === normalizePath(window.location.pathname)) {
      e.preventDefault();
      return;
    }

    e.preventDefault();
    performLanguageSwap(url, { pushHistory: true });
  });

  window.addEventListener("popstate", (e) => {
    if (e.state?.langSwap) {
      try {
        const url = new URL(window.location.href);
        performLanguageSwap(url, { pushHistory: false });
      } catch {}
    }
  });
}
