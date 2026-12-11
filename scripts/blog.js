// Reborn — Ponto de entrada das páginas de Blog (/blog e /blog/<slug>)
import { initMotionClass, isEn } from "./core/env.js";
import { initTheme } from "./core/theme.js?v=2";
import { initAnalytics, trackEvent } from "./core/analytics.js";
import { initNavigation } from "./components/navigation.js";
import { initSpotlight } from "./components/spotlight.js";
import { initCustomCursor } from "./components/custom-cursor.js";
import { initScrollChoreography } from "./components/scroll-choreography.js";
import { initCookieConsent, hasExternalMediaConsent } from "./components/consent.js";
import { initSkeletons } from "./components/skeleton.js";
import { initPageTransitions } from "./components/page-transitions.js?v=2";

const en = isEn();
const T = en
  ? {
      showing: "Showing ",
      onePost: " article",
      manyPosts: " articles",
      ytTitle: "YouTube video",
      copyCode: "Copy",
      copiedCode: "Copied!",
      copyErr: "Copy failed",
      copyLink: "Copy link",
      copiedLink: "Link copied!",
    }
  : {
      showing: "Mostrando ",
      onePost: " publicação",
      manyPosts: " publicações",
      ytTitle: "Vídeo do YouTube",
      copyCode: "Copiar",
      copiedCode: "Copiado!",
      copyErr: "Erro ao copiar",
      copyLink: "Copiar link",
      copiedLink: "Link copiado!",
    };

initMotionClass();
initPageTransitions();
initSkeletons();
initTheme();
initAnalytics();
initNavigation();
initSpotlight();
initCustomCursor();
initScrollChoreography();
initCookieConsent();

