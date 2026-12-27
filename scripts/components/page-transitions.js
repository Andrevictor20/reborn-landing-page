// Transições cinematográficas bidirecionais entre Home, Blog e Artigos
// - Cross-Document View Transitions (pageswap + pagereveal) com direção e morph de capa/título
// - Prefetch inteligente no hover/foco para eliminar latência antes da troca
// - Fallback suave (compositor-only) para navegadores sem @view-transition MPA
import { isReducedMotion } from "../core/env.js";
import { setupLanguageTransitions } from "../core/lang-swap.js";

const TX_STORAGE_KEY = "reborn_page_tx";
const MORPH_STORAGE_KEY = "reborn_vt_morph";
const MORPH_TTL_MS = 6000;
const FALLBACK_LEAVE_MS = 320;
const FALLBACK_ENTER_MS = 520;

const prefetchedUrls = new Set();

function normalizePath(pathname = "/") {
  let clean = pathname || "/";
  if (clean.length > 1 && clean.endsWith("/")) {
    clean = clean.slice(0, -1);
  }
  clean = clean.replace(/\/index\.html$/, "") || "/";
  return clean;
}

function classifyRoute(pathname = "/") {
  const p = normalizePath(pathname);
  if (p === "/" || p === "/en") return { kind: "home", slug: "" };
  if (p === "/blog" || p === "/en/blog") return { kind: "blog-index", slug: "" };
  const articleMatch = p.match(/^\/(?:en\/)?blog\/([^/]+)$/);
  if (articleMatch) return { kind: "blog-article", slug: articleMatch[1] };
  if (p === "/privacidade" || p === "/termos" || p === "/en/privacy" || p === "/en/terms") {
    return { kind: "legal", slug: "" };
  }
  return { kind: "other", slug: "" };
}

function getTransitionInfo(fromPath, toPath) {
  const from = classifyRoute(fromPath);
  const to = classifyRoute(toPath);

  if (from.kind === "home" && (to.kind === "blog-index" || to.kind === "blog-article")) {
    return {
      direction: "forward",
      types: ["forward", to.kind === "blog-article" ? "to-article" : "to-blog"],
      from,
      to,
    };
  }
  if (from.kind === "blog-index" && to.kind === "blog-article") {
    return { direction: "forward", types: ["forward", "to-article"], from, to };
  }
  if (from.kind === "blog-article" && to.kind === "blog-index") {
    return { direction: "backward", types: ["backward", "to-blog-back"], from, to };
  }
  if ((from.kind === "blog-index" || from.kind === "blog-article") && to.kind === "home") {
    return { direction: "backward", types: ["backward", "to-home"], from, to };
  }
  if (from.kind === "home" && to.kind === "legal") {
    return { direction: "forward", types: ["forward"], from, to };
  }
  if (from.kind === "legal" && to.kind === "home") {
    return { direction: "backward", types: ["backward", "to-home"], from, to };
  }
  if (from.kind === "blog-article" && to.kind === "blog-article" && from.slug !== to.slug) {
    return { direction: "forward", types: ["forward", "to-article"], from, to };
  }

  return { direction: "cross", types: ["cross"], from, to };
}

function isCrossPageBlogOrHome(fromPath, toPath) {
  const fromNorm = normalizePath(fromPath);
  const toNorm = normalizePath(toPath);
  if (fromNorm === toNorm) return false;
  const from = classifyRoute(fromNorm);
  const to = classifyRoute(toNorm);
  return from.kind !== "other" && to.kind !== "other";
}

function shouldHandleAnchor(anchor) {
  if (!anchor || !anchor.href) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download")) return null;
  const rel = (anchor.getAttribute("rel") || "").toLowerCase();
  if (rel.includes("external")) return null;

  let url;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (!isCrossPageBlogOrHome(window.location.pathname, url.pathname)) return null;

  return url;
}

function prefetchUrl(url) {
  if (!url) return;
  const key = url.pathname + url.search;
  if (prefetchedUrls.has(key)) return;
  const conn = navigator.connection;
  if (conn && (conn.saveData || conn.effectiveType === "slow-2g" || conn.effectiveType === "2g")) {
    return;
  }
  prefetchedUrls.add(key);

  const link = document.createElement("link");
  link.rel = "prefetch";
  link.as = "document";
  link.href = url.href;
  document.head.appendChild(link);
}

function findCardForSlug(slug) {
  if (!slug) return null;
  const links = document.querySelectorAll(
    ".blog-lead-link, .blog-spotlight-link, .blog-grid-entry-link, .blog-index-link, .article-related-card"
  );
  for (const link of links) {
    try {
      const linkUrl = new URL(link.href, window.location.href);
      const info = classifyRoute(linkUrl.pathname);
      if (info.kind === "blog-article" && info.slug === slug) {
        return link;
      }
    } catch {
      // ignora URLs inválidas
    }
  }
  return null;
}

function assignMorphNamesForCard(cardLink) {
  if (!cardLink) return [];
  const assigned = [];
  const coverImg = cardLink.querySelector(".blog-frame img");
  const titleEl = cardLink.querySelector("h2, h3");
  if (coverImg) {
    coverImg.style.viewTransitionName = "blog-active-cover";
    assigned.push(coverImg);
  }
  if (titleEl) {
    titleEl.style.viewTransitionName = "blog-active-title";
    assigned.push(titleEl);
  }
  return assigned;
}

function assignMorphNamesForArticle() {
  const assigned = [];
  const coverImg = document.querySelector(".article-cover img");
  const titleEl = document.querySelector(".article-header h1");
  if (coverImg) {
    coverImg.style.viewTransitionName = "blog-active-cover";
    assigned.push(coverImg);
  }
  if (titleEl) {
    titleEl.style.viewTransitionName = "blog-active-title";
    assigned.push(titleEl);
  }
  return assigned;
}

