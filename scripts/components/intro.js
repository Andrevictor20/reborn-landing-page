// Intro cinematográfica (~4.9s) + Match-Cut FLIP sem quadrado + handoff para a Fênix WebGL
import { root, motionQuery, isReducedMotion, currentTheme, INTRO_SEEN_KEY } from "../core/env.js";

export function initIntro({ onReducedMotion } = {}) {
  const introBackdrop = document.getElementById("intro-backdrop");
  const introVideoWrap = document.getElementById("intro-video-wrap");
  const introStage = document.getElementById("intro-stage");
  const introVideo = document.getElementById("intro-video");
  const introSkipBtn = document.getElementById("intro-skip");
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
    if (forceIntroReplay) return false;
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
    finishIntro({ skip: true });
  };

  const bootPhoenix = () => {
    if (phoenixBootPromise) return phoenixBootPromise;
    if (phoenixBooted || !sceneCanvas || !sceneWrap) return Promise.resolve(phoenixHandle);
    phoenixBooted = true;
    phoenixBootPromise = (async () => {
      try {
        const { initPhoenix } = await import("./phoenix.js?v=54");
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
        return phoenixHandle;
      } catch {
        setSceneError();
        return null;
      }
    })();
    return phoenixBootPromise;
  };

  function computeIntroFlip() {
    if (!introVideo || !sceneWrap) return null;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const target = sceneWrap.getBoundingClientRect();
    if (!target.width || !target.height) return null;

    const targetCy = target.top + target.height * 0.5;
    if (targetCy > vh * 0.94 || target.bottom < 0) return null;

    const videoAspect = 16 / 9;
    const viewAspect = vw / vh;
    const isContain = window.innerWidth < 768;

    let drawW;
    let drawH;
    let offX;
    let offY;

    if (isContain) {
      if (viewAspect > videoAspect) {
        drawH = vh;
        drawW = vh * videoAspect;
      } else {
        drawW = vw;
        drawH = vw / videoAspect;
      }
      offX = (vw - drawW) * 0.5;
      offY = (vh - drawH) * 0.56;
    } else {
      if (viewAspect > videoAspect) {
        drawW = vw;
        drawH = vw / videoAspect;
      } else {
        drawH = vh;
        drawW = vh * videoAspect;
      }
      offX = (vw - drawW) * 0.5;
      offY = (vh - drawH) * 0.5;
    }

    const fx = offX + drawW * 0.7022;
    const fy = offY + drawH * 0.4632;
    const fSize = drawH * (2560 / 2160);

    const tx = target.left + target.width * 0.5;
    const ty = targetCy;
    const scale = Math.max(0.32, Math.min(1.65, target.width / Math.max(fSize, 1)));

    return { fx, fy, tx, ty, dx: tx - fx, dy: ty - fy, scale };
  }

  const shouldPlayIntro = Boolean(
    introStage && introVideoWrap && introVideo && sceneWrap && !isReducedMotion() && !window.location.hash && !hasSeenIntro()
  );
  let introDone = !shouldPlayIntro;
  let introTimer = 0;
  let introWatchRaf = 0;

  function hideIntroLayers() {
    if (introVideo) introVideo.pause();
    if (introBackdrop) introBackdrop.hidden = true;
    if (introVideoWrap) {
      introVideoWrap.hidden = true;
      introVideoWrap.style.transform = "";
      introVideoWrap.style.transformOrigin = "";
    }
    if (introStage) introStage.hidden = true;
  }

  function revealHeroEntered({ holdScene = false } = {}) {
    document.body.classList.remove("intro-active");
    if (holdScene) document.body.classList.add("intro-handoff");
    else document.body.classList.remove("intro-handoff");
    document.body.classList.add("hero-entered");
  }

  function finishIntro({ skip = false } = {}) {
    if (introDone) return;
    introDone = true;
    markIntroSeen();

    if (introTimer) {
      window.clearTimeout(introTimer);
      introTimer = 0;
    }
    if (introWatchRaf) {
      window.cancelAnimationFrame(introWatchRaf);
      introWatchRaf = 0;
    }
    window.removeEventListener("scroll", onIntroSkip);
    window.removeEventListener("pointerdown", onIntroSkip);
    window.removeEventListener("keydown", onIntroKey);
    if (introSkipBtn) introSkipBtn.removeEventListener("click", onIntroSkip);
    if (introVideo) {
      introVideo.removeEventListener("ended", onIntroEnded);
      introVideo.removeEventListener("loadedmetadata", onIntroMetadata);
    }

    const boot = bootPhoenix();

    if (!introStage || !introVideoWrap) {
      revealHeroEntered({ holdScene: false });
      boot.then((h) => h?.playFromStart?.());
      return;
    }

    const flip = !skip ? computeIntroFlip() : null;

    if (skip || !flip) {
      introBackdrop?.classList.add("is-skipping");
      introVideoWrap.classList.add("is-skipping");
      introStage.classList.add("is-skipping");
      revealHeroEntered({ holdScene: false });
      boot.then((h) => {
        h?.playFromStart?.();
        h?.triggerBurst?.();
      });
      window.setTimeout(hideIntroLayers, 460);
      return;
    }

    introVideoWrap.style.transformOrigin = `${flip.fx.toFixed(1)}px ${flip.fy.toFixed(1)}px`;
    void introVideoWrap.offsetWidth;

    introBackdrop?.classList.add("is-leaving");
    introStage.classList.add("is-leaving");
    introVideoWrap.classList.add("is-leaving");
    introVideoWrap.style.transform = `translate3d(${flip.dx.toFixed(1)}px, ${flip.dy.toFixed(1)}px, 0) scale(${flip.scale.toFixed(4)})`;

    window.setTimeout(() => {
      revealHeroEntered({ holdScene: true });
      boot.then((h) => {
        h?.playFromStart?.();
        h?.triggerBurst?.(flip.tx, flip.ty);
      });
    }, 260);

    window.setTimeout(() => {
      document.body.classList.remove("intro-handoff");
      introVideoWrap.classList.add("is-fading");
    }, 760);

    window.setTimeout(hideIntroLayers, 1380);
  }

  function onIntroEnded() {
    finishIntro({ skip: false });
  }

  function onIntroSkip() {
    finishIntro({ skip: true });
  }

  function onIntroKey(e) {
    if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      finishIntro({ skip: true });
    }
  }

  const INTRO_PLAYBACK_RATE = 1.55;

  function onIntroMetadata() {
    if (!introVideo || !Number.isFinite(introVideo.duration) || introVideo.duration <= 0) return;
    const effectiveDur = introVideo.duration / INTRO_PLAYBACK_RATE;
    if (introStage) introStage.style.setProperty("--intro-dur", `${effectiveDur.toFixed(2)}s`);
    if (introTimer) window.clearTimeout(introTimer);
    introTimer = window.setTimeout(() => finishIntro({ skip: false }), Math.round((effectiveDur + 0.45) * 1000));
  }

  function watchIntroProgress() {
    if (introDone || !introVideo) return;
    if (Number.isFinite(introVideo.duration) && introVideo.duration > 2) {
      if (introVideo.duration - introVideo.currentTime <= 0.85) {
        finishIntro({ skip: false });
        return;
      }
    }
    introWatchRaf = window.requestAnimationFrame(watchIntroProgress);
  }

  if (shouldPlayIntro) {
    document.body.classList.add("intro-active");
    if (introBackdrop) introBackdrop.hidden = false;
    introVideoWrap.hidden = false;
    introStage.hidden = false;

    const introSrc = currentTheme() === "light" ? introVideo.dataset.srcLight : introVideo.dataset.srcDark;
    if (introSrc) {
      introVideo.src = introSrc;
      introVideo.load();
    }
    introVideo.playbackRate = INTRO_PLAYBACK_RATE;
    introVideo.addEventListener("loadedmetadata", onIntroMetadata, { once: true });
    introVideo.addEventListener("ended", onIntroEnded, { once: true });
    introVideo
      .play()
      .then(() => {
        introVideo.playbackRate = INTRO_PLAYBACK_RATE;
        introWatchRaf = window.requestAnimationFrame(watchIntroProgress);
      })
      .catch(() => finishIntro({ skip: true }));

    window.setTimeout(() => {
      if (!phoenixBooted) bootPhoenix();
    }, 240);

    if (introSkipBtn) introSkipBtn.addEventListener("click", onIntroSkip);
    window.addEventListener("scroll", onIntroSkip, { passive: true, once: true });
    window.addEventListener("pointerdown", onIntroSkip, { passive: true, once: true });
    window.addEventListener("keydown", onIntroKey);
    introTimer = window.setTimeout(() => finishIntro({ skip: false }), 3600);
  } else {
    revealHeroEntered({ holdScene: false });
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