function normalizeText(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// 1. Filtros recolhíveis e busca instantânea na página /blog
function initBlogCatalog() {
  const grid = document.getElementById("blog-catalog-grid");
  if (!grid) return;

  const cards = [...grid.querySelectorAll("[data-blog-card]")];
  const pillarTabs = [...document.querySelectorAll("[data-filter-pillar]")];
  const categoryChips = [...document.querySelectorAll("[data-filter-category]")];
  const levelPills = [...document.querySelectorAll("[data-filter-level]")];
  const levelBar = document.querySelector("[data-level-bar]");
  const searchInput = document.getElementById("blog-search-input");
  const resultsCount = document.getElementById("blog-results-count");
  const clearBtn = document.getElementById("blog-clear-filters");
  const emptyState = document.getElementById("blog-empty-state");
  const spotlight = document.querySelector("[data-blog-spotlight]");
  const resetBtns = [...document.querySelectorAll("[data-reset-filters]")];

  const filterToggle = document.getElementById("blog-filter-toggle");
  const filterDrawer = document.getElementById("blog-filter-drawer");
  const filterBadge = document.getElementById("blog-filter-badge");
  const filterDone = document.getElementById("blog-filter-done");

  const params = new URLSearchParams(window.location.search);
  const state = {
    pillar: params.get("pilar") || "all",
    category: params.get("categoria") || "all",
    level: params.get("nivel") || "all",
    query: params.get("q") || "",
  };

  if (searchInput && state.query) searchInput.value = state.query;

  const setDrawerOpen = (open) => {
    if (!filterDrawer || !filterToggle) return;
    filterDrawer.hidden = !open;
    filterToggle.setAttribute("aria-expanded", String(open));
  };

  filterToggle?.addEventListener("click", () => {
    const isOpen = filterToggle.getAttribute("aria-expanded") === "true";
    setDrawerOpen(!isOpen);
  });

  filterDone?.addEventListener("click", () => setDrawerOpen(false));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && filterDrawer && !filterDrawer.hidden) {
      setDrawerOpen(false);
      filterToggle?.focus();
    }
  });

  const syncUrl = () => {
    const next = new URLSearchParams();
    if (state.pillar !== "all") next.set("pilar", state.pillar);
    if (state.category !== "all") next.set("categoria", state.category);
    if (state.level !== "all") next.set("nivel", state.level);
    if (state.query.trim()) next.set("q", state.query.trim());
    const qs = next.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    if (window.history?.replaceState) window.history.replaceState(null, "", nextUrl);
  };

  const syncGridColumns = () => {
    const visibleCards = cards.filter((card) => !card.hidden);
    const count = visibleCards.length;
    let cols = 3;
    if (window.innerWidth <= 767 || count === 1) cols = 1;
    else if (window.innerWidth <= 1199 || count === 2 || count === 4) cols = 2;

    cards.forEach((card) => {
      delete card.dataset.colStart;
      delete card.dataset.colEnd;
    });

    visibleCards.forEach((card, idx) => {
      const col = idx % cols;
      card.dataset.colStart = String(col === 0);
      card.dataset.colEnd = String(col === cols - 1);
    });
  };

  window.addEventListener("resize", syncGridColumns, { passive: true });

  const applyFilters = () => {
    const q = normalizeText(state.query);
    let visible = 0;

    pillarTabs.forEach((btn) => {
      const active = btn.dataset.filterPillar === state.pillar;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    categoryChips.forEach((chip) => {
      const chipPillar = chip.dataset.chipPillar;
      const shouldHide = state.pillar !== "all" && chipPillar && chipPillar !== state.pillar;
      chip.hidden = Boolean(shouldHide);
      chip.classList.toggle("is-active", chip.dataset.filterCategory === state.category);
    });

    if (levelBar) {
      levelBar.hidden = state.pillar === "noticias";
    }

    levelPills.forEach((pill) => {
      pill.classList.toggle("is-active", pill.dataset.filterLevel === state.level);
    });

    cards.forEach((card) => {
      const matchPillar = state.pillar === "all" || card.dataset.pillar === state.pillar;
      const matchCat = state.category === "all" || card.dataset.category === state.category;
      const matchLevel = state.level === "all" || card.dataset.level === state.level;
      const matchQuery = !q || (card.dataset.search || "").includes(q);
      const show = matchPillar && matchCat && matchLevel && matchQuery;
      card.hidden = !show;
      if (show) visible += 1;
    });

    const drawerFilterCount = (state.category !== "all" ? 1 : 0) + (state.level !== "all" ? 1 : 0);
    if (filterBadge) {
      filterBadge.textContent = String(drawerFilterCount);
      filterBadge.hidden = drawerFilterCount === 0;
    }
    if (filterToggle) {
      filterToggle.classList.toggle("has-active", drawerFilterCount > 0);
    }

    const hasActiveFilter =
      state.pillar !== "all" || drawerFilterCount > 0 || Boolean(q);

    if (spotlight) spotlight.hidden = hasActiveFilter;
    if (clearBtn) clearBtn.hidden = !hasActiveFilter;
    if (emptyState) emptyState.hidden = visible > 0;
    grid.dataset.visibleCount = String(visible);
    syncGridColumns();
    if (resultsCount) {
      const label = visible === 1 ? T.onePost : T.manyPosts;
      const strong = document.createElement("strong");
      strong.textContent = String(visible);
      resultsCount.replaceChildren(T.showing, strong, label);
    }

    syncUrl();
  };

  const resetAll = () => {
    state.pillar = "all";
    state.category = "all";
    state.level = "all";
    state.query = "";
    if (searchInput) searchInput.value = "";
    applyFilters();
  };

    pillarTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      state.pillar = tab.dataset.filterPillar || "all";
      state.category = "all";
      if (state.pillar === "noticias") state.level = "all";
      trackEvent("blog_filter", { pillar: state.pillar });
      applyFilters();
    });
  });

  categoryChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      state.category = chip.dataset.filterCategory || "all";
      applyFilters();
    });
  });

  levelPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      state.level = pill.dataset.filterLevel || "all";
      applyFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      state.query = searchInput.value;
      applyFilters();
    });
  }

  if (clearBtn) clearBtn.addEventListener("click", resetAll);
  resetBtns.forEach((btn) => btn.addEventListener("click", resetAll));

  applyFilters();
}

// 2. Barra de progresso de leitura + destaque automático no sumário (TOC)
function initReadingExperience() {
  const bar = document.getElementById("reading-progress-bar");
  const prose = document.querySelector(".article-prose");
  if (bar && prose) {
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = prose.getBoundingClientRect();
      const total = Math.max(1, prose.offsetHeight - window.innerHeight * 0.65);
      const passed = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.2));
      bar.style.transform = `scaleX(${(passed / total).toFixed(4)})`;
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }

  const tocLinks = [...document.querySelectorAll("[data-toc-link]")];
  if (tocLinks.length && "IntersectionObserver" in window) {
    const headings = tocLinks
      .map((link) => document.getElementById(link.dataset.tocLink || ""))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            tocLinks.forEach((link) => {
              link.classList.toggle("is-active", link.dataset.tocLink === entry.target.id);
            });
          }
        }
      },
      { rootMargin: "-18% 0px -68% 0px", threshold: 0 }
    );
    headings.forEach((h) => observer.observe(h));
  }

  // View transition morph para capa do artigo ao clicar em um post do blog
  if ("onpagereveal" in window) {
    document.querySelectorAll(".blog-lead-link, .blog-spotlight-link, .blog-grid-entry-link, .blog-index-link").forEach((link) => {
      link.addEventListener("click", () => {
        const img = link.querySelector(".blog-frame img");
        if (img) {
          img.style.viewTransitionName = "blog-cover-hero";
          try {
            sessionStorage.setItem("reborn_vt_cover", link.getAttribute("href") || "");
          } catch {}
        }
      });
    });

    window.addEventListener("pagereveal", async (event) => {
      if (!event.viewTransition) return;
      const coverImg = document.querySelector(".article-cover img");
      if (!coverImg) return;
      let matched = false;
      try {
        const expected = sessionStorage.getItem("reborn_vt_cover");
        sessionStorage.removeItem("reborn_vt_cover");
        if (expected && window.location.pathname.endsWith(expected)) matched = true;
      } catch {}
      if (!matched) return;
      coverImg.style.viewTransitionName = "blog-cover-hero";
      try {
        await event.viewTransition.finished;
      } catch {}
      coverImg.style.viewTransitionName = "";
    });
  }
}

