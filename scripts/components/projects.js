// Projetos — Console sticky (desktop) + cards integrados com vídeos sob demanda (mobile)
import { finePointerQuery, isReducedMotion } from "../core/env.js";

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
  const projectPanels = [...document.querySelectorAll(".project-art-panel")];
  const consoleIdEl = document.getElementById("project-console-id");
  const consoleMetricEl = document.getElementById("project-console-metric");
  const consoleIdxEl = document.getElementById("project-console-idx");

  if (!projectSteps.length || !projectPanels.length) return;

  let sectionVisible = false;
  let activeKey = projectsLayout?.dataset.active || "auto";
  let lastScrollAt = 0;
  window.addEventListener("scroll", () => { lastScrollAt = performance.now(); }, { passive: true });

  const isPinnedMode = () =>
    window.innerWidth >= 1024 && !isReducedMotion() && Boolean(projectsSection && stepsViewport && stepsTrack);

  const syncDesktopVideos = () => {
    const isDesktop = window.innerWidth >= 1024;
    projectPanels.forEach((panel) => {
      const video = panel.querySelector("video.project-stage-video");
      if (!video) return;
      if (isDesktop && sectionVisible && panel.dataset.panel === activeKey) {
        playVideo(video);
      } else {
        pauseVideo(video);
      }
    });
  };

  const syncMobileVideos = () => {
    const isMobile = window.innerWidth < 1024;
    projectSteps.forEach((step) => {
      const video = step.querySelector(".project-inline-stage video.project-stage-video");
      if (!video) return;
      if (isMobile && step.classList.contains("is-in-view")) playVideo(video);
      else pauseVideo(video);
    });
  };

  const setActiveProject = (key) => {
    if (!key || !projectsLayout) return;
    const prevIdx = PROJECT_ORDER.indexOf(activeKey);
    const nextIdx = PROJECT_ORDER.indexOf(key);
    if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
      projectsLayout.dataset.dir = nextIdx > prevIdx ? "next" : "prev";
    }
    activeKey = key;
    projectsLayout.dataset.active = key;
    projectSteps.forEach((step) => {
      const isMatch = step.dataset.project === key;
      step.classList.toggle("is-active", isMatch);
      step.setAttribute("aria-pressed", String(isMatch));
    });
    projectPanels.forEach((panel) => {
      const isMatch = panel.dataset.panel === key;
      panel.classList.toggle("is-active", isMatch);
      if (isMatch) {
        if (consoleIdEl && panel.dataset.sys) consoleIdEl.textContent = panel.dataset.sys;
        if (consoleMetricEl && panel.dataset.metric) consoleMetricEl.textContent = panel.dataset.metric;
      }
    });
    if (consoleIdxEl && nextIdx >= 0) {
      consoleIdxEl.textContent = `0${nextIdx + 1} / 0${PROJECT_ORDER.length}`;
    }
    syncDesktopVideos();
  };

  // Palco fixo 100svh no desktop: título + vídeo imóveis, só a coluna de projetos desliza (zero reflow no scroll)
  let stepMetrics = [];
  let sectionTop = 0;
  let viewportH = 1;
  let maxTranslate = 0;
  let lastRunwayH = 0;
  let stepProgressRaf = 0;

  const measureSteps = () => {
    if (!isPinnedMode()) {
      if (lastRunwayH !== 0) {
        lastRunwayH = 0;
        projectsSection?.style.removeProperty("--stage-runway");
        if (stepsTrack) stepsTrack.style.transform = "";
        projectSteps.forEach((step) => step.style.removeProperty("--step-progress"));
        window.dispatchEvent(new CustomEvent("reborn:layout-change"));
      }
      stepMetrics = [];
      return;
    }

    const vh = window.innerHeight || 800;
    viewportH = Math.max(1, stepsViewport.clientHeight);
    const trackH = stepsTrack.scrollHeight;
    maxTranslate = Math.max(0, trackH - viewportH);
    const runwayH = Math.round(vh + maxTranslate);

    if (runwayH !== lastRunwayH) {
      lastRunwayH = runwayH;
      projectsSection.style.setProperty("--stage-runway", `${runwayH}px`);
      window.dispatchEvent(new CustomEvent("reborn:layout-change"));
    }

    sectionTop = Math.round(projectsSection.getBoundingClientRect().top + (window.scrollY || 0));
    stepMetrics = projectSteps.map((el) => ({
      el,
      key: el.dataset.project,
      top: el.offsetTop,
      height: Math.max(1, el.offsetHeight),
    }));
  };

  const scrollToStep = (key) => {
    if (!isPinnedMode() || !stepMetrics.length) return;
    const metric = stepMetrics.find((m) => m.key === key);
    if (!metric) return;
    const idealOffset = Math.min(maxTranslate, Math.max(0, metric.top - (viewportH - metric.height) * 0.35));
    window.dispatchEvent(new CustomEvent("reborn:scroll-to", { detail: { y: sectionTop + idealOffset, duration: 640 } }));
  };

  const updateStepProgress = () => {
    stepProgressRaf = 0;
    if (!isPinnedMode() || !stepMetrics.length) return;
    const raw = (window.scrollY || 0) - sectionTop;
    const clampedY = Math.min(maxTranslate, Math.max(0, raw));
    const progress = maxTranslate > 0 ? clampedY / maxTranslate : 0;
    stepsTrack.style.transform = `translate3d(0, ${-clampedY.toFixed(1)}px, 0)`;

    const focusLine = viewportH * (0.22 + progress * 0.56);
    let bestKey = activeKey;
    let bestDist = Infinity;

    for (let i = 0; i < stepMetrics.length; i++) {
      const { el, key, top, height } = stepMetrics[i];
      const topInView = top - clampedY;
      const p = Math.min(1, Math.max(0, (focusLine - topInView) / height));
      el.style.setProperty("--step-progress", p.toFixed(3));
      const dist = Math.abs(topInView + height * 0.45 - focusLine);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }

    if (raw >= -120 && raw <= maxTranslate + 120 && bestKey && bestKey !== activeKey) {
      setActiveProject(bestKey);
    }
  };

  const requestStepProgress = () => {
    if (!stepProgressRaf) stepProgressRaf = window.requestAnimationFrame(updateStepProgress);
  };

  window.addEventListener("reborn:select-project", (e) => {
    const key = e.detail?.project;
    if (key && PROJECT_ORDER.includes(key)) setActiveProject(key);
  });

  measureSteps();
  updateStepProgress();
  window.addEventListener("scroll", requestStepProgress, { passive: true });
  window.addEventListener("resize", () => {
    syncDesktopVideos();
    syncMobileVideos();
    measureSteps();
    updateStepProgress();
  }, { passive: true });
  window.addEventListener("load", () => {
    measureSteps();
    updateStepProgress();
  }, { once: true });
  document.fonts?.ready?.then(() => {
    measureSteps();
    updateStepProgress();
  });
  window.addEventListener("reborn:layout-change", () => {
    measureSteps();
    updateStepProgress();
  });

  projectSteps.forEach((step) => {
    const key = step.dataset.project;
    step.addEventListener("click", () => {
      setActiveProject(key);
      scrollToStep(key);
    });
    step.addEventListener("focusin", () => setActiveProject(key));
    step.addEventListener("pointermove", (e) => {
      if (!finePointerQuery.matches || activeKey === key) return;
      if (Math.abs(e.movementX) + Math.abs(e.movementY) < 2) return;
      if (performance.now() - lastScrollAt < 350) return;
      setActiveProject(key);
    });
    step.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setActiveProject(key);
        scrollToStep(key);
      }
    });
  });

  if ("IntersectionObserver" in window) {
    if (projectsSection) {
      const sectionObserver = new IntersectionObserver(
        (entries) => {
          sectionVisible = entries.some((entry) => entry.isIntersecting);
          syncDesktopVideos();
        },
        { rootMargin: "120px 0px", threshold: 0.05 }
      );
      sectionObserver.observe(projectsSection);
    }

    const mobileCardObserver = new IntersectionObserver(
      (entries) => {
        const isMobile = window.innerWidth < 1024;
        for (const entry of entries) {
          entry.target.classList.toggle("is-in-view", entry.isIntersecting);
          const inlineVideo = entry.target.querySelector(".project-inline-stage video.project-stage-video");
          if (!inlineVideo) continue;
          if (isMobile && entry.isIntersecting) playVideo(inlineVideo);
          else pauseVideo(inlineVideo);
        }
      },
      { threshold: 0.25 }
    );

    projectSteps.forEach((step) => mobileCardObserver.observe(step));
  } else {
    sectionVisible = true;
    projectSteps.forEach((step) => step.classList.add("is-in-view"));
    syncDesktopVideos();
  }
}