function clearMorphNames(elements) {
  for (const el of elements) {
    if (el && el.style) {
      el.style.viewTransitionName = "";
    }
  }
}

function readMorphState() {
  try {
    const raw = sessionStorage.getItem(MORPH_STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(MORPH_STORAGE_KEY);
    const parsed = JSON.parse(raw);
    if (!parsed || Date.now() - Number(parsed.ts || 0) > MORPH_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeMorphState(slug) {
  if (!slug) return;
  try {
    sessionStorage.setItem(MORPH_STORAGE_KEY, JSON.stringify({ slug, ts: Date.now() }));
  } catch {
    // ignora storage bloqueado
  }
}

function setupViewTransitions() {
  let lastClickedCard = null;
  let lastClickedAt = 0;

  document.addEventListener(
    "pointerdown",
    (e) => {
      const card = e.target.closest?.(
        ".blog-lead-link, .blog-spotlight-link, .blog-grid-entry-link, .blog-index-link, .article-related-card"
      );
      if (card) {
        lastClickedCard = card;
        lastClickedAt = Date.now();
      }
    },
    { passive: true }
  );

  window.addEventListener("pageswap", async (event) => {
    if (!event.viewTransition || isReducedMotion()) return;
    const activation = event.activation;
    const toPath = activation?.entry?.url ? new URL(activation.entry.url).pathname : "";
    const info = getTransitionInfo(window.location.pathname, toPath);

    info.types.forEach((t) => event.viewTransition.types.add(t));

    const assigned = [];
    if (info.to.kind === "blog-article") {
      const recentCard =
        lastClickedCard && Date.now() - lastClickedAt < 1500
          ? lastClickedCard
          : findCardForSlug(info.to.slug);
      if (recentCard) {
        assigned.push(...assignMorphNamesForCard(recentCard));
        writeMorphState(info.to.slug);
      }
    } else if (info.from.kind === "blog-article" && (info.to.kind === "blog-index" || info.to.kind === "home")) {
      assigned.push(...assignMorphNamesForArticle());
      writeMorphState(info.from.slug);
    }

    if (assigned.length) {
      try {
        await event.viewTransition.finished;
      } catch {
        // InvalidStateError quando transição é pulada
      } finally {
        clearMorphNames(assigned);
      }
    }
  });

  window.addEventListener("pagereveal", async (event) => {
    if (!event.viewTransition || isReducedMotion()) return;

    const activation = window.navigation?.activation;
    let fromPath = "";
    if (activation?.from?.url) {
      fromPath = new URL(activation.from.url).pathname;
    } else if (document.referrer) {
      try {
        const ref = new URL(document.referrer);
        if (ref.origin === window.location.origin) fromPath = ref.pathname;
      } catch {
        // ignora referrer inválido
      }
    }

    const toPath = window.location.pathname;
    const info = fromPath ? getTransitionInfo(fromPath, toPath) : { direction: "cross", types: ["cross"], from: classifyRoute("/"), to: classifyRoute(toPath) };
    info.types.forEach((t) => event.viewTransition.types.add(t));

    const morphState = readMorphState();
    const assigned = [];
    if (morphState?.slug) {
      if (info.to.kind === "blog-article" && info.to.slug === morphState.slug) {
        assigned.push(...assignMorphNamesForArticle());
      } else if (info.to.kind === "blog-index" || info.to.kind === "home") {
        const card = findCardForSlug(morphState.slug);
        if (card) assigned.push(...assignMorphNamesForCard(card));
      }
    }

    if (assigned.length) {
      try {
        await event.viewTransition.finished;
      } catch {
        // ignora InvalidStateError
      } finally {
        clearMorphNames(assigned);
      }
    }
  });
}

function setupFallbackTransitions() {
  const root = document.documentElement;
  const supportsCrossDocVT = "onpagereveal" in window;

  if (root.classList.contains("page-entering")) {
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        root.classList.remove("page-entering");
        delete root.dataset.txDir;
      }, FALLBACK_ENTER_MS + 40);
    });
  }

  window.addEventListener("pageshow", () => {
    root.classList.remove("is-page-leaving");
  });

  if (supportsCrossDocVT) return;

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || isReducedMotion()) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const anchor = e.target.closest?.("a[href]");
    const url = shouldHandleAnchor(anchor);
    if (!url) return;

    e.preventDefault();
    const info = getTransitionInfo(window.location.pathname, url.pathname);
    try {
      sessionStorage.setItem(TX_STORAGE_KEY, JSON.stringify({ dir: info.direction, ts: Date.now() }));
    } catch {
      // ignora storage bloqueado
    }
    root.dataset.txDir = info.direction;
    root.classList.add("is-page-leaving");

    window.setTimeout(() => {
      window.location.assign(url.href);
    }, FALLBACK_LEAVE_MS);
  });
}

function setupPrefetchListeners() {
  const handleIntent = (e) => {
    const anchor = e.target.closest?.("a[href]");
    const url = shouldHandleAnchor(anchor);
    if (url) prefetchUrl(url);
  };

  document.addEventListener("pointerenter", handleIntent, { capture: true, passive: true });
  document.addEventListener("focusin", handleIntent, { passive: true });
  document.addEventListener("touchstart", handleIntent, { passive: true });
}

export function initPageTransitions() {
  setupPrefetchListeners();
  setupLanguageTransitions();
  setupViewTransitions();
  setupFallbackTransitions();
}