// 3. YouTube Lite Embed (carrega player só ao clicar, respeitando preferência de cookies)
function initYouTubeEmbeds() {
  const facades = [...document.querySelectorAll("[data-youtube-embed]")];
  facades.forEach((box) => {
    const btn = box.querySelector(".youtube-play-btn");
    const videoId = box.dataset.youtubeEmbed;
    if (!btn || !videoId) return;
    btn.addEventListener("click", () => {
      if (!hasExternalMediaConsent()) {
        const openSettings = document.querySelector("[data-open-cookie-settings]");
        if (openSettings) openSettings.click();
        return;
      }
      trackEvent("youtube_play", { video_id: videoId });
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`;
      iframe.title = T.ytTitle;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      box.replaceChildren(iframe);
    });
  });
}

// 5. Botões de copiar código e copiar link do artigo
function initCopyActions() {
  const copyText = async (text, button, defaultLabel, successLabel) => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = successLabel;
      window.setTimeout(() => {
        button.textContent = defaultLabel;
      }, 2200);
    } catch {
      button.textContent = T.copyErr;
    }
  };

  document.querySelectorAll("[data-copy-code]").forEach((btn) => {
    const block = btn.closest("[data-code-block]");
    const codeEl = block?.querySelector("code");
    if (!codeEl) return;
    btn.addEventListener("click", () => copyText(codeEl.textContent || "", btn, T.copyCode, T.copiedCode));
  });

  document.querySelectorAll("[data-copy-url]").forEach((btn) => {
    const url = btn.dataset.copyUrl || window.location.href;
    const isIconBtn = btn.classList.contains("share-icon-btn");
    const originalTitle = btn.getAttribute("title") || T.copyLink;
    const originalHtml = btn.innerHTML;
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(url);
        if (isIconBtn) {
          btn.classList.add("is-copied");
          btn.setAttribute("title", T.copiedLink);
          btn.innerHTML =
            '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
          window.setTimeout(() => {
            btn.classList.remove("is-copied");
            btn.setAttribute("title", originalTitle);
            btn.innerHTML = originalHtml;
          }, 2000);
        } else {
          const originalText = btn.textContent || T.copyLink;
          btn.textContent = T.copiedLink;
          window.setTimeout(() => {
            btn.textContent = originalText;
          }, 2200);
        }
      } catch {
        btn.setAttribute("title", T.copyErr);
      }
    });
  });
}

// 6. Lightbox acessível para fotos e galerias
function initLightbox() {
  const modal = document.getElementById("blog-lightbox");
  const img = document.getElementById("blog-lightbox-img");
  const caption = document.getElementById("blog-lightbox-caption");
  const closeBtn = modal?.querySelector("[data-lightbox-close]");
  if (!modal || !img || !caption) return;

  let lastTrigger = null;

  const close = () => {
    modal.hidden = true;
    document.body.style.overflow = "";
    img.src = "";
    if (lastTrigger) lastTrigger.focus();
  };

  document.querySelectorAll("[data-lightbox-src]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const rawSrc = (trigger.dataset.lightboxSrc || "").trim();
      if (!rawSrc || (!rawSrc.startsWith("/") && !/^https:\/\//i.test(rawSrc))) return;
      lastTrigger = trigger;
      img.src = rawSrc;
      img.alt = trigger.dataset.lightboxAlt || "";
      caption.textContent = trigger.dataset.lightboxCaption || "";
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      closeBtn?.focus();
    });
  });

  closeBtn?.addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener("keydown", (e) => {
    if (!modal.hidden && e.key === "Escape") close();
  });
}

initBlogCatalog();
initReadingExperience();
initYouTubeEmbeds();
initCopyActions();
initLightbox();
