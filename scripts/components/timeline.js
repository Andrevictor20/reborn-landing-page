// Trajetória — galeria sincronizada com a linha do tempo em fluxo normal + Accordion mobile
import { finePointerQuery, isEn, isReducedMotion } from "../core/env.js";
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

  let activeTrajIdx = 0;
  let focusPulseTimer = 0;
  let lastScrollAt = 0;
  window.addEventListener("scroll", () => { lastScrollAt = performance.now(); }, { passive: true });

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
  let viewportH = 800;

  const measureTimeline = () => {
    viewportH = window.innerHeight || 800;
    cachedItems = timelineEventItems.map((el) => ({
      idx: Number(el.dataset.event),
      top: getDocumentTop(el),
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

  // Item ativo pela linha de foco (45% da viewport) no scroll em fluxo normal
  const syncTrajOnScroll = () => {
    if (!cachedItems.length) return;
    const focusY = (window.scrollY || 0) + viewportH * 0.45;
    let closestIdx = activeTrajIdx;
    let closestDist = Infinity;

    for (let i = 0; i < cachedItems.length; i++) {
      const item = cachedItems[i];
      const dist = Math.abs(item.top - focusY);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = item.idx;
      }
    }

    if (closestIdx !== activeTrajIdx) {
      setActiveTrajEvent(closestIdx);
    }
  };

  measureTimeline();
  window.addEventListener("resize", measureTimeline, { passive: true });
  window.addEventListener("load", measureTimeline, { once: true });
  document.fonts?.ready?.then(measureTimeline);
  window.addEventListener("reborn:layout-change", measureTimeline);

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
