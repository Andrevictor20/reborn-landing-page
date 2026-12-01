// Reborn v6 — Interações, acessibilidade e carregamento sob demanda da fênix
const root = document.documentElement;
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

const isReducedMotion = () => motionQuery.matches;
if (!isReducedMotion()) {
  root.classList.add("motion-ready");
}

// 0. Tema claro/escuro
const THEME_KEY = "reborn_theme";
const INTRO_SEEN_KEY = "reborn_intro_seen";
const themeMeta = document.getElementById("meta-theme-color");
const themeButtons = [...document.querySelectorAll("[data-theme-toggle]")];
const currentTheme = () => (root.dataset.theme === "light" ? "light" : "dark");
const syncThemeButtons = () => {
  const theme = currentTheme();
  const nextLabel = theme === "light" ? "Tema escuro" : "Tema claro";
  themeButtons.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(theme === "light"));
    btn.setAttribute("aria-label", `Alternar para ${nextLabel.toLowerCase()}`);
    const label = btn.querySelector("[data-theme-label]");
    if (label) label.textContent = nextLabel;
  });
  if (themeMeta) themeMeta.setAttribute("content", theme === "light" ? "#f7f5f0" : "#14171c");
};
const setTheme = (theme) => {
  root.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {}
  syncThemeButtons();
  document.dispatchEvent(new CustomEvent("reborn:theme", { detail: { theme } }));
};
themeButtons.forEach((btn) => {
  btn.addEventListener("click", () => setTheme(currentTheme() === "light" ? "dark" : "light"));
});
syncThemeButtons();

// 1. Header rolado
const header = document.getElementById("site-header");
const syncHeader = () => {
  if (!header) return;
  header.classList.toggle("is-scrolled", window.scrollY >= 8);
};
syncHeader();
window.addEventListener("scroll", syncHeader, { passive: true });

// 2. Menu mobile com foco preso e Esc
const menuToggle = document.querySelector(".menu-toggle");
const mobileMenu = document.getElementById("mobile-menu");
if (menuToggle && mobileMenu) {
  const getFocusables = () =>
    [...mobileMenu.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')];

  const closeMenu = (restoreFocus = false) => {
    mobileMenu.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Abrir menu");
    document.body.style.overflow = "";
    if (restoreFocus) menuToggle.focus();
  };

  const openMenu = () => {
    mobileMenu.hidden = false;
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Fechar menu");
    document.body.style.overflow = "hidden";
    const first = getFocusables()[0];
    if (first) first.focus();
  };

  menuToggle.addEventListener("click", () => {
    if (mobileMenu.hidden) openMenu();
    else closeMenu(false);
  });

  mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMenu(false));
  });

  document.addEventListener("keydown", (e) => {
    if (mobileMenu.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeMenu(true);
      return;
    }
    if (e.key === "Tab") {
      const items = getFocusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  document.addEventListener("click", (e) => {
    if (mobileMenu.hidden) return;
    if (!mobileMenu.contains(e.target) && !menuToggle.contains(e.target)) {
      closeMenu(false);
    }
  });
}

// 3. Projetos — sticky showcase (scroll, clique, hover e teclado)
const projectsLayout = document.querySelector(".projects-layout");
const projectSteps = [...document.querySelectorAll(".project-step")];
const projectPanels = [...document.querySelectorAll(".project-art-panel")];

const setActiveProject = (key) => {
  if (!key || !projectsLayout) return;
  projectsLayout.dataset.active = key;
  projectSteps.forEach((step) => {
    step.classList.toggle("is-active", step.dataset.project === key);
  });
  projectPanels.forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.panel === key);
  });
};

if (projectSteps.length && projectPanels.length) {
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
    const stepObserver = new IntersectionObserver(
      (entries) => {
        if (window.innerWidth < 1024) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveProject(entry.target.dataset.project);
          }
        }
      },
      { rootMargin: "-40% 0px -40% 0px", threshold: 0 }
    );
    projectSteps.forEach((step) => stepObserver.observe(step));
  }
}

