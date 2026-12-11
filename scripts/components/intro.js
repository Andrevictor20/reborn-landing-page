// Intro cinematográfica em vídeo curto 4K (~3.4s, até a 2ª batida de asas) + cortina curva contínua
import { root, motionQuery, isReducedMotion, currentTheme, INTRO_SEEN_KEY } from "../core/env.js";

const INTRO_HOLD_MS = 3400;
const INTRO_EXIT_MS = 1320;

export function getNavigationType() {
  try {
    const entry = window.performance?.getEntriesByType?.("navigation")?.[0];
    return entry?.type || "";
  } catch {
    return "";
  }
}

export function shouldRunIntro({ navType = "", seen = false, force = false, hash = "", reducedMotion = false } = {}) {
  if (reducedMotion) return false;
  const hasDeepHash = Boolean(hash) && hash !== "#inicio";
  if (hasDeepHash) return false;
  if (force) return true;
  if (navType === "reload") return true;
  if (navType === "back_forward") return false;
  return !seen;
}

export function initIntro({ onReducedMotion, onPhoenixReady } = {}) {
  const introCurtain = document.getElementById("intro-curtain");
  const introVideo = document.getElementById("intro-video");
  const introCounter = document.getElementById("intro-counter");
  const introSkip = document.getElementById("intro-skip");
  const heroAshesCanvas = document.getElementById("hero-ashes");
  const sceneWrap = document.querySelector(".scene-wrap");
  const sceneCanvas = document.getElementById("scene");
  const sceneStatus = document.getElementById("scene-status");

  let phoenixHandle = null;
  let phoenixBooted = false;
  let phoenixBootPromise = null;

  const forceIntroReplay = (() => {
    try {
      return new URLSearchParams(window.location.search).get("intro") === "1";
    } catch {
      return false;
    }
  })();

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

  const clearPendingFlag = () => {
    root.classList.remove("intro-pending");
    delete root.dataset.introPending;
  };

  const setSceneError = () => {
    if (sceneWrap) sceneWrap.classList.remove("scene-live");
    if (sceneStatus) {
      sceneStatus.textContent = "A cena visual não carregou. O conteúdo da página continua abaixo.";
    }
    finishIntro({ skip: true });
  };

  const bootPhoenix = () => {
    if (phoenixBootPromise) return phoenixBootPromise;
    if (phoenixBooted || !sceneCanvas || !sceneWrap) return Promise.resolve(phoenixHandle);
    phoenixBooted = true;
    phoenixBootPromise = (async () => {
      try {
        const { initPhoenix } = await import("./phoenix.js?v=83");
        if (typeof initPhoenix !== "function") {
          setSceneError();
          return null;
        }
        phoenixHandle = await initPhoenix(sceneCanvas, {
          reducedMotion: isReducedMotion(),
          heroAshesCanvas,
          sceneWrap,
          onReady: () => {
            sceneWrap.classList.add("scene-live");
            if (sceneStatus) sceneStatus.textContent = "";
          },
          onError: setSceneError,
        });
        onPhoenixReady?.(phoenixHandle);
        return phoenixHandle;
      } catch {
        setSceneError();
        return null;
      }
    })();
    return phoenixBootPromise;
  };

  const isMobileViewport = typeof window.matchMedia === "function" && window.matchMedia("(max-width: 768px)").matches;
  const shouldPlayIntro = Boolean(
    introCurtain &&
      sceneWrap &&
      shouldRunIntro({
        navType: getNavigationType(),
        seen: hasSeenIntro(),
        force: forceIntroReplay,
        hash: window.location.hash || "",
        reducedMotion: isReducedMotion() || (isMobileViewport && !forceIntroReplay),
      })
  );
  let introDone = !shouldPlayIntro;
  let introTimer = 0;
  let counterRaf = 0;

  function hideIntroLayers() {
    document.body.classList.remove("intro-handoff");
    if (introVideo) {
      try {
        introVideo.pause();
      } catch {}
    }
    if (introCurtain) introCurtain.hidden = true;
  }

  function revealHeroEntered({ handoff = false } = {}) {
    clearPendingFlag();
    document.body.classList.remove("intro-active");
    if (handoff) document.body.classList.add("intro-handoff");
    else document.body.classList.remove("intro-handoff");
    document.body.classList.add("hero-entered");
  }

  function startCounter(durationMs) {
    if (!introCounter) return;
    const start = window.performance?.now?.() ?? Date.now();
    const tick = (now) => {
      if (introDone) return;
      const elapsed = Math.max(0, (now || Date.now()) - start);
      const t = Math.min(1, elapsed / durationMs);
      // Curva exponencial suave que acelera e desacelera em 100
      const eased = 1 - Math.pow(1 - t, 3);
      const value = Math.round(eased * 100);
      introCounter.textContent = String(value).padStart(2, "0");
      if (t < 1) {
        counterRaf = window.requestAnimationFrame(tick);
      }
    };
    counterRaf = window.requestAnimationFrame(tick);
  }

  function finishIntro({ skip = false } = {}) {
    if (introDone) return;
    introDone = true;
    markIntroSeen();

    if (introTimer) {
      window.clearTimeout(introTimer);
      introTimer = 0;
    }
    if (counterRaf) {
      window.cancelAnimationFrame(counterRaf);
      counterRaf = 0;
    }
    if (introCounter) introCounter.textContent = "100";

    window.removeEventListener("scroll", onIntroSkip);
    window.removeEventListener("keydown", onIntroKey);
    introSkip?.removeEventListener("click", onIntroSkip);

    const boot = bootPhoenix();

    if (!introCurtain) {
      revealHeroEntered();
      boot.then((h) => h?.playFromStart?.());
      return;
    }

    if (skip) {
      introCurtain.classList.add("is-skipping");
      revealHeroEntered({ handoff: true });
      boot.then((h) => {
        h?.playFromStart?.();
        h?.triggerBurst?.();
      });
      window.setTimeout(hideIntroLayers, 460);
      return;
    }

    introCurtain.classList.add("is-leaving");

    window.setTimeout(() => {
      revealHeroEntered({ handoff: true });
      boot.then((h) => {
        h?.playFromStart?.();
        h?.triggerBurst?.();
      });
    }, 80);

    window.setTimeout(hideIntroLayers, INTRO_EXIT_MS);
  }

  function onIntroSkip() {
    finishIntro({ skip: true });
  }

  function onIntroKey(e) {
    if (e.key === "Escape") {
      finishIntro({ skip: true });
    }
  }

  if (shouldPlayIntro) {
    document.body.classList.add("intro-active");
    introCurtain.hidden = false;
    introCurtain.style.setProperty("--intro-dur", `${INTRO_HOLD_MS}ms`);
    clearPendingFlag();

    if (introVideo) {
      const isDesktop = typeof window.matchMedia === "function"
        ? window.matchMedia("(min-width: 769px)").matches
        : window.innerWidth > 768;
      const isLight = currentTheme() === "light";
      const videoSrc = isDesktop
        ? (isLight ? (introVideo.dataset.srcLight4k || introVideo.dataset.srcLight) : (introVideo.dataset.srcDark4k || introVideo.dataset.srcDark))
        : (isLight ? introVideo.dataset.srcLight : introVideo.dataset.srcDark);
      const markVideoReady = () => introCurtain.classList.add("is-video-ready");
      if (videoSrc) {
        introVideo.src = videoSrc;
        introVideo.addEventListener("playing", markVideoReady, { once: true });
        introVideo.addEventListener("canplay", markVideoReady, { once: true });
        introVideo.addEventListener("ended", () => finishIntro({ skip: false }), { once: true });
        const playPromise = introVideo.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
      }
    }

    window.requestAnimationFrame(() => {
      if (introDone) return;
      introCurtain.classList.add("is-ready");
      startCounter(INTRO_HOLD_MS - 40);
    });

    window.setTimeout(() => {
      if (!phoenixBooted) bootPhoenix();
    }, 140);

    window.addEventListener("scroll", onIntroSkip, { passive: true, once: true });
    window.addEventListener("keydown", onIntroKey);
    introSkip?.addEventListener("click", onIntroSkip, { once: true });
    introTimer = window.setTimeout(() => finishIntro({ skip: false }), INTRO_HOLD_MS);
  } else {
    revealHeroEntered();
    const schedulePhoenix = () => {
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(() => bootPhoenix(), { timeout: 600 });
      } else {
        window.setTimeout(() => bootPhoenix(), 60);
      }
    };
    if (document.readyState === "complete") schedulePhoenix();
    else window.addEventListener("load", schedulePhoenix, { once: true });
  }

  motionQuery.addEventListener("change", (e) => {
    if (e.matches) {
      root.classList.remove("motion-ready");
      finishIntro({ skip: true });
      if (phoenixHandle && typeof phoenixHandle.dispose === "function") {
        phoenixHandle.dispose();
        phoenixHandle = null;
      }
      if (sceneWrap) sceneWrap.classList.remove("scene-live");
      onReducedMotion?.();
    }
  });
}
