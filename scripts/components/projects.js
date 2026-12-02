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

  window.addEventListener("resize", () => {
    syncDesktopVideos();
    syncMobileVideos();
  });

  const setActiveProject = (key) => {
    if (!key || !projectsLayout) return;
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
    const idx = PROJECT_ORDER.indexOf(key);
    if (consoleIdxEl && idx >= 0) {
      consoleIdxEl.textContent = `0${idx + 1} / 0${PROJECT_ORDER.length}`;
    }
    syncDesktopVideos();
  };

  projectSteps.forEach((step) => {
    const key = step.dataset.project;
    step.addEventListener("click", () => setActiveProject(key));
    step.addEventListener("focusin", () => setActiveProject(key));
    // Só troca por hover quando o mouse realmente se move (scroll sob o cursor não conta)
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
      }
    });
  });

  if ("IntersectionObserver" in window) {
    // Observa visibilidade da seção #projetos para reproduzir/pausar vídeo desktop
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

    // Desktop: sincroniza console sticky conforme o scroll
    const desktopStepObserver = new IntersectionObserver(
      (entries) => {
        if (window.innerWidth < 1024) return;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const key = entry.target.dataset.project;
          if (key === activeKey) continue;
          setActiveProject(key);
        }
      },
      { rootMargin: "-44% 0px -44% 0px", threshold: 0 }
    );

    // Mobile: reproduz/pausa o vídeo inline conforme o card entra/sai da tela
    const mobileCardObserver = new IntersectionObserver(
      (entries) => {
        const isMobile = window.innerWidth < 1024;
        for (const entry of entries) {
          entry.target.classList.toggle("is-in-view", entry.isIntersecting);
          const inlineVideo = entry.target.querySelector(".project-inline-stage video.project-stage-video");
          if (!inlineVideo) continue;
          if (isMobile && entry.isIntersecting) {
            playVideo(inlineVideo);
          } else {
            pauseVideo(inlineVideo);
          }
        }
      },
      { threshold: 0.25 }
    );

    projectSteps.forEach((step) => {
      desktopStepObserver.observe(step);
      mobileCardObserver.observe(step);
    });
  } else {
    sectionVisible = true;
    projectSteps.forEach((step) => step.classList.add("is-in-view"));
    syncDesktopVideos();
  }
}