// 4. Reveals e progresso no scroll (timeline + wordmark)
const revealItems = [...document.querySelectorAll(".reveal-item")];
const revealVisibleOrPassed = () => {
  const vh = window.innerHeight || 800;
  revealItems.forEach((el) => {
    if (el.getBoundingClientRect().top <= vh * 0.96) {
      el.classList.add("is-visible");
    }
  });
};

if (revealItems.length) {
  if (isReducedMotion() || !("IntersectionObserver" in window)) {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach((el) => revealObserver.observe(el));
    revealVisibleOrPassed();
  }
}

const timelineWrap = document.querySelector(".timeline-wrap");
const timelineProgress = document.querySelector(".timeline-progress");
const footer = document.querySelector(".site-footer");
const wordmarkFill = document.querySelector(".wordmark-fill");

let scrollRaf = 0;
const updateScrollMetrics = () => {
  scrollRaf = 0;
  const vh = window.innerHeight || 800;

  if (timelineWrap && timelineProgress) {
    if (isReducedMotion()) {
      timelineWrap.style.setProperty("--reb-timeline", "1");
    } else {
      const rect = timelineWrap.getBoundingClientRect();
      const total = rect.height || 1;
      const ratio = Math.min(1, Math.max(0, (vh * 0.72 - rect.top) / total));
      timelineWrap.style.setProperty("--reb-timeline", ratio.toFixed(3));
    }
  }

  if (footer && wordmarkFill) {
    if (isReducedMotion()) {
      wordmarkFill.style.setProperty("--reb-fill", "1");
    } else {
      const rect = footer.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (vh - rect.top) / Math.max(rect.height * 0.85, 180)));
      wordmarkFill.style.setProperty("--reb-fill", progress.toFixed(3));
    }
  }
};

const requestScrollMetrics = () => {
  if (!scrollRaf) scrollRaf = window.requestAnimationFrame(updateScrollMetrics);
};

updateScrollMetrics();
if (!isReducedMotion()) {
  window.addEventListener("scroll", requestScrollMetrics, { passive: true });
  window.addEventListener("resize", requestScrollMetrics, { passive: true });
}

// 5. Intro de abertura (1x por sessão + botão Pular) + Fênix e cinzas no Hero (./phoenix.js)
const introStage = document.getElementById("intro-stage");
const introVideo = document.getElementById("intro-video");
const introSkipBtn = document.getElementById("intro-skip");
const heroAshesCanvas = document.getElementById("hero-ashes");
const sceneWrap = document.querySelector(".scene-wrap");
const sceneCanvas = document.getElementById("scene");
const sceneStatus = document.getElementById("scene-status");
let phoenixHandle = null;
let phoenixBooted = false;

const hasSeenIntro = () => {
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
  } catch {
    return false;
  }
};

const markIntroSeen = () => {
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {}
};

const setSceneError = () => {
  if (sceneWrap) sceneWrap.classList.remove("scene-live");
  if (sceneStatus) {
    sceneStatus.textContent = "A cena visual não carregou. O conteúdo da página continua abaixo.";
  }
  finishIntro();
};

const bootPhoenix = async () => {
  if (phoenixBooted || !sceneCanvas || !sceneWrap) return;
  phoenixBooted = true;
  try {
    const { initPhoenix } = await import("./phoenix.js?v=29");
    if (typeof initPhoenix !== "function") {
      setSceneError();
      return;
    }
    phoenixHandle = await initPhoenix(sceneCanvas, {
      reducedMotion: isReducedMotion(),
      heroAshesCanvas,
      onReady: () => {
        sceneWrap.classList.add("scene-live");
        if (sceneStatus) sceneStatus.textContent = "";
      },
      onError: setSceneError,
    });
  } catch {
    setSceneError();
  }
};

