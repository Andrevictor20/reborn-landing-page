// Reborn — Ponto de entrada das páginas de Blog (/blog e /blog/<slug>)
import { initMotionClass } from "./core/env.js";
import { initTheme } from "./core/theme.js";
import { initNavigation } from "./components/navigation.js";
import { initSpotlight } from "./components/spotlight.js";
import { initScrollChoreography } from "./components/scroll-choreography.js";
import { initCookieConsent, hasExternalMediaConsent } from "./components/consent.js";

initMotionClass();
initTheme();
initNavigation();
initSpotlight();
initScrollChoreography();
const cookieConsent = initCookieConsent();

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
    if (resultsCount) {
      const label = visible === 1 ? "publicação" : "publicações";
      resultsCount.innerHTML = `Mostrando <strong>${visible}</strong> ${label}`;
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
}

// 3. Embeds do Instagram com pré-carregamento antecipado + respeito à LGPD + fallback anti-bloqueio
function initInstagramEmbeds() {
  const embeds = [...document.querySelectorAll("[data-instagram-embed]")];
  if (!embeds.length) return;

  const renderBlockedByConsent = (container) => {
    const slot = container.querySelector("[data-instagram-slot]");
    const originalUrl = container.dataset.originalUrl || container.dataset.embedSrc || "";
    if (!slot) return;
    const existingIframe = slot.querySelector("iframe");
    if (existingIframe) existingIframe.remove();
    container.dataset.mounted = "false";
    slot.classList.remove("is-loaded");
    slot.classList.add("is-timeout");
    const skeleton = slot.querySelector(".embed-skeleton");
    if (skeleton) {
      skeleton.innerHTML = `
        <p class="embed-fallback-msg">Mídias externas (Instagram) estão desativadas nas suas preferências de cookies.</p>
        <div class="embed-fallback-actions">
          <button type="button" class="btn-quiet" data-allow-media>Permitir e carregar post</button>
          <a class="btn-quiet" href="${originalUrl}" target="_blank" rel="noopener noreferrer">Abrir no Instagram →</a>
        </div>
      `;
      skeleton.querySelector("[data-allow-media]")?.addEventListener("click", () => {
        cookieConsent.acceptMedia();
      });
    }
  };

  const mountEmbed = (container, forceReload = false) => {
    if (!hasExternalMediaConsent()) {
      renderBlockedByConsent(container);
      return;
    }
    if (container.dataset.mounted === "true" && !forceReload) return;
    container.dataset.mounted = "true";
    const src = container.dataset.embedSrc;
    const originalUrl = container.dataset.originalUrl || src;
    const slot = container.querySelector("[data-instagram-slot]");
    if (!src || !slot) return;

    slot.classList.remove("is-loaded", "is-timeout");
    const existingIframe = slot.querySelector("iframe");
    if (existingIframe) existingIframe.remove();

    const skeleton = slot.querySelector(".embed-skeleton");
    if (skeleton) {
      skeleton.innerHTML =
        '<span class="embed-spinner" aria-hidden="true"></span><span>Carregando publicação do Instagram…</span>';
    }

    const iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = "Publicação do Instagram da equipe Reborn";
    iframe.allowFullscreen = true;
    iframe.setAttribute("allowtransparency", "true");
    iframe.setAttribute("scrolling", "no");
    iframe.referrerPolicy = "strict-origin-when-cross-origin";

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      slot.classList.remove("is-timeout");
      slot.classList.add("is-loaded");
    };

    const timer = window.setTimeout(() => {
      if (done) return;
      slot.classList.add("is-timeout");
      if (skeleton) {
        skeleton.innerHTML = `
          <p class="embed-fallback-msg">Seu navegador ou bloqueador impediu a prévia incorporada do Instagram.</p>
          <div class="embed-fallback-actions">
            <a class="btn-quiet" href="${originalUrl}" target="_blank" rel="noopener noreferrer">Ver publicação no Instagram →</a>
            <button type="button" class="btn-quiet" data-retry-instagram>Tentar novamente</button>
          </div>
        `;
        skeleton.querySelector("[data-retry-instagram]")?.addEventListener("click", () => {
          mountEmbed(container, true);
        });
      }
    }, 6500);

    iframe.addEventListener("load", finish);
    iframe.addEventListener("error", () => {
      window.clearTimeout(timer);
      slot.classList.add("is-timeout");
    });

    slot.appendChild(iframe);
  };

  window.addEventListener("reborn:consent-change", (e) => {
    const allowed = Boolean(e?.detail?.media);
    embeds.forEach((el) => {
      if (allowed) mountEmbed(el, true);
      else renderBlockedByConsent(el);
    });
  });

  if (!hasExternalMediaConsent()) {
    embeds.forEach(renderBlockedByConsent);
    return;
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            mountEmbed(entry.target);
            obs.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "1200px 0px 1200px 0px", threshold: 0 }
    );
    embeds.forEach((el) => observer.observe(el));
  } else {
    embeds.forEach((el) => mountEmbed(el));
  }
}

// 4. YouTube Lite Embed (carrega player só ao clicar)
function initYouTubeEmbeds() {
  const facades = [...document.querySelectorAll("[data-youtube-embed]")];
  facades.forEach((box) => {
    const btn = box.querySelector(".youtube-play-btn");
    const videoId = box.dataset.youtubeEmbed;
    if (!btn || !videoId) return;
    btn.addEventListener("click", () => {
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`;
      iframe.title = "Vídeo do YouTube";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      box.innerHTML = "";
      box.appendChild(iframe);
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
      button.textContent = "Erro ao copiar";
    }
  };

  document.querySelectorAll("[data-copy-code]").forEach((btn) => {
    const block = btn.closest("[data-code-block]");
    const codeEl = block?.querySelector("code");
    if (!codeEl) return;
    btn.addEventListener("click", () => copyText(codeEl.textContent || "", btn, "Copiar", "Copiado!"));
  });

  document.querySelectorAll("[data-copy-url]").forEach((btn) => {
    const url = btn.dataset.copyUrl || window.location.href;
    const isIconBtn = btn.classList.contains("share-icon-btn");
    const originalTitle = btn.getAttribute("title") || "Copiar link";
    const originalHtml = btn.innerHTML;
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(url);
        if (isIconBtn) {
          btn.classList.add("is-copied");
          btn.setAttribute("title", "Link copiado!");
          btn.innerHTML =
            '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
          window.setTimeout(() => {
            btn.classList.remove("is-copied");
            btn.setAttribute("title", originalTitle);
            btn.innerHTML = originalHtml;
          }, 2000);
        } else {
          const originalText = btn.textContent || "Copiar link";
          btn.textContent = "Link copiado!";
          window.setTimeout(() => {
            btn.textContent = originalText;
          }, 2200);
        }
      } catch {
        btn.setAttribute("title", "Erro ao copiar");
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
      lastTrigger = trigger;
      img.src = trigger.dataset.lightboxSrc || "";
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
initInstagramEmbeds();
initYouTubeEmbeds();
initCopyActions();
initLightbox();
