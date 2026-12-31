// Trajetória — galeria sincronizada com a linha do tempo em fluxo normal + Accordion mobile
import { isEn, isReducedMotion } from "../core/env.js";
import { TRAJ_META, TRAJ_META_EN } from "../data/timeline-meta.js";

function getDocumentTop(el) {
  let y = 0;
  let cur = el;
  while (cur) {
    y += cur.offsetTop || 0;
    cur = cur.offsetParent;
  }
  return y;
}

export function initTimeline() {
  const timelineEventItems = [...document.querySelectorAll(".timeline-item[data-event]")];
  const photoStack = document.getElementById("traj-photo-stack");
  const trajSlides = [...document.querySelectorAll(".traj-slide[data-slide]")];
  const trajDots = [...document.querySelectorAll(".traj-dot[data-slide-target]")];
  const trajStageCode = document.getElementById("traj-stage-code");
  const trajFootMeta = document.getElementById("traj-foot-meta");

  if (!timelineEventItems.length || !trajSlides.length) return;

  let activeTrajIdx = -1;
  let focusPulseTimer = 0;
  let swapTimer = 0;

  const setActiveTrajEvent = (idx) => {
    const n = Number(idx);
    if (!Number.isFinite(n) || n < 0 || n >= trajSlides.length) return;
    const prevIdx = activeTrajIdx;
    if (photoStack && prevIdx >= 0 && prevIdx !== n) {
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
      const codeChanged = Boolean(trajStageCode && trajStageCode.textContent !== meta.code);
      if (trajStageCode) trajStageCode.textContent = meta.code;
      if (trajFootMeta) trajFootMeta.textContent = meta.foot;
      if (codeChanged && trajStageCode && !isReducedMotion()) {
        if (swapTimer) window.clearTimeout(swapTimer);
        trajStageCode.classList.remove("is-swapping");
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => trajStageCode.classList.add("is-swapping"));
        });
        swapTimer = window.setTimeout(() => trajStageCode.classList.remove("is-swapping"), 520);
      }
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
  const timelineSection = document.getElementById("trajetoria");
  const sectionHead = timelineSection ? timelineSection.querySelector(".section-head") : null;
  const timelineTrack = timelineSection ? timelineSection.querySelector(".timeline-track") : null;
  const stickyTopRaw = sectionHead ? parseFloat(getComputedStyle(sectionHead).top || "") : NaN;
  const stickyTop = Number.isFinite(stickyTopRaw) ? stickyTopRaw : 88;
  let sectionHeadTop = 0;
  let sectionHeadHeight = 0;
  let timelineTrackTop = 0;
  let timelineTrackHeight = 1;
  let lastTrackScale = "";
  let sectionHeadPinned = false;
  let cachedItems = [];
  let viewportH = 800;
  let sectionTop = 0;
  let sectionHeight = 1;
  let lastPhotoPy = "";

  const measureTimeline = () => {
    viewportH = window.innerHeight || 800;
    if (timelineSection) {
      sectionTop = getDocumentTop(timelineSection);
      sectionHeight = Math.max(1, timelineSection.offsetHeight);
    }
    sectionHeadTop = sectionHead ? getDocumentTop(sectionHead) : 0;
    sectionHeadHeight = sectionHead ? sectionHead.offsetHeight : 0;
    timelineTrackTop = timelineTrack ? getDocumentTop(timelineTrack) : 0;
    timelineTrackHeight = timelineTrack ? Math.max(1, timelineTrack.offsetHeight) : 1;
    cachedItems = timelineEventItems.map((el) => ({
      idx: Number(el.dataset.event),
      el,
      top: getDocumentTop(el),
      height: Math.max(1, el.offsetHeight),
    }));
    syncTrajOnScroll();
  };

  const scrollToEvent = (idx) => {
    const item = cachedItems.find((entry) => entry.idx === Number(idx));
    if (!item) return;
    window.dispatchEvent(new CustomEvent("reborn:scroll-to", { detail: { y: Math.max(0, item.top - 96), duration: 640 } }));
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
          measureTimeline();
          window.dispatchEvent(new CustomEvent("reborn:layout-change"));
        }, 340);
      } else {
        scrollToEvent(idx);
      }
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

  // Item ativo pela linha de foco (45% da viewport) no scroll em fluxo normal.
  // Cada item recebe foco contínuo (--traj-focus) para destaque progressivo e a mídia do marco
  // ganha parallax vertical pelo centro da seção (--traj-photo-py).
  const syncTrajOnScroll = () => {
    if (!cachedItems.length) return;
    if (timelineSection) {
      const liveSectionTop = getDocumentTop(timelineSection);
      const liveSectionH = Math.max(1, timelineSection.offsetHeight);
      if (liveSectionTop !== sectionTop || liveSectionH !== sectionHeight) {
        sectionTop = liveSectionTop;
        sectionHeight = liveSectionH;
        timelineTrackTop = timelineTrack ? getDocumentTop(timelineTrack) : timelineTrackTop;
        timelineTrackHeight = timelineTrack ? Math.max(1, timelineTrack.offsetHeight) : timelineTrackHeight;
        cachedItems = timelineEventItems.map((el) => ({
          idx: Number(el.dataset.event),
          el,
          top: getDocumentTop(el),
          height: Math.max(1, el.offsetHeight),
        }));
      }
    }
    const sy = window.scrollY || 0;
    if (sectionHead) {
      const pinned = sy + stickyTop >= sectionHeadTop;
      if (pinned !== sectionHeadPinned) {
        sectionHeadPinned = pinned;
        sectionHead.classList.toggle("is-head-pinned", pinned);
      }
    }
    if (timelineTrack) {
      const lineTopInView = timelineTrackTop - sy;
      const clearBoundary = stickyTop + sectionHeadHeight + 24;
      const hiddenTop = Math.max(0, clearBoundary - lineTopInView);
      const visibleScale = Math.min(1, Math.max(0, (timelineTrackHeight - hiddenTop) / timelineTrackHeight));
      const scaleStr = visibleScale.toFixed(4);
      if (scaleStr !== lastTrackScale) {
        lastTrackScale = scaleStr;
        timelineTrack.style.setProperty("--traj-track-scale", scaleStr);
      }
    }
    const focusY = sy + viewportH * 0.45;
    let closestIdx = activeTrajIdx;
    let closestDist = Infinity;

    for (let i = 0; i < cachedItems.length; i++) {
      const item = cachedItems[i];
      const center = item.top + item.height * 0.5;
      const dist = Math.abs(center - focusY);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = item.idx;
      }
      if (item.el) {
        const reach = item.height * 0.9 + viewportH * 0.08;
        const focus = Math.min(1, Math.max(0, 1 - Math.abs(center - focusY) / reach));
        const focusStr = focus.toFixed(3);
        if (item.focusStr !== focusStr) {
          item.focusStr = focusStr;
          item.el.style.setProperty("--traj-focus", focusStr);
        }
        const itemTopInView = item.top - sy;
        const headBottom = stickyTop + sectionHeadHeight;
        const fadeStart = headBottom + 144;
        const fadeEnd = headBottom + 12;
        const clearance = Math.min(1, Math.max(0, (itemTopInView - fadeEnd) / (fadeStart - fadeEnd)));
        const clearanceStr = clearance.toFixed(3);
        if (item.clearanceStr !== clearanceStr) {
          item.clearanceStr = clearanceStr;
          item.el.style.setProperty("--traj-head-clearance", clearanceStr);
        }
        const itemBottomInView = itemTopInView + item.height;
        const exitClearance = Math.min(1, Math.max(0, (itemBottomInView - fadeEnd) / (fadeStart - fadeEnd)));
        const exitClearanceStr = exitClearance.toFixed(3);
        if (item.exitClearanceStr !== exitClearanceStr) {
          item.exitClearanceStr = exitClearanceStr;
          item.el.style.setProperty("--traj-exit-clearance", exitClearanceStr);
        }
      }
    }

    if (closestIdx !== activeTrajIdx) {
      setActiveTrajEvent(closestIdx);
    }

    if (photoStack && sectionHeight > 1) {
      const sectionCenter = sectionTop + sectionHeight * 0.5;
      const viewCenter = sy + viewportH * 0.52;
      const raw = ((sectionCenter - viewCenter) / (viewportH * 0.75)) * 12;
      const py = Math.max(-12, Math.min(12, raw));
      const pyStr = `${py.toFixed(1)}px`;
      if (pyStr !== lastPhotoPy) {
        lastPhotoPy = pyStr;
        photoStack.style.setProperty("--traj-photo-py", pyStr);
      }
    }
  };

  measureTimeline();
  window.requestAnimationFrame(measureTimeline);
  window.addEventListener("resize", measureTimeline, { passive: true });
  window.addEventListener("load", measureTimeline, { once: true });
  document.fonts?.ready?.then(measureTimeline);
  window.addEventListener("reborn:layout-change", measureTimeline);

  if (typeof window.ResizeObserver === "function") {
    const ro = new window.ResizeObserver(measureTimeline);
    const projectsSection = document.getElementById("projetos");
    const teamSection = document.getElementById("equipe");
    const mainEl = document.querySelector("main");
    if (projectsSection) ro.observe(projectsSection);
    if (teamSection) ro.observe(teamSection);
    if (timelineSection) ro.observe(timelineSection);
    if (mainEl) ro.observe(mainEl);
  }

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
}
