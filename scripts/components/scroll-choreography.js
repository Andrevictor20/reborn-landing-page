// Coreografia de transições entre seções: Lenis inercial + atmosfera contínua + reveals
import { isReducedMotion, isEn, root } from "../core/env.js";
import Lenis from "../vendor/lenis.mjs";
import { CHAPTER_PROFILES } from "../data/atmosphere-profiles.js";
import { sampleAtmosphere } from "../core/atmosphere.js";
import { scheduleHeadlineSplit, initMaskedHeadlines } from "../core/headline-split.js";
import { createOverlayScrollbar } from "../core/scrollbar.js";
import { createAnchorScroller } from "../core/anchor-scroll.js";
import { initTeamEditorial } from "./team-grid.js";
import { initScrollMotion, wireLangRevealRefresh } from "./scroll-motion.js";

export function initScrollChoreography() {
  const cinemaReveals = [...document.querySelectorAll("[data-reveal]:not([data-contact-reveal]):not(.project-inline-stage)")];
  const sectionBridges = [...document.querySelectorAll(".section-bridge")];
  const heroSection = document.getElementById("inicio");
  const numbersSection = document.getElementById("numeros");
  const atmoEl = document.querySelector(".cinema-atmosphere");
  const timelineWrap = document.querySelector(".timeline-wrap");
  const timelineProgress = document.querySelector(".timeline-progress");
  const footerWordmark = document.getElementById("footer-wordmark");
  const motionToggleBtns = [...document.querySelectorAll("[data-toggle-ambient-motion]")];
  initTeamEditorial();

  initMaskedHeadlines();
  const scrollMotion = initScrollMotion();
  scheduleHeadlineSplit({ footerWordmark });

  const pageScrollBar = document.getElementById("page-scroll-bar");
  const topScrollProgress = document.getElementById("top-scroll-progress");
  const pageScrollPct = document.getElementById("page-scroll-pct");
  const supportsNativeScrollProgress = Boolean(
    typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("(animation-timeline: scroll()) and (animation-range: 0% 100%)")
  );

  // Lenis: inércia suave apenas em desktop/wheel, preservando touch nativo e reduced-motion
  let lenis = null;
  let lenisRaf = 0;
  let lenisIdleFrames = 0;
  let ambientPaused = false;

  const stopLenisLoop = () => {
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
      lenisIdleFrames = 0;
    }
  };

  const kickLenis = () => {
    if (!lenis || ambientPaused) return;
    lenisIdleFrames = 0;
    if (!lenisRaf) lenisRaf = window.requestAnimationFrame(lenisLoop);
  };

  const useDesktopLenis =
    !isReducedMotion() &&
    typeof Lenis === "function" &&
    (window.innerWidth || 0) >= 768 &&
    Boolean(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);

  if (useDesktopLenis) {
    try {
      lenis = new Lenis({
        lerp: 0.068,
        wheelMultiplier: 0.88,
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

  const anchorScroller = createAnchorScroller({
    getLenis: () => lenis,
    isPaused: () => ambientPaused,
    kickLenis,
  });

  const scrollbar = createOverlayScrollbar({
    onDragTo: (y) => {
      if (lenis && !ambientPaused) {
        lenis.scrollTo(y, { immediate: true });
        kickLenis();
      } else {
        window.scrollTo({ top: y, behavior: "instant" });
      }
    },
    onTrackClick: (y) => anchorScroller.scrollToY(y, 680),
  });

  // Reveals bidirecionais (sem unobserve): mantêm animações vivas ao subir e descer
  const revealObs = { reveals: null, bridges: null };
  const observeBidirectional = (nodes, cls, opts) => {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle(cls, entry.isIntersecting));
    }, opts);
    nodes.forEach((el) => obs.observe(el));
    return obs;
  };
  if (isReducedMotion() || !("IntersectionObserver" in window)) {
    cinemaReveals.forEach((el) => el.classList.add("is-revealed"));
    sectionBridges.forEach((el) => el.classList.add("is-in"));
  } else {
    revealObs.reveals = observeBidirectional(cinemaReveals, "is-revealed", { rootMargin: "0px 0px -12% 0px", threshold: 0.04 });
    revealObs.bridges = observeBidirectional(sectionBridges, "is-in", { rootMargin: "-6% 0px -6% 0px", threshold: 0 });
  }
  wireLangRevealRefresh(revealObs);

  // Pulso discreto ao concluir scroll programático até um capítulo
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
    anchorScroller.scrollToY(top, duration, () => pulseTargetHeading(target));
  };

  window.addEventListener("reborn:scroll-to", (e) => {
    if (typeof e.detail?.y === "number") {
      anchorScroller.scrollToY(e.detail.y, e.detail.duration || 680);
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
    scrollMotion.measure(sy);
    scrollbar.syncMetrics(vh, docHeight);
    lenis?.resize?.();
  };

  const atmoOut = { ...CHAPTER_PROFILES[0] };

  let lastScrollY = window.scrollY || 0;
  let smoothVel = 0;
  let rafId = 0;
  let lastNow = 0;
  let footerIgnited = false;
  let lastPctText = "";
  let lastHeroP = "";
  let lastTimelineRatio = "";
  let lastFooterReveal = "";
  const atmoCache = { ember: "", amber: "", cool: "", tx: "", ty: "", vel: "", footVel: "" };

  const writeAtmo = (key, value, prop) => {
    if (atmoCache[key] === value) return;
    atmoCache[key] = value;
    atmoEl.style.setProperty(prop, value);
  };

  const applyFrame = (y, velNorm = 0) => {
    const { vh, maxScroll, docHeight } = layout;
    const pagePct = Math.min(1, Math.max(0, y / maxScroll));
    scrollbar.updatePosition(y, maxScroll);

    if (pageScrollBar && !supportsNativeScrollProgress) {
      pageScrollBar.style.transform = `scaleY(${pagePct.toFixed(4)})`;
    }
    if (topScrollProgress) topScrollProgress.style.transform = `scaleX(${pagePct.toFixed(4)})`;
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

    if (timelineWrap && timelineProgress) {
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

    // Escreve exclusivamente em .cinema-atmosphere (GPU transform+opacity, zero Recalculate Style global)
    if (!isReducedMotion() && atmoEl) {
      sampleAtmosphere(atmoOut, layout.chapters, y + layout.vh * 0.48);
      const tx = ((atmoOut.glowX - 50) * 0.36).toFixed(1);
      const ty = ((atmoOut.glowY - 40) * 0.34).toFixed(1);
      writeAtmo("ember", atmoOut.emberGlow.toFixed(3), "--atmo-ember");
      writeAtmo("amber", atmoOut.amberGlow.toFixed(3), "--atmo-amber");
      writeAtmo("cool", atmoOut.coolGlow.toFixed(3), "--atmo-cool");
      if (atmoCache.tx !== tx) {
        atmoCache.tx = tx;
        atmoEl.style.setProperty("--atmo-tx", `${tx}vw`);
      }
      if (atmoCache.ty !== ty) {
        atmoCache.ty = ty;
        atmoEl.style.setProperty("--atmo-ty", `${ty}vh`);
      }
      writeAtmo("vel", velNorm.toFixed(3), "--scroll-vel");
      if (footerWordmark) {
        const footVel = velNorm.toFixed(3);
        if (atmoCache.footVel !== footVel) {
          atmoCache.footVel = footVel;
          footerWordmark.style.setProperty("--scroll-vel", footVel);
        }
      }
    }
    scrollMotion.update(y, layout.vh);
  };

  const step = (now) => {
    rafId = 0;
    const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0.016;
    lastNow = now;
    const targetY = window.scrollY || 0;
    const diff = targetY - lastScrollY;
    lastScrollY = targetY;
    const targetVel = Math.max(-1, Math.min(1, diff / 380));
    smoothVel += (targetVel - smoothVel) * Math.min(1, dt * 16);

    if (Math.abs(smoothVel) < 0.004) {
      smoothVel = 0;
      lastNow = 0;
      applyFrame(targetY, 0);
      return;
    }
    applyFrame(targetY, smoothVel);
    rafId = window.requestAnimationFrame(step);
  };

  const requestTick = () => {
    if (!rafId) rafId = window.requestAnimationFrame(step);
  };

  if (lenis && !isReducedMotion()) {
    lenis.on("scroll", ({ scroll, velocity }) => {
      lastScrollY = scroll;
      const vNorm = Math.max(-1, Math.min(1, (velocity || 0) / 38));
      applyFrame(scroll, vNorm);
      scrollbar.show();
    });
  }
  window.addEventListener("scroll", () => scrollbar.show(), { passive: true });

  const updateScrollMetrics = () => {
    if (isReducedMotion() && lenis) {
      stopLenisLoop();
      lenis.destroy();
      lenis = null;
    }
    measureLayout();
    lastScrollY = window.scrollY || 0;
    applyFrame(lastScrollY);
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
        lastScrollY = window.scrollY || 0;
        applyFrame(lastScrollY);
      });
    }, 120);
  };

  const scheduleMeasure = typeof window.requestIdleCallback === "function"
    ? (cb) => window.requestIdleCallback(cb, { timeout: 1200 })
    : (cb) => window.setTimeout(cb, 200);

  if ((window.scrollY || 0) > 0 || (window.innerWidth || 0) >= 768) {
    window.requestAnimationFrame(() => {
      measureLayout();
      applyFrame(lastScrollY);
    });
  } else {
    scheduleMeasure(() => {
      measureLayout();
      applyFrame(lastScrollY);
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
