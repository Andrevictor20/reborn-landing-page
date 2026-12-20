// Trajetória — Galeria cinematográfica sincronizada (layout cacheado, zero reflow) + Accordion mobile
import { finePointerQuery, isEn, isReducedMotion } from "../core/env.js";
import { TRAJ_META, TRAJ_META_EN } from "../data/timeline-meta.js";

export function initTimeline() {
  const trajSection = document.getElementById("trajetoria");
  const timelineWrap = trajSection?.querySelector(".timeline-wrap");
  const timelineList = trajSection?.querySelector(".timeline");
  const timelineEventItems = [...document.querySelectorAll(".timeline-item[data-event]")];
  const photoStack = document.getElementById("traj-photo-stack");
  const trajSlides = [...document.querySelectorAll(".traj-slide[data-slide]")];
  const trajDots = [...document.querySelectorAll(".traj-dot[data-slide-target]")];
  const trajStageCode = document.getElementById("traj-stage-code");
  const trajFootMeta = document.getElementById("traj-foot-meta");

  if (!timelineEventItems.length || !trajSlides.length) return;

  let activeTrajIdx = 0;
  let focusPulseTimer = 0;
  let lastScrollAt = 0;
  window.addEventListener("scroll", () => { lastScrollAt = performance.now(); }, { passive: true });

  const isPinnedMode = () =>
    window.innerWidth >= 1024 && !isReducedMotion() && Boolean(trajSection && timelineWrap && timelineList);

  const setActiveTrajEvent = (idx) => {
    const n = Number(idx);
    if (!Number.isFinite(n) || n < 0 || n >= trajSlides.length) return;
    const prevIdx = activeTrajIdx;
    if (photoStack && prevIdx !== n) {
      photoStack.dataset.dir = n > prevIdx ? "next" : "prev";
      if (!isReducedMotion()) {
        photoStack.classList.remove("is-focusing");
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            photoStack.classList.add("is-focusing");
          });
        });
        if (focusPulseTimer) window.clearTimeout(focusPulseTimer);
        focusPulseTimer = window.setTimeout(() => photoStack.classList.remove("is-focusing"), 460);
      }
    }
    activeTrajIdx = n;

    timelineEventItems.forEach((item) => {
      item.classList.toggle("is-active", Number(item.dataset.event) === n);
    });
    trajSlides.forEach((slide) => {
      slide.classList.toggle("is-active", Number(slide.dataset.slide) === n);
    });
    trajDots.forEach((dot) => {
      dot.classList.toggle("is-active", Number(dot.dataset.slideTarget) === n);
    });
    const meta = (isEn() ? TRAJ_META_EN : TRAJ_META)[n];
    if (meta) {
      if (trajStageCode) trajStageCode.textContent = meta.code;
      if (trajFootMeta) trajFootMeta.textContent = meta.foot;
    }
  };

  const syncExpandedAttrs = () => {
    timelineEventItems.forEach((el) => {
      const expanded = el.classList.contains("is-expanded");
      const trigger = el.querySelector(".timeline-trigger");
      if (trigger) trigger.setAttribute("aria-expanded", String(expanded));
    });
  };

  // Layout cacheado (zero getBoundingClientRect durante o scroll)
  let cachedItems = [];
  let sectionTop = 0;
  let viewportH = 1;
  let maxTranslate = 0;
  let lastRunwayH = 0;

  const measureTimeline = () => {
    if (!isPinnedMode()) {
      if (lastRunwayH !== 0) {
        lastRunwayH = 0;
        trajSection?.style.removeProperty("--stage-runway");
        if (timelineList) timelineList.style.transform = "";
        window.dispatchEvent(new CustomEvent("reborn:layout-change"));
      }
      cachedItems = [];
      return;
    }

    const vh = window.innerHeight || 800;
    viewportH = Math.max(1, timelineWrap.clientHeight);
    const trackH = timelineList.scrollHeight;
    maxTranslate = Math.max(0, trackH - viewportH);
    const runwayH = Math.round(vh + maxTranslate);

    if (runwayH !== lastRunwayH) {
      lastRunwayH = runwayH;
      trajSection.style.setProperty("--stage-runway", `${runwayH}px`);
      window.dispatchEvent(new CustomEvent("reborn:layout-change"));
    }

    sectionTop = Math.round(trajSection.getBoundingClientRect().top + (window.scrollY || 0));
    cachedItems = timelineEventItems.map((el) => ({
      idx: Number(el.dataset.event),
      top: el.offsetTop,
      height: Math.max(1, el.offsetHeight),
    }));
  };

  const scrollToEvent = (idx) => {
    if (!isPinnedMode() || !cachedItems.length) return;
    const item = cachedItems.find((entry) => entry.idx === Number(idx));
    if (!item) return;
    const idealOffset = Math.min(maxTranslate, Math.max(0, item.top - viewportH * 0.25));
    window.dispatchEvent(new CustomEvent("reborn:scroll-to", { detail: { y: sectionTop + idealOffset, duration: 640 } }));
  };

  timelineEventItems.forEach((item) => {
    const idx = Number(item.dataset.event);
    item.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      if (window.innerWidth < 1024) {
        const wasOpen = item.classList.contains("is-expanded");
        timelineEventItems.forEach((el) => el.classList.remove("is-expanded"));
        if (!wasOpen) item.classList.add("is-expanded");
        syncExpandedAttrs();
        window.dispatchEvent(new CustomEvent("reborn:layout-change"));
        window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent("reborn:layout-change"));
        }, 340);
      } else {
        scrollToEvent(idx);
      }
      setActiveTrajEvent(idx);
    });
    item.addEventListener("pointermove", (e) => {
      if (!finePointerQuery.matches || activeTrajIdx === idx) return;
      if (Math.abs(e.movementX) + Math.abs(e.movementY) < 2) return;
      if (performance.now() - lastScrollAt < 350) return;
      setActiveTrajEvent(idx);
    });
  });

  syncExpandedAttrs();

  trajDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const idx = Number(dot.dataset.slideTarget);
      setActiveTrajEvent(idx);
      scrollToEvent(idx);
    });
  });

  // Palco fixo 100svh no desktop: título + foto imóveis, só a linha do tempo desliza (zero reflow)
  const syncTrajOnScroll = () => {
    if (!isPinnedMode() || !cachedItems.length) return;
    const raw = (window.scrollY || 0) - sectionTop;
    const clampedY = Math.min(maxTranslate, Math.max(0, raw));
    const progress = maxTranslate > 0 ? clampedY / maxTranslate : 0;

    timelineList.style.transform = `translate3d(0, ${-clampedY.toFixed(1)}px, 0)`;
    timelineWrap.style.setProperty("--reb-timeline", progress.toFixed(4));
    if (photoStack) {
      const photoPy = (progress - 0.5) * -18;
      photoStack.style.setProperty("--traj-photo-py", `${photoPy.toFixed(1)}px`);
    }

    const focusLine = viewportH * (0.18 + progress * 0.64);
    let closestIdx = activeTrajIdx;
    let closestDist = Infinity;

    for (let i = 0; i < cachedItems.length; i++) {
      const item = cachedItems[i];
      const centerInView = item.top + item.height * 0.45 - clampedY;
      const dist = Math.abs(centerInView - focusLine);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = item.idx;
      }
    }

    if (raw >= -120 && raw <= maxTranslate + 120 && closestIdx !== activeTrajIdx) {
      setActiveTrajEvent(closestIdx);
    }
  };

  measureTimeline();
  syncTrajOnScroll();
  window.addEventListener("resize", () => {
    measureTimeline();
    syncTrajOnScroll();
  }, { passive: true });
  window.addEventListener("load", () => {
    measureTimeline();
    syncTrajOnScroll();
  }, { once: true });
  document.fonts?.ready?.then(() => {
    measureTimeline();
    syncTrajOnScroll();
  });
  window.addEventListener("reborn:layout-change", () => {
    measureTimeline();
    syncTrajOnScroll();
  });

  let trajScrollRaf = 0;
  window.addEventListener(
    "scroll",
    () => {
      if (!trajScrollRaf) {
        trajScrollRaf = window.requestAnimationFrame(() => {
          trajScrollRaf = 0;
          syncTrajOnScroll();
        });
      }
    },
    { passive: true }
  );

  setActiveTrajEvent(0);
}