const shouldPlayIntro = Boolean(
  introStage && introVideo && sceneWrap && !isReducedMotion() && !window.location.hash && !hasSeenIntro()
);
let introDone = !shouldPlayIntro;
let introTimer = 0;

function finishIntro() {
  if (introDone) return;
  introDone = true;
  markIntroSeen();

  if (introTimer) {
    window.clearTimeout(introTimer);
    introTimer = 0;
  }
  window.removeEventListener("scroll", onIntroSkip);
  window.removeEventListener("pointerdown", onIntroSkip);
  window.removeEventListener("keydown", onIntroKey);
  if (introSkipBtn) introSkipBtn.removeEventListener("click", onIntroSkip);
  if (introVideo) {
    introVideo.removeEventListener("ended", finishIntro);
    introVideo.removeEventListener("timeupdate", onIntroTimeUpdate);
    introVideo.removeEventListener("loadedmetadata", onIntroMetadata);
  }

  // Inicia o canvas da fênix somente na transição de saída da intro
  bootPhoenix();

  if (introStage) {
    introStage.classList.add("is-leaving");
    document.body.classList.remove("intro-active");
    window.setTimeout(() => {
      if (introVideo) introVideo.pause();
      introStage.hidden = true;
    }, 1150);
  } else {
    document.body.classList.remove("intro-active");
  }
}

function onIntroSkip() {
  finishIntro();
}

function onIntroKey(e) {
  if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
    e.preventDefault();
    finishIntro();
  }
}

function onIntroMetadata() {
  if (!introVideo || !Number.isFinite(introVideo.duration) || introVideo.duration <= 0) return;
  const dur = introVideo.duration;
  if (introStage) introStage.style.setProperty("--intro-dur", `${dur.toFixed(2)}s`);
  if (introTimer) window.clearTimeout(introTimer);
  introTimer = window.setTimeout(finishIntro, Math.round((dur + 0.8) * 1000));
}

function onIntroTimeUpdate() {
  if (!introVideo || !Number.isFinite(introVideo.duration) || introVideo.duration < 3) return;
  // Inicia o crossfade suave ~0.9s antes do final do vídeo (sincronizado com a dissipação das cinzas)
  if (introVideo.duration - introVideo.currentTime <= 0.9) {
    finishIntro();
  }
}

if (shouldPlayIntro) {
  document.body.classList.add("intro-active");
  introStage.hidden = false;
  const introSrc = currentTheme() === "light" ? introVideo.dataset.srcLight : introVideo.dataset.srcDark;
  if (introSrc) {
    introVideo.src = introSrc;
    introVideo.load();
  }
  introVideo.addEventListener("loadedmetadata", onIntroMetadata, { once: true });
  introVideo.addEventListener("timeupdate", onIntroTimeUpdate);
  introVideo.addEventListener("ended", finishIntro, { once: true });
  introVideo.play().catch(finishIntro);

  if (introSkipBtn) introSkipBtn.addEventListener("click", onIntroSkip);
  window.addEventListener("scroll", onIntroSkip, { passive: true, once: true });
  window.addEventListener("pointerdown", onIntroSkip, { passive: true, once: true });
  window.addEventListener("keydown", onIntroKey);
  introTimer = window.setTimeout(finishIntro, 15800);
} else {
  const schedulePhoenix = () => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => bootPhoenix(), { timeout: 1200 });
    } else {
      window.setTimeout(bootPhoenix, 120);
    }
  };
  if (document.readyState === "complete") schedulePhoenix();
  else window.addEventListener("load", schedulePhoenix, { once: true });
}

motionQuery.addEventListener("change", (e) => {
  if (e.matches) {
    root.classList.remove("motion-ready");
    finishIntro();
    if (phoenixHandle && typeof phoenixHandle.dispose === "function") {
      phoenixHandle.dispose();
      phoenixHandle = null;
    }
    if (sceneWrap) sceneWrap.classList.remove("scene-live");
    updateScrollMetrics();
  }
});
