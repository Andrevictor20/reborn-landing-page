// Coreografia de transições entre seções: Lenis inercial + Scroll-Driven + atmosfera contínua
import { isReducedMotion, isEn, root } from "../core/env.js";
import Lenis from "../vendor/lenis.mjs";
import { CHAPTER_PROFILES, ATMO_KEYS } from "../data/atmosphere-profiles.js";

function smoothstep01(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

function splitHeadlineWords() {
  if (isReducedMotion()) return;
  document.querySelectorAll('[data-reveal="head"] h2').forEach((h2) => {
    if (h2.dataset.splitDone === "true") return;
    const rawText = (h2.textContent || "").replace(/\s+/g, " ").trim();
    if (!rawText) return;
    h2.setAttribute("aria-label", rawText);

    const frag = document.createDocumentFragment();
    const words = rawText.split(" ");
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
    h2.replaceChildren(frag);
    h2.dataset.splitDone = "true";
    h2.classList.add("is-split-ready");
  });
}

function splitWordmarkChars(footerWordmark) {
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

export function initScrollChoreography() {
  const scheduleSplit = typeof window.requestIdleCallback === "function"
    ? (cb) => window.requestIdleCallback(cb, { timeout: 1500 })
    : (cb) => window.setTimeout(cb, 200);
  const revealItems = [...document.querySelectorAll(".reveal-item")];
  const cinemaReveals = [...document.querySelectorAll("[data-reveal]")];
  const sectionBridges = [...document.querySelectorAll(".section-bridge")];
  const heroSection = document.getElementById("inicio");
  const numbersSection = document.getElementById("numeros");
  const atmoEl = document.querySelector(".cinema-atmosphere");
  const projectsSticky = document.querySelector(".projects-art-sticky");
  const timelineWrap = document.querySelector(".timeline-wrap");
  const timelineProgress = document.querySelector(".timeline-progress");
  const footerWordmark = document.getElementById("footer-wordmark");
  let splitScheduled = false;
  const runSplitOnce = () => {
    if (splitScheduled) return;
    splitScheduled = true;
    ["pointerdown", "scroll", "wheel", "touchstart", "keydown"].forEach((ev) =>
      window.removeEventListener(ev, runSplitOnce)
    );
    scheduleSplit(() => {
      splitHeadlineWords();
      splitWordmarkChars(footerWordmark);
    });
  };
  ["pointerdown", "scroll", "wheel", "touchstart", "keydown"].forEach((ev) =>
    window.addEventListener(ev, runSplitOnce, { once: true, passive: true })
  );
  window.setTimeout(runSplitOnce, 4500);
  const pageScrollBar = document.getElementById("page-scroll-bar");
  const pageScrollPct = document.getElementById("page-scroll-pct");
  const motionToggleBtns = [...document.querySelectorAll("[data-toggle-ambient-motion]")];

  const supportsNativeScrollProgress = Boolean(
    typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("(animation-timeline: scroll()) and (animation-range: 0% 100%)")
  );

  // Lenis: inércia suave apenas em desktop/wheel, preservando touch nativo e reduced-motion
  let lenis = null;
  let lenisRaf = 0;
  let lenisActive = false;
  let lenisIdleFrames = 0;
  const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

  const stopLenisLoop = () => {
    lenisActive = false;
    lenisIdleFrames = 0;
    if (lenisRaf) {
      window.cancelAnimationFrame(lenisRaf);
      lenisRaf = 0;
    }
  };

  const lenisLoop = (time) => {
    lenisRaf = 0;
    if (!lenis) return;
    lenis.raf(time);
    const vel = Math.abs(lenis.velocity || 0);
    const moving = Boolean(lenis.isScrolling) || vel > 0.01;
    if (moving) {
      lenisIdleFrames = 0;
      lenisRaf = window.requestAnimationFrame(lenisLoop);
    } else if (lenisIdleFrames < 10) {
      lenisIdleFrames += 1;
      lenisRaf = window.requestAnimationFrame(lenisLoop);
    } else {
      lenisActive = false;
      lenisIdleFrames = 0;
    }
  };

  const kickLenis = () => {
    if (!lenis || ambientPaused) return;
    lenisIdleFrames = 0;
    if (!lenisRaf) {
      lenisActive = true;
      lenisRaf = window.requestAnimationFrame(lenisLoop);
    }
  };

  const useDesktopLenis =
    !isReducedMotion() &&
    typeof Lenis === "function" &&
    (window.innerWidth || 0) >= 768 &&
    Boolean(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);

  if (useDesktopLenis) {
    try {
      lenis = new Lenis({
        lerp: 0.08,
        wheelMultiplier: 0.92,
        smoothWheel: true,
        syncTouch: false,
        anchors: false,
      });
      window.addEventListener("wheel", kickLenis, { passive: true });
      window.addEventListener("touchmove", kickLenis, { passive: true });
      window.addEventListener("keydown", kickLenis, { passive: true });
      window.addEventListener("scroll", kickLenis, { passive: true });
    } catch {
      lenis = null;
    }
  }

  // Scrollbar personalizada overlay com auto-hide (aparece ao rolar, some ao parar)
  let sbTrack = document.querySelector(".reb-scrollbar");
  let sbThumb = sbTrack ? sbTrack.querySelector(".reb-scrollbar-thumb") : null;
  let sbHideTimer = 0;
  let sbDragging = false;
  let sbDragStartY = 0;
  let sbDragStartScroll = 0;
  let sbTrackHeight = 1;
  let sbThumbHeight = 40;
  let sbMaxThumbY = 0;
  let sbScrollable = false;

  const showScrollbar = () => {
    if (!sbTrack || !sbScrollable) return;
    sbTrack.classList.add("is-visible");
    if (sbHideTimer) window.clearTimeout(sbHideTimer);
    if (!sbDragging) {
      sbHideTimer = window.setTimeout(() => {
        sbHideTimer = 0;
        if (sbTrack && !sbDragging && !sbTrack.classList.contains("is-hovering")) {
          sbTrack.classList.remove("is-visible");
        }
      }, 900);
    }
  };

  const syncScrollbarMetrics = (vh, docHeight) => {
    if (!sbTrack || !sbThumb) return;
    const maxScroll = Math.max(0, docHeight - vh);
    sbScrollable = maxScroll > 4;
    sbTrack.classList.toggle("is-scrollable", sbScrollable);
    if (!sbScrollable) {
      sbTrack.classList.remove("is-visible");
      return;
    }
    sbTrackHeight = Math.max(1, vh - 16);
    const ratio = Math.min(1, Math.max(0.06, vh / Math.max(1, docHeight)));
    sbThumbHeight = Math.max(36, Math.round(sbTrackHeight * ratio));
    sbMaxThumbY = Math.max(0, sbTrackHeight - sbThumbHeight);
    sbThumb.style.height = `${sbThumbHeight}px`;
  };

  const updateScrollbarPosition = (y, maxScroll) => {
    if (!sbThumb || !sbScrollable) return;
    const pct = Math.min(1, Math.max(0, y / Math.max(1, maxScroll)));
    const thumbY = pct * sbMaxThumbY;
    sbThumb.style.transform = `translate3d(0, ${thumbY.toFixed(1)}px, 0)`;
  };

  if (!sbTrack && document.body) {
    sbTrack = document.createElement("div");
    sbTrack.className = "reb-scrollbar";
    sbTrack.setAttribute("aria-hidden", "true");
    sbThumb = document.createElement("div");
    sbThumb.className = "reb-scrollbar-thumb";
    sbTrack.appendChild(sbThumb);
    document.body.appendChild(sbTrack);

    const hasFinePointer = Boolean(
      window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches
    );
    if (hasFinePointer) {
      sbTrack.addEventListener("pointerenter", () => {
        if (!sbScrollable) return;
        sbTrack.classList.add("is-hovering");
        if (sbHideTimer) {
          window.clearTimeout(sbHideTimer);
          sbHideTimer = 0;
        }
      });
      sbTrack.addEventListener("pointerleave", () => {
        sbTrack.classList.remove("is-hovering");
        if (!sbDragging) showScrollbar();
      });

      sbThumb.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !sbScrollable) return;
        e.preventDefault();
        e.stopPropagation();
        sbDragging = true;
        sbDragStartY = e.clientY;
        sbDragStartScroll = window.scrollY || 0;
        sbTrack.classList.add("is-dragging", "is-visible");
        sbThumb.setPointerCapture?.(e.pointerId);
      });

      sbThumb.addEventListener("pointermove", (e) => {
        if (!sbDragging || sbMaxThumbY <= 0) return;
        const deltaY = e.clientY - sbDragStartY;
        const targetY = Math.max(
          0,
          Math.min(layout.maxScroll, sbDragStartScroll + (deltaY / sbMaxThumbY) * layout.maxScroll)
        );
        if (lenis && !ambientPaused) {
          lenis.scrollTo(targetY, { immediate: true });
          kickLenis();
        } else {
          window.scrollTo({ top: targetY, behavior: "instant" });
        }
      });

      const endDrag = () => {
        if (!sbDragging) return;
        sbDragging = false;
        sbTrack.classList.remove("is-dragging");
        showScrollbar();
      };
      sbThumb.addEventListener("pointerup", endDrag);
      sbThumb.addEventListener("pointercancel", endDrag);

      sbTrack.addEventListener("click", (e) => {
        if (e.target === sbThumb || !sbScrollable) return;
        const rect = sbTrack.getBoundingClientRect();
        const rel = Math.max(0, Math.min(1, (e.clientY - rect.top - sbThumbHeight / 2) / Math.max(1, sbMaxThumbY)));
        smoothScrollToY(rel * layout.maxScroll, 680);
      });
    }
  }

  const revealVisibleOrPassed = () => {
    const vh = window.innerHeight || 800;
    revealItems.forEach((el) => {
      if (el.getBoundingClientRect().top <= vh * 0.96) el.classList.add("is-visible");
    });
    cinemaReveals.forEach((el) => {
      if (el.getBoundingClientRect().top <= vh * 0.92) el.classList.add("is-revealed");
    });
    sectionBridges.forEach((el) => {
      if (el.getBoundingClientRect().top <= vh * 0.94) el.classList.add("is-in");
    });
  };

  if (isReducedMotion() || !("IntersectionObserver" in window)) {
    revealItems.forEach((el) => el.classList.add("is-visible"));
    cinemaReveals.forEach((el) => el.classList.add("is-revealed"));
    sectionBridges.forEach((el) => el.classList.add("is-in"));
  } else {
    // Fallback bidirecional (sem unobserve): mantém animações vivas ao subir e descer
    const observeBidirectional = (nodes, cls, opts) => {
      if (!nodes.length) return;
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => entry.target.classList.toggle(cls, entry.isIntersecting));
      }, opts);
      nodes.forEach((el) => obs.observe(el));
    };

    observeBidirectional(revealItems, "is-visible", { rootMargin: "-4% 0px -4% 0px", threshold: 0.04 });
    observeBidirectional(cinemaReveals, "is-revealed", { rootMargin: "0px 0px -12% 0px", threshold: 0.04 });
    observeBidirectional(sectionBridges, "is-in", { rootMargin: "-6% 0px -6% 0px", threshold: 0 });
    if (projectsSticky) observeBidirectional([projectsSticky], "is-onscreen", { rootMargin: "120px 0px", threshold: 0.01 });

    window.requestAnimationFrame(revealVisibleOrPassed);
  }

  // Pulso discreto ao concluir scroll programático até um capítulo (scroll-completion effect)
  const pulseTargetHeading = (target) => {
    if (isReducedMotion() || !target) return;
    const focusEl = target.querySelector(".section-head, h2, h1") || target;
    focusEl.classList.remove("is-target-pulse");
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        focusEl.classList.add("is-target-pulse");
      });
    });
    window.setTimeout(() => focusEl.classList.remove("is-target-pulse"), 640);
  };

  // Navegação suave com curva easeInOutQuart em links âncora internos
  let smoothScrollRaf = 0;
  const cancelSmoothScroll = () => {
    if (smoothScrollRaf) {
      window.cancelAnimationFrame(smoothScrollRaf);
      smoothScrollRaf = 0;
    }
  };

  const smoothScrollToY = (targetY, duration = 820, onDone = null) => {
    if (isReducedMotion()) {
      window.scrollTo(0, targetY);
      onDone?.();
      return;
    }
    if (lenis && !ambientPaused) {
      lenis.scrollTo(targetY, {
        duration: Math.max(0.85, duration / 1000),
        easing: easeOutExpo,
        onComplete: () => onDone?.(),
      });
      kickLenis();
      return;
    }
    cancelSmoothScroll();
    const startY = window.scrollY;
    const delta = targetY - startY;
    if (Math.abs(delta) < 2) {
      onDone?.();
      return;
    }
    const startTime = performance.now();

    const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      window.scrollTo({ top: Math.round(startY + delta * easeInOutQuart(t)), behavior: "instant" });
      if (t < 1) {
        smoothScrollRaf = window.requestAnimationFrame(step);
      } else {
        smoothScrollRaf = 0;
        onDone?.();
      }
    };
    smoothScrollRaf = window.requestAnimationFrame(step);
  };

  const getDocumentTop = (el) => {
    let y = 0;
    let cur = el;
    while (cur) {
      y += cur.offsetTop || 0;
      cur = cur.offsetParent;
    }
    return y;
  };

  const scrollToTarget = (selector, { project = null, contactTopic = null, duration = 960 } = {}) => {
    const target = typeof selector === "string" ? document.querySelector(selector) : selector;
    if (!target) return;
    if (project) window.dispatchEvent(new CustomEvent("reborn:select-project", { detail: { project } }));
    if (contactTopic) window.dispatchEvent(new CustomEvent("reborn:select-contact-topic", { detail: { topic: contactTopic } }));
    const fullStageDesktop =
      window.innerWidth >= 1024 &&
      ["inicio", "projetos", "equipe", "trajetoria", "patrocinio", "blog", "contato"].includes(target.id);
    const fullStageProjects = target.id === "projetos" && !isReducedMotion();
    const headerOffset = target.id === "inicio" || fullStageDesktop || fullStageProjects ? 0 : 76;
    const top = Math.max(0, getDocumentTop(target) - headerOffset);
    smoothScrollToY(top, duration, () => pulseTargetHeading(target));
  };

  window.addEventListener("wheel", cancelSmoothScroll, { passive: true });
  window.addEventListener("touchstart", cancelSmoothScroll, { passive: true });
  window.addEventListener("reborn:scroll-to", (e) => {
    if (typeof e.detail?.y === "number") {
      smoothScrollToY(e.detail.y, e.detail.duration || 680);
      return;
    }
    if (e.detail?.target) scrollToTarget(e.detail.target, e.detail);
  });
  window.addEventListener("reborn:scroll-lock", (e) => {
    if (!lenis) return;
    if (e.detail?.locked) lenis.stop();
    else if (!ambientPaused) lenis.start();
  });

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      scrollToTarget(target, {
        project: anchor.dataset.jumpProject || null,
        contactTopic: anchor.dataset.contactPreset || null,
      });
      if (history.pushState) history.pushState(null, "", href);
    });
  });

  // Controle discreto para pausar/retomar animações ambientes contínuas (WCAG 2.2.2)
  let ambientPaused = false;

  const syncMotionToggleLabels = () => {
    const en = isEn();
    const label = ambientPaused
      ? en ? "Resume motion" : "Retomar efeitos"
      : en ? "Pause motion" : "Pausar efeitos";
    motionToggleBtns.forEach((btn) => {
      btn.textContent = label;
    });
  };

  if (motionToggleBtns.length) {
    if (isReducedMotion()) {
      motionToggleBtns.forEach((btn) => {
        btn.hidden = true;
      });
    } else {
      syncMotionToggleLabels();
      motionToggleBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          ambientPaused = !ambientPaused;
          root.classList.toggle("ambient-paused", ambientPaused);
          if (lenis) {
            if (ambientPaused) lenis.stop();
            else lenis.start();
          }
          syncMotionToggleLabels();
        });
      });
    }
  }

  // Layout cacheado (zero getBoundingClientRect durante o scroll)
  const layout = {
    vh: 800,
    docHeight: 4000,
    maxScroll: 3200,
    heroTop: 0,
    heroHeight: 800,
    timelineTop: 0,
    timelineHeight: 1,
    footerWordmarkTop: 0,
    footerWordmarkHeight: 120,
    chapters: [],
  };

  const measureLayout = () => {
    const sy = window.scrollY || 0;
    const vh = window.innerHeight || 800;
    const docHeight = document.documentElement.scrollHeight;
    layout.vh = vh;
    layout.docHeight = docHeight;
    layout.maxScroll = Math.max(1, docHeight - vh);

    if (heroSection) {
      const r = heroSection.getBoundingClientRect();
      layout.heroTop = r.top + sy;
      layout.heroHeight = Math.max(1, r.height);
    }
    if (timelineWrap) {
      const r = timelineWrap.getBoundingClientRect();
      layout.timelineTop = r.top + sy;
      layout.timelineHeight = Math.max(1, r.height);
    }
    if (footerWordmark) {
      const r = footerWordmark.getBoundingClientRect();
      layout.footerWordmarkTop = r.top + sy;
      layout.footerWordmarkHeight = Math.max(1, r.height);
    }

    const measuredChapters = [];
    if (atmoEl && (window.innerWidth || 0) >= 768) {
      for (let i = 0; i < CHAPTER_PROFILES.length; i++) {
        const def = CHAPTER_PROFILES[i];
        const el = document.querySelector(def.selector);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        let centerY = r.top + sy + r.height * 0.42;
        if (def.selector === "#inicio") centerY = vh * 0.45;
        else if (def.selector === ".site-footer") centerY = Math.max(centerY, docHeight - vh * 0.35);
        measuredChapters.push({ ...def, centerY });
      }
    }
    layout.chapters = measuredChapters;
    syncScrollbarMetrics(vh, docHeight);
    lenis?.resize?.();
  };

  const atmoOut = { ...CHAPTER_PROFILES[0] };

  const computeAtmosphere = (scrollY) => {
    const list = layout.chapters;
    if (!list.length) return;
    const focusY = scrollY + layout.vh * 0.48;

    if (focusY <= list[0].centerY) {
      for (const k of ATMO_KEYS) atmoOut[k] = list[0][k];
      return;
    }
    const last = list[list.length - 1];
    if (focusY >= last.centerY) {
      for (const k of ATMO_KEYS) atmoOut[k] = last[k];
      return;
    }
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i];
      const b = list[i + 1];
      if (focusY >= a.centerY && focusY <= b.centerY) {
        const span = Math.max(1, b.centerY - a.centerY);
        const t = smoothstep01((focusY - a.centerY) / span);
        for (const k of ATMO_KEYS) {
          atmoOut[k] = a[k] + (b[k] - a[k]) * t;
        }
        return;
      }
    }
  };

  let currentY = window.scrollY || 0;
  let smoothVel = 0;
  let rafId = 0;
  let lastNow = 0;
  let footerIgnited = false;
  let lastPctText = "";
  let lastHeroP = "";
  let lastTimelineRatio = "";
  let lastFooterReveal = "";

  const applyFrame = (y, velNorm = 0) => {
    const { vh, maxScroll, docHeight } = layout;
    const pagePct = Math.min(1, Math.max(0, y / maxScroll));
    updateScrollbarPosition(y, maxScroll);

    if (pageScrollBar && !supportsNativeScrollProgress) {
      pageScrollBar.style.transform = `scaleY(${pagePct.toFixed(4)})`;
    }
    if (pageScrollPct) {
      const pctText = `${String(Math.round(pagePct * 100)).padStart(2, "0")}%`;
      if (pctText !== lastPctText) {
        lastPctText = pctText;
        pageScrollPct.textContent = pctText;
      }
    }

    if (heroSection && !isReducedMotion()) {
      const heroTopInView = layout.heroTop - y;
      const heroP = Math.min(1, Math.max(0, -heroTopInView / Math.max(layout.heroHeight * 0.85, 1)));
      const pStr = heroP.toFixed(3);
      if (pStr !== lastHeroP) {
        lastHeroP = pStr;
        heroSection.style.setProperty("--hero-p", pStr);
        if (numbersSection) numbersSection.style.setProperty("--hero-p", pStr);
      }
    }

    if (timelineWrap && timelineProgress && (window.innerWidth < 1024 || isReducedMotion())) {
      const ratioStr = isReducedMotion()
        ? "1"
        : Math.min(1, Math.max(0, (vh * 0.72 - (layout.timelineTop - y)) / layout.timelineHeight)).toFixed(3);
      if (ratioStr !== lastTimelineRatio) {
        lastTimelineRatio = ratioStr;
        timelineWrap.style.setProperty("--reb-timeline", ratioStr);
      }
    }

    if (footerWordmark) {
      if (isReducedMotion()) {
        if (lastFooterReveal !== "1") {
          lastFooterReveal = "1";
          footerWordmark.style.setProperty("--footer-reveal", "1");
        }
        footerWordmark.classList.remove("is-ignited");
      } else {
        const viewBottom = y + vh;
        const startAt = layout.footerWordmarkTop - 24;
        const endAt = Math.min(docHeight - 8, layout.footerWordmarkTop + layout.footerWordmarkHeight + 16);
        const span = Math.max(80, endAt - startAt);
        const reveal = Math.min(1, Math.max(0, (viewBottom - startAt) / span));
        const revStr = reveal.toFixed(3);
        if (revStr !== lastFooterReveal) {
          lastFooterReveal = revStr;
          footerWordmark.style.setProperty("--footer-reveal", revStr);
        }
        footerWordmark.classList.toggle("is-char-entered", reveal >= 0.14);
        if (!footerIgnited && reveal >= 0.96) {
          footerIgnited = true;
          footerWordmark.classList.add("is-ignited");
        } else if (footerIgnited && reveal < 0.88) {
          footerIgnited = false;
          footerWordmark.classList.remove("is-ignited");
        }
      }
    }

    // Escreve exclusivamente em .cinema-atmosphere (GPU transform+opacity, ZERO Recalculate Style global)
    if (!isReducedMotion()) {
      computeAtmosphere(y);
      if (atmoEl) {
        const tx = ((atmoOut.glowX - 50) * 0.36).toFixed(1);
        const ty = ((atmoOut.glowY - 40) * 0.34).toFixed(1);
        atmoEl.style.setProperty("--atmo-ember", atmoOut.emberGlow.toFixed(3));
        atmoEl.style.setProperty("--atmo-amber", atmoOut.amberGlow.toFixed(3));
        atmoEl.style.setProperty("--atmo-cool", atmoOut.coolGlow.toFixed(3));
        atmoEl.style.setProperty("--atmo-tx", `${tx}vw`);
        atmoEl.style.setProperty("--atmo-ty", `${ty}vh`);
        atmoEl.style.setProperty("--scroll-vel", velNorm.toFixed(3));
      }
      if (footerWordmark) {
        footerWordmark.style.setProperty("--scroll-vel", velNorm.toFixed(3));
      }
    }
  };

  const step = (now) => {
    rafId = 0;
    const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0.016;
    lastNow = now;

    const targetY = window.scrollY || 0;
    const diff = targetY - currentY;
    const targetVel = Math.max(-1, Math.min(1, diff / 380));
    smoothVel += (targetVel - smoothVel) * Math.min(1, dt * 16);

    if (Math.abs(diff) < 0.35 && Math.abs(smoothVel) < 0.004) {
      currentY = targetY;
      smoothVel = 0;
      applyFrame(currentY, 0);
      lastNow = 0;
      return;
    }

    const alpha = 1 - Math.exp(-16 * dt);
    currentY += diff * alpha;
    applyFrame(currentY, smoothVel);

    rafId = window.requestAnimationFrame(step);
  };

  const requestTick = () => {
    if (!rafId) rafId = window.requestAnimationFrame(step);
  };

  if (lenis && !isReducedMotion()) {
    lenis.on("scroll", ({ scroll, velocity }) => {
      currentY = scroll;
      const vNorm = Math.max(-1, Math.min(1, (velocity || 0) / 38));
      applyFrame(scroll, vNorm);
      showScrollbar();
    });
  }
  window.addEventListener("scroll", showScrollbar, { passive: true });

  const updateScrollMetrics = () => {
    if (isReducedMotion() && lenis) {
      stopLenisLoop();
      lenis.destroy();
      lenis = null;
    }
    measureLayout();
    currentY = window.scrollY || 0;
    applyFrame(currentY);
  };

  let layoutChangeTimer = 0;
  let layoutChangeRaf = 0;
  const onLayoutChange = () => {
    if (layoutChangeTimer) window.clearTimeout(layoutChangeTimer);
    layoutChangeTimer = window.setTimeout(() => {
      layoutChangeTimer = 0;
      if (layoutChangeRaf) return;
      layoutChangeRaf = window.requestAnimationFrame(() => {
        layoutChangeRaf = 0;
        measureLayout();
        applyFrame(currentY);
      });
    }, 120);
  };

  const scheduleMeasure = typeof window.requestIdleCallback === "function"
    ? (cb) => window.requestIdleCallback(cb, { timeout: 1200 })
    : (cb) => window.setTimeout(cb, 200);

  if ((window.scrollY || 0) > 0 || (window.innerWidth || 0) >= 768) {
    window.requestAnimationFrame(() => {
      measureLayout();
      applyFrame(currentY);
    });
  } else {
    scheduleMeasure(() => {
      measureLayout();
      applyFrame(currentY);
    });
  }

  if (!isReducedMotion()) {
    if (!lenis) window.addEventListener("scroll", requestTick, { passive: true });
    window.addEventListener("resize", onLayoutChange, { passive: true });
    window.addEventListener("reborn:layout-change", onLayoutChange);
    window.addEventListener("load", onLayoutChange, { once: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(onLayoutChange);
    }
    const mainEl = document.getElementById("conteudo");
    if (mainEl && "ResizeObserver" in window) {
      const ro = new ResizeObserver(onLayoutChange);
      ro.observe(mainEl);
    }
  }

  return {
    updateScrollMetrics,
  };
}
