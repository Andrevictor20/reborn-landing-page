// Projetos — Trilho Horizontal Integrado (Desktop pinned com inércia suave + Mobile scroll-snap nativo)
import { isEn, isReducedMotion } from "../core/env.js";

const PROJECT_ORDER = ["auto", "rescue", "drone"];

function hydrateVideo(video) {
  if (!video || video.dataset.hydrated === "true") return;
  const src = video.dataset.src;
  if (!src) return;
  video.src = src;
  video.dataset.hydrated = "true";
}

function playVideo(video) {
  if (!video || isReducedMotion()) return;
  hydrateVideo(video);
  const p = video.play();
  if (p && typeof p.catch === "function") p.catch(() => {});
}

function pauseVideo(video) {
  if (!video || video.paused) return;
  video.pause();
}

export function initProjects() {
  const projectsSection = document.getElementById("projetos");
  const projectsLayout = document.querySelector(".projects-layout");
  const stepsViewport = document.getElementById("projects-steps-viewport");
  const stepsTrack = document.querySelector(".projects-steps");
  const projectSteps = [...document.querySelectorAll(".project-step")];
  const railChips = [...document.querySelectorAll(".project-rail-chip[data-project-tab]")];
  const tabIndicatorEl = document.getElementById("projects-tab-indicator");
  const progressFillEl = document.getElementById("projects-progress-fill");
  const consoleIdxEl = document.getElementById("project-console-idx");
  const prevBtn = document.getElementById("projects-prev");
  const nextBtn = document.getElementById("projects-next");
  const statusEl = document.getElementById("projects-status");

  if (!projectSteps.length || !stepsViewport || !stepsTrack) return;

  const en = isEn();
  const videoByKey = new Map();
  projectSteps.forEach((step) => {
    const key = step.dataset.project;
    const video = step.querySelector("video.project-stage-video");
    if (key && video) videoByKey.set(key, video);
  });

  let sectionVisible = false;
  let activeKey = projectsLayout?.dataset.active || PROJECT_ORDER[0];
  let lastAnnouncedKey = activeKey;

  const isPinnedMode = () =>
    !isReducedMotion() && Boolean(projectsSection && stepsViewport && stepsTrack);

  const syncVideos = () => {
    const nextKey = PROJECT_ORDER[PROJECT_ORDER.indexOf(activeKey) + 1];
    for (const [key, video] of videoByKey.entries()) {
      if (sectionVisible && key === activeKey) {
        playVideo(video);
      } else {
        pauseVideo(video);
        if (sectionVisible && key === nextKey && video.dataset.hydrated !== "true") {
          video.preload = "metadata";
          hydrateVideo(video);
        }
      }
    }
  };

  const syncTabIndicator = () => {
    if (!tabIndicatorEl) return;
    const activeChip = railChips.find((chip) => chip.dataset.projectTab === activeKey) || railChips[0];
    if (!activeChip) return;
    const w = activeChip.offsetWidth;
    if (!w) return;
    tabIndicatorEl.style.setProperty("--tab-x", `${activeChip.offsetLeft}px`);
    tabIndicatorEl.style.setProperty("--tab-w", `${w}px`);
    tabIndicatorEl.parentElement?.classList.add("has-indicator");
  };

  const setActiveProject = (key, { announce = false } = {}) => {
    if (!key || !projectsLayout) return;
    const prevIdx = PROJECT_ORDER.indexOf(activeKey);
    const nextIdx = PROJECT_ORDER.indexOf(key);
    if (nextIdx === -1) return;
    if (prevIdx !== -1 && prevIdx !== nextIdx) {
      projectsLayout.dataset.dir = nextIdx > prevIdx ? "next" : "prev";
    }
    activeKey = key;
    projectsLayout.dataset.active = key;

    projectSteps.forEach((step) => {
      const isMatch = step.dataset.project === key;
      step.classList.toggle("is-active", isMatch);
    });
    railChips.forEach((chip) => {
      const isMatch = chip.dataset.projectTab === key;
      chip.classList.toggle("is-active", isMatch);
      chip.setAttribute("aria-selected", String(isMatch));
    });
    syncTabIndicator();
    if (consoleIdxEl) {
      consoleIdxEl.textContent = `0${nextIdx + 1} / 0${PROJECT_ORDER.length}`;
    }
    if (progressFillEl && !isPinnedMode()) {
      const ratio = (nextIdx + 1) / PROJECT_ORDER.length;
      progressFillEl.style.transform = `scaleX(${ratio.toFixed(3)})`;
    }
    if (announce && statusEl && key !== lastAnnouncedKey) {
      lastAnnouncedKey = key;
      const title = projectSteps[nextIdx]?.querySelector("h3")?.textContent?.trim() || "";
      statusEl.textContent = en
        ? `Project ${nextIdx + 1} of ${PROJECT_ORDER.length}: ${title}`
        : `Projeto ${nextIdx + 1} de ${PROJECT_ORDER.length}: ${title}`;
    }
    syncVideos();
  };

  // Palco fixo 100svh no desktop: scroll vertical conduz trilho horizontal com interpolação suave (zero reflow no scroll)
  let stepMetrics = [];
  let sectionTop = 0;
  let viewportW = 1;
  let maxTranslate = 0;
  let scrollSpan = 0;
  let lastRunwayH = 0;
  let currentX = 0;
  let lastFrameTime = 0;
  let stepProgressRaf = 0;
  // Mola da barra de progresso: resposta rápida com leve ultrapassagem e assentamento curto
  const BAR_SPRING = { stiffness: 150, damping: 19 };
  let barValue = 1 / PROJECT_ORDER.length;
  let barVelocity = 0;

  const measureSteps = () => {
    if (!isPinnedMode()) {
      if (lastRunwayH !== 0) {
        lastRunwayH = 0;
        scrollSpan = 0;
        maxTranslate = 0;
        currentX = 0;
        projectsSection?.style.removeProperty("--stage-runway");
        stepsTrack.style.transform = "";
        projectSteps.forEach((step) => step.style.removeProperty("--step-progress"));
        window.dispatchEvent(new CustomEvent("reborn:layout-change"));
      }
      stepMetrics = projectSteps.map((el) => ({
        el,
        key: el.dataset.project,
        left: el.offsetLeft,
        width: Math.max(1, el.offsetWidth),
      }));
      return;
    }

    const vh = window.innerHeight || 800;
    viewportW = Math.max(1, stepsViewport.clientWidth);
    const trackW = stepsTrack.scrollWidth;
    maxTranslate = Math.max(0, trackW - viewportW);
    scrollSpan = Math.round(Math.max(vh * 0.72, maxTranslate * 0.78));
    const runwayH = Math.round(vh + scrollSpan);

    if (runwayH !== lastRunwayH) {
      lastRunwayH = runwayH;
      projectsSection.style.setProperty("--stage-runway", `${runwayH}px`);
      window.dispatchEvent(new CustomEvent("reborn:layout-change"));
    }

    sectionTop = Math.round(projectsSection.getBoundingClientRect().top + (window.scrollY || 0));
    stepMetrics = projectSteps.map((el) => ({
      el,
      key: el.dataset.project,
      left: el.offsetLeft,
      width: Math.max(1, el.offsetWidth),
    }));
  };

  const scrollToStep = (key, { smooth = true } = {}) => {
    const idx = PROJECT_ORDER.indexOf(key);
    if (idx === -1) return;
    const metric = stepMetrics[idx];
    if (!metric) return;

    if (isPinnedMode() && scrollSpan > 0 && maxTranslate > 0) {
      const leftOffset = window.innerWidth < 1024 ? (stepMetrics[0]?.left || 0) : (viewportW - metric.width) * 0.16;
      const targetX = Math.min(maxTranslate, Math.max(0, metric.left - leftOffset));
      const ratio = targetX / maxTranslate;
      const targetY = Math.round(sectionTop + ratio * scrollSpan);
      window.dispatchEvent(
        new CustomEvent("reborn:scroll-to", { detail: { y: targetY, duration: smooth ? 760 : 120 } })
      );
      return;
    }

    const leftTarget = Math.max(0, metric.left);
    stepsViewport.scrollTo({
      left: leftTarget,
      behavior: smooth && !isReducedMotion() ? "smooth" : "auto",
    });
  };

  const updateStepProgress = (now = performance.now()) => {
    stepProgressRaf = 0;
    if (!isPinnedMode() || !stepMetrics.length) return;
    const raw = (window.scrollY || 0) - sectionTop;
    const rawRatio = scrollSpan > 0 ? Math.min(1, Math.max(0, raw / scrollSpan)) : 0;
    const targetX = rawRatio * maxTranslate;

    const dt = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 0.05) : 0.016;
    lastFrameTime = now;
    const diff = targetX - currentX;
    const trackSettled = Math.abs(diff) < 0.35;
    if (trackSettled) {
      currentX = targetX;
    } else {
      const alpha = 1 - Math.exp(-14 * dt);
      currentX += diff * alpha;
    }

    const progress = maxTranslate > 0 ? currentX / maxTranslate : 0;
    let needsFrame = !trackSettled;
    if (progressFillEl) {
      const barTarget = (1 / PROJECT_ORDER.length) + progress * (1 - 1 / PROJECT_ORDER.length);
      barVelocity += (barTarget - barValue) * BAR_SPRING.stiffness * dt;
      barVelocity *= Math.exp(-BAR_SPRING.damping * dt);
      barValue += barVelocity * dt;
      if (Math.abs(barTarget - barValue) < 0.0008 && Math.abs(barVelocity) < 0.004) {
        barValue = barTarget;
        barVelocity = 0;
      } else {
        needsFrame = true;
      }
      progressFillEl.style.transform = `scaleX(${Math.min(1, Math.max(0.1, barValue)).toFixed(4)})`;
    }

    stepsTrack.style.transform = `translate3d(${-currentX.toFixed(1)}px, 0, 0)`;

    if (needsFrame) {
      stepProgressRaf = window.requestAnimationFrame(updateStepProgress);
    } else {
      lastFrameTime = 0;
    }

    const focusLine = viewportW * (0.28 + progress * 0.38);
    let bestKey = activeKey;
    let bestDist = Infinity;

    for (let i = 0; i < stepMetrics.length; i++) {
      const { el, key, left, width } = stepMetrics[i];
      const leftInView = left - currentX;
      const p = Math.min(1, Math.max(0, (focusLine - leftInView + width * 0.25) / width));
      el.style.setProperty("--step-progress", p.toFixed(3));
      const dist = Math.abs(leftInView + width * 0.42 - focusLine);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }

    if (raw >= -120 && raw <= scrollSpan + 120 && bestKey && bestKey !== activeKey) {
      setActiveProject(bestKey);
    }
  };

  const requestStepProgress = () => {
    if (!stepProgressRaf) stepProgressRaf = window.requestAnimationFrame(updateStepProgress);
  };

  // Navegação nativa horizontal (mobile/tablet/reduced-motion) com settle via scrollend + fallback debounced
  let nativeScrollRaf = 0;
  let settleTimer = 0;

  const findNearestNativeKey = () => {
    if (!stepMetrics.length) return activeKey;
    const sl = stepsViewport.scrollLeft;
    let bestKey = activeKey;
    let bestDist = Infinity;
    for (let i = 0; i < stepMetrics.length; i++) {
      const dist = Math.abs(stepMetrics[i].left - sl);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = stepMetrics[i].key;
      }
    }
    return bestKey;
  };

  const onNativeSettled = () => {
    if (isPinnedMode()) return;
    const key = findNearestNativeKey();
    if (key) setActiveProject(key, { announce: true });
  };

  stepsViewport.addEventListener(
    "scroll",
    () => {
      if (isPinnedMode()) return;
      if (!nativeScrollRaf) {
        nativeScrollRaf = window.requestAnimationFrame(() => {
          nativeScrollRaf = 0;
          const key = findNearestNativeKey();
          if (key && key !== activeKey) setActiveProject(key);
        });
      }
      if (!("onscrollend" in window)) {
        if (settleTimer) window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(onNativeSettled, 130);
      }
    },
    { passive: true }
  );

  if ("onscrollend" in window) {
    stepsViewport.addEventListener("scrollend", onNativeSettled, { passive: true });
  }

  // Controles interativos: chips, prev/next com loop contínuo e clique direto no slide
  const stepByDelta = (delta) => {
    const curIdx = Math.max(0, PROJECT_ORDER.indexOf(activeKey));
    const nextIdx = (curIdx + delta + PROJECT_ORDER.length) % PROJECT_ORDER.length;
    const nextKey = PROJECT_ORDER[nextIdx];
    setActiveProject(nextKey, { announce: true });
    scrollToStep(nextKey);
  };

  railChips.forEach((chip) => {
    const key = chip.dataset.projectTab;
    chip.addEventListener("click", () => {
      setActiveProject(key, { announce: true });
      scrollToStep(key);
    });
  });

  prevBtn?.addEventListener("click", () => stepByDelta(-1));
  nextBtn?.addEventListener("click", () => stepByDelta(1));

  projectSteps.forEach((step) => {
    const key = step.dataset.project;
    step.addEventListener("click", () => {
      if (key === activeKey) return;
      setActiveProject(key, { announce: true });
      scrollToStep(key);
    });
  });

  stepsViewport.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stepByDelta(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepByDelta(-1);
    }
  });

  window.addEventListener("reborn:select-project", (e) => {
    const key = e.detail?.project;
    if (key && PROJECT_ORDER.includes(key)) {
      setActiveProject(key);
      window.setTimeout(() => scrollToStep(key, { smooth: true }), 140);
    }
  });

  const handleLayoutRefresh = () => {
    measureSteps();
    syncTabIndicator();
    if (isPinnedMode()) {
      const raw = (window.scrollY || 0) - sectionTop;
      const ratio = scrollSpan > 0 ? Math.min(1, Math.max(0, raw / scrollSpan)) : 0;
      currentX = ratio * maxTranslate;
      barValue = (1 / PROJECT_ORDER.length) + ratio * (1 - 1 / PROJECT_ORDER.length);
      barVelocity = 0;
      updateStepProgress();
    }
  };

  handleLayoutRefresh();
  if (typeof window.ResizeObserver === "function" && tabIndicatorEl?.parentElement) {
    const tabRo = new window.ResizeObserver(syncTabIndicator);
    tabRo.observe(tabIndicatorEl.parentElement);
    railChips.forEach((chip) => tabRo.observe(chip));
  }
  window.addEventListener("scroll", requestStepProgress, { passive: true });
  window.addEventListener("resize", handleLayoutRefresh, { passive: true });
  window.addEventListener("load", handleLayoutRefresh, { once: true });
  document.fonts?.ready?.then(handleLayoutRefresh);
  window.addEventListener("reborn:layout-change", handleLayoutRefresh);

  if ("IntersectionObserver" in window && projectsSection) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        sectionVisible = entries.some((entry) => entry.isIntersecting);
        syncVideos();
      },
      { rootMargin: "140px 0px", threshold: 0.05 }
    );
    sectionObserver.observe(projectsSection);
  } else {
    sectionVisible = true;
    syncVideos();
  }

  // Reveal editorial one-shot dos containers de vídeo em Projetos
  const revealStages = projectSteps
    .map((step) => ({ step, stage: step.querySelector('.project-inline-stage[data-reveal="up"]') }))
    .filter((item) => item.stage);
  const revealStageItem = ({ step, stage }) => {
    stage.classList.add("is-revealed");
    step.classList.add("is-stage-revealed");
  };
  if (revealStages.length) {
    if (isReducedMotion() || !("IntersectionObserver" in window)) {
      revealStages.forEach(revealStageItem);
    } else {
      const stageMap = new Map(revealStages.map((item) => [item.stage, item]));
      const stageObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const item = stageMap.get(entry.target);
            if (!item) return;
            revealStageItem(item);
            stageObs.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
      );
      revealStages.forEach(({ stage }) => stageObs.observe(stage));
    }
  }
}
