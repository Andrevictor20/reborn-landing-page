// Trajetória — Galeria sincronizada ao scroll (desktop) + Accordion vertical compacto (mobile)
import { finePointerQuery, isEn } from "../core/env.js";
import { TRAJ_META, TRAJ_META_EN } from "../data/timeline-meta.js";

export function initTimeline() {
  const timelineEventItems = [...document.querySelectorAll(".timeline-item[data-event]")];
  const trajSlides = [...document.querySelectorAll(".traj-slide[data-slide]")];
  const trajDots = [...document.querySelectorAll(".traj-dot[data-slide-target]")];
  const trajStageCode = document.getElementById("traj-stage-code");
  const trajFootMeta = document.getElementById("traj-foot-meta");

  if (!timelineEventItems.length || !trajSlides.length) return;

  let activeTrajIdx = 0;

  const setActiveTrajEvent = (idx) => {
    const n = Number(idx);
    if (!Number.isFinite(n) || n < 0 || n >= trajSlides.length) return;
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

  timelineEventItems.forEach((item) => {
    const idx = Number(item.dataset.event);
    item.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      if (window.innerWidth < 1024) {
        const wasOpen = item.classList.contains("is-expanded");
        timelineEventItems.forEach((el) => el.classList.remove("is-expanded"));
        if (!wasOpen) item.classList.add("is-expanded");
        syncExpandedAttrs();
      }
      setActiveTrajEvent(idx);
    });
    item.addEventListener("pointerenter", () => {
      if (finePointerQuery.matches) setActiveTrajEvent(idx);
    });
  });

  syncExpandedAttrs();

  trajDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      setActiveTrajEvent(Number(dot.dataset.slideTarget));
    });
  });

  // Transição automática conforme a página desce pela linha do tempo (desktop >=1024px)
  const syncTrajOnScroll = () => {
    if (window.innerWidth < 1024) return;
    const focusY = (window.innerHeight || 800) * 0.42;
    let closestIdx = activeTrajIdx;
    let closestDist = Infinity;

    for (let i = 0; i < timelineEventItems.length; i++) {
      const rect = timelineEventItems[i].getBoundingClientRect();
      const center = rect.top + rect.height * 0.4;
      const dist = Math.abs(center - focusY);
      if (rect.bottom > 80 && rect.top < (window.innerHeight || 800) - 80 && dist < closestDist) {
        closestDist = dist;
        closestIdx = Number(timelineEventItems[i].dataset.event);
      }
    }
    if (closestIdx !== activeTrajIdx) {
      setActiveTrajEvent(closestIdx);
    }
  };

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
