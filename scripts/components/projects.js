// Projetos — Console sticky (desktop) + cards integrados com telemetria sob demanda (mobile)
import { finePointerQuery } from "../core/env.js";

const PROJECT_ORDER = ["auto", "rescue", "drone"];

export function initProjects() {
  const projectsLayout = document.querySelector(".projects-layout");
  const projectSteps = [...document.querySelectorAll(".project-step")];
  const projectPanels = [...document.querySelectorAll(".project-art-panel")];
  const consoleIdEl = document.getElementById("project-console-id");
  const consoleMetricEl = document.getElementById("project-console-metric");
  const consoleIdxEl = document.getElementById("project-console-idx");

  if (!projectSteps.length || !projectPanels.length) return;

  const setActiveProject = (key) => {
    if (!key || !projectsLayout) return;
    projectsLayout.dataset.active = key;
    projectSteps.forEach((step) => {
      step.classList.toggle("is-active", step.dataset.project === key);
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
  };

  projectSteps.forEach((step) => {
    const key = step.dataset.project;
    step.addEventListener("click", () => setActiveProject(key));
    step.addEventListener("focusin", () => setActiveProject(key));
    step.addEventListener("pointerenter", () => {
      if (finePointerQuery.matches) setActiveProject(key);
    });
    step.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setActiveProject(key);
      }
    });
  });

  if ("IntersectionObserver" in window) {
    // Desktop: sincroniza console sticky conforme o scroll
    const desktopStepObserver = new IntersectionObserver(
      (entries) => {
        if (window.innerWidth < 1024) return;
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveProject(entry.target.dataset.project);
        }
      },
      { rootMargin: "-38% 0px -42% 0px", threshold: 0 }
    );
    // Mobile: ativa a telemetria inline apenas nos cards visíveis na tela
    const mobileCardObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle("is-in-view", entry.isIntersecting);
        }
      },
      { threshold: 0.25 }
    );
    projectSteps.forEach((step) => {
      desktopStepObserver.observe(step);
      mobileCardObserver.observe(step);
    });
  } else {
    projectSteps.forEach((step) => step.classList.add("is-in-view"));
  }
}
