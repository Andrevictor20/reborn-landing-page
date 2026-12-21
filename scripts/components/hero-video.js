// Hero em vídeo full-bleed: voa uma vez, revela a UI em cascata (~5s) e depois repete apenas o batimento de asas
import { currentTheme, isReducedMotion, motionQuery, root } from "../core/env.js";

export const HERO_REVEAL_MS = 5000;
export const HERO_SAFETY_REVEAL_MS = 8000;
export const FOUR_K_MIN_WIDTH = 1920;

export function pickHeroVariant(width = 1280) {
  const w = Number(width) || 0;
  if (w < 768) return "mobile";
  if (w >= FOUR_K_MIN_WIDTH) return "4k";
  return "hd";
}

export function getLoopRange(video) {
  if (!video) return null;
  const start = Number.parseFloat(video.dataset.loopStart);
  const end = Number.parseFloat(video.dataset.loopEnd);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { start, end, duration: end - start };
}

// Mapeia o tempo ao trocar de tema: antes do loop mantém o tempo; dentro do loop preserva a fase da batida de asas
export function mapLoopTime(fromVideo, toVideo, time) {
  const from = getLoopRange(fromVideo);
  const to = getLoopRange(toVideo);
  const safe = Number.isFinite(time) && time > 0 ? time : 0;
  if (!from || !to || safe < from.start) return safe;
  const phase = (safe - from.start) % from.duration;
  return to.start + phase;
}

export function initHeroVideo() {
  const hero = document.getElementById("inicio");
  const darkVideo = document.getElementById("hero-video-dark");
  const lightVideo = document.getElementById("hero-video-light");
  if (!hero || (!darkVideo && !lightVideo)) return null;

  const byTheme = { dark: darkVideo, light: lightVideo };
  let active = byTheme[currentTheme()] || darkVideo || lightVideo;
  let reduced = isReducedMotion();
  let started = false;
  let revealed = false;
  let revealTimer = 0;
  let safetyTimer = 0;
  let loopRaf = 0;
  let resizeTimer = 0;
  let activeLoop = null;
  const companions = new Map();
  const loopActiveMap = new Map();
  const handoffPending = new Set();

  const isPortraitViewport = () => {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    return pickHeroVariant(w) === "mobile" || (w < 1024 && h > w);
  };

  const currentMedia = (video = active) => {
    if (!video) return null;
    return loopActiveMap.get(video) && companions.get(video) ? companions.get(video) : video;
  };

  const stopLoopTicker = () => {
    if (loopRaf) {
      window.cancelAnimationFrame(loopRaf);
      window.clearTimeout(loopRaf);
      loopRaf = 0;
    }
  };

  const loopBackIfNeeded = (video) => {
    if (!video || reduced) return false;
    const range = getLoopRange(video);
    if (!range || video.currentTime < range.end) return false;
    const overshoot = video.currentTime - range.end;
    const target = overshoot < 0.25 ? range.start : range.start + (overshoot % range.duration);
    try {
      video.currentTime = target;
    } catch {
      try {
        video.currentTime = range.start;
      } catch {}
    }
    return true;
  };

  const startLoopTicker = () => {
    if (loopRaf || reduced) return;
    const tick = () => {
      loopRaf = 0;
      if (!active || reduced || active.paused || active.ended || loopActiveMap.get(active)) return;
      const range = getLoopRange(active);
      if (range && active.currentTime >= range.end - 0.035 && handoffToCompanion(active, null, true)) return;
      loopBackIfNeeded(active);
      const remaining = range ? range.end - active.currentTime : 1;
      if (remaining > 0.75) {
        loopRaf = window.setTimeout(tick, Math.min(400, Math.max(120, Math.round((remaining - 0.5) * 1000))));
      } else {
        loopRaf = window.requestAnimationFrame(tick);
      }
    };
    loopRaf = window.requestAnimationFrame(tick);
  };

  const revealUI = () => {
    if (revealed) return;
    revealed = true;
    if (revealTimer) {
      window.clearTimeout(revealTimer);
      revealTimer = 0;
    }
    if (safetyTimer) {
      window.clearTimeout(safetyTimer);
      safetyTimer = 0;
    }
    hero.classList.add("is-revealed");
    root.classList.remove("hero-awaiting");
  };

  const scheduleReveal = () => {
    if (revealed || revealTimer) return;
    revealTimer = window.setTimeout(revealUI, HERO_REVEAL_MS);
  };

  const sourceFor = (video) => {
    if (!video) return "";
    if (isPortraitViewport() && video.dataset.srcMobile) return video.dataset.srcMobile;
    const variant = pickHeroVariant(window.innerWidth || 1280);
    if (variant === "4k" && video.dataset.src4k) return video.dataset.src4k;
    return video.dataset.src || "";
  };

  const loopSourceFor = (video) => {
    if (!video) return "";
    if (isPortraitViewport() && video.dataset.loopSrcMobile) return video.dataset.loopSrcMobile;
    const variant = pickHeroVariant(window.innerWidth || 1280);
    if (variant === "4k" && video.dataset.loopSrc4k) return video.dataset.loopSrc4k;
    return video.dataset.loopSrc || "";
  };

  const hideCompanion = (baseVideo) => {
    const comp = companions.get(baseVideo);
    loopActiveMap.set(baseVideo, false);
    handoffPending.delete(baseVideo);
    if (activeLoop === comp) activeLoop = null;
    if (!comp) return;
    comp.classList.remove("is-visible");
    if (!comp.paused) comp.pause();
  };

  const ensureCompanion = (baseVideo) => {
    if (!baseVideo || companions.has(baseVideo)) return companions.get(baseVideo) || null;
    const url = loopSourceFor(baseVideo);
    if (!url || !baseVideo.parentNode) return null;
    const comp = document.createElement("video");
    const themeCls = baseVideo.classList.contains("hero-video-light") ? "hero-video-light" : "hero-video-dark";
    comp.className = `hero-video hero-video-loop ${themeCls}`;
    comp.loop = true;
    comp.muted = true;
    comp.playsInline = true;
    comp.preload = "auto";
    comp.tabIndex = -1;
    comp.setAttribute("aria-hidden", "true");
    comp.dataset.loadedSrc = url;
    comp.src = url;
    baseVideo.parentNode.insertBefore(comp, baseVideo.nextSibling);
    companions.set(baseVideo, comp);
    comp.load();
    return comp;
  };

  const handoffToCompanion = (baseVideo, seek = null, resume = true, waitForLoad = false) => {
    if (handoffPending.has(baseVideo)) return true;
    const comp = ensureCompanion(baseVideo);
    if (!comp) return false;
    const url = loopSourceFor(baseVideo);
    if (url && comp.dataset.loadedSrc !== url) {
      comp.dataset.loadedSrc = url;
      comp.src = url;
      comp.load();
    }
    const minReady = seek !== null ? 2 : 3;
    const activate = () => {
      handoffPending.delete(baseVideo);
      if (baseVideo !== active || reduced) return;
      loopActiveMap.set(baseVideo, true);
      activeLoop = comp;
      stopLoopTicker();
      comp.classList.add("is-visible");
      baseVideo.classList.remove("is-visible");
      if (!baseVideo.paused) baseVideo.pause();
    };
    const startComp = () => {
      if (baseVideo !== active || reduced) {
        handoffPending.delete(baseVideo);
        return;
      }
      if (seek !== null && Number.isFinite(comp.duration) && comp.duration > 0) {
        try {
          comp.currentTime = Math.min(seek % comp.duration, Math.max(0, comp.duration - 0.04));
        } catch {}
      }
      if (!resume || root.classList.contains("ambient-paused")) {
        activate();
        return;
      }
      const activateOnFrame = () => {
        if (typeof comp.requestVideoFrameCallback === "function") {
          comp.requestVideoFrameCallback(activate);
        } else {
          activate();
        }
      };
      comp.addEventListener("playing", activateOnFrame, { once: true });
      const promise = comp.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          handoffPending.delete(baseVideo);
          comp.removeEventListener("playing", activateOnFrame);
        });
      }
    };
    if (comp.readyState < minReady) {
      if (!waitForLoad) return false;
      handoffPending.add(baseVideo);
      comp.addEventListener(seek !== null ? "loadeddata" : "canplay", startComp, { once: true });
      return true;
    }
    handoffPending.add(baseVideo);
    startComp();
    return true;
  };

  const startVideo = (video, { seek = null, resume = true } = {}) => {
    if (!video || reduced) return;
    hideCompanion(video);
    const range = getLoopRange(video);
    if (seek !== null && range && seek >= range.start && loopSourceFor(video)) {
      const phase = (seek - range.start) % range.duration;
      if (handoffToCompanion(video, phase, resume, true)) {
        started = true;
        revealUI();
        return;
      }
    }
    const url = sourceFor(video);
    if (url && video.dataset.loadedSrc !== url) {
      video.dataset.loadedSrc = url;
      video.preload = "auto";
      video.src = url;
      video.load();
    }
    const kick = () => {
      if (seek !== null && Number.isFinite(video.duration)) {
        try {
          video.currentTime = Math.min(seek, Math.max(0, video.duration - 0.04));
        } catch {}
      }
      video.classList.add("is-visible");
      if (!resume || root.classList.contains("ambient-paused")) {
        stopLoopTicker();
        return;
      }
      const promise = video.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          video.classList.add("is-failed");
          revealUI();
        });
      }
    };
    const minReady = seek !== null ? 2 : 1;
    if (video.readyState >= minReady) kick();
    else video.addEventListener(seek !== null ? "loadeddata" : "loadedmetadata", kick, { once: true });
  };

  const onPlaying = (video) => {
    if (video !== active) return;
    started = true;
    video.classList.add("is-visible");
    scheduleReveal();
    const prepCompanion = () => {
      if (video === active && !reduced) ensureCompanion(video);
    };
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(prepCompanion, { timeout: 2800 });
    } else {
      window.setTimeout(prepCompanion, 1800);
    }
    startLoopTicker();
  };

  const onTimeUpdate = (video) => {
    if (video !== active || loopActiveMap.get(video)) return;
    if (!started) onPlaying(video);
    const range = getLoopRange(video);
    if (range && !reduced && video.currentTime >= range.end - 0.035) {
      // Troca exatamente ao concluir o 1º ciclo para o clipe <video loop> nativo já decodificado em 0s
      if (handoffToCompanion(video, null, true)) return;
    }
    loopBackIfNeeded(video);
    if (video.currentTime * 1000 + 120 >= HERO_REVEAL_MS) revealUI();
  };

  const onEnded = (video) => {
    if (video !== active || loopActiveMap.get(video)) return;
    revealUI();
    const range = getLoopRange(video);
    if (!range || reduced) return;
    if (handoffToCompanion(video, null, true)) return;
    try {
      video.currentTime = range.start;
      const promise = video.play();
      if (promise && typeof promise.catch === "function") promise.catch(() => {});
    } catch {}
  };

  const onError = (video) => {
    if (video !== active) return;
    video.classList.add("is-failed");
    revealUI();
  };

  for (const video of [darkVideo, lightVideo]) {
    if (!video) continue;
    video.addEventListener("playing", () => onPlaying(video));
    video.addEventListener("timeupdate", () => onTimeUpdate(video));
    video.addEventListener("ended", () => onEnded(video));
    video.addEventListener("error", () => onError(video));
  }

  const isMobileViewport = () => pickHeroVariant(window.innerWidth || 1280) === "mobile";

  if (reduced) {
    revealUI();
  } else if (isMobileViewport()) {
    revealUI();
    let mobileStarted = false;
    const startMobileVideo = () => {
      if (mobileStarted || reduced || !active) return;
      mobileStarted = true;
      window.removeEventListener("touchstart", startMobileVideo);
      window.removeEventListener("pointerdown", startMobileVideo);
      window.removeEventListener("scroll", startMobileVideo);
      startVideo(active);
    };
    const queueMobile = () => {
      window.addEventListener("touchstart", startMobileVideo, { once: true, passive: true });
      window.addEventListener("pointerdown", startMobileVideo, { once: true, passive: true });
      window.addEventListener("scroll", startMobileVideo, { once: true, passive: true });
      window.setTimeout(startMobileVideo, 4800);
    };
    if (document.readyState === "complete") queueMobile();
    else if (typeof window.addEventListener === "function") {
      window.addEventListener("load", queueMobile, { once: true });
    }
  } else {
    startVideo(active);
    safetyTimer = window.setTimeout(revealUI, HERO_SAFETY_REVEAL_MS);
  }

  document.addEventListener("reborn:theme", (event) => {
    const theme = event && event.detail && event.detail.theme === "light" ? "light" : "dark";
    const next = byTheme[theme];
    if (!next || next === active) return;
    const prev = active;
    const prevMedia = currentMedia(prev);
    const prevRange = getLoopRange(prev);
    const rawPrevTime = prev && loopActiveMap.get(prev) && prevRange && prevMedia
      ? prevRange.start + (prevMedia.currentTime % prevRange.duration)
      : (prev ? prev.currentTime : 0);
    const prevPlaying = Boolean(prevMedia && started && !prevMedia.paused && !prevMedia.ended);
    active = next;
    if (reduced) return;
    const prevTime = mapLoopTime(prev, next, rawPrevTime);
    stopLoopTicker();
    if (prev) {
      hideCompanion(prev);
      prev.classList.remove("is-visible");
      prev.pause();
    }
    startVideo(next, { seek: started ? prevTime : null, resume: prevPlaying || !started });
  });

  root.addEventListener("reborn:ambient-motion", () => {
    const media = currentMedia(active);
    if (!media || reduced) return;
    if (root.classList.contains("ambient-paused")) {
      stopLoopTicker();
      media.pause();
    } else if (media.dataset.loadedSrc && media.paused && !media.ended) {
      const promise = media.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          media.classList.add("is-failed");
          revealUI();
        });
      }
    }
  });

  document.querySelectorAll("[data-toggle-ambient-motion]").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.setTimeout(() => {
        root.dispatchEvent(new CustomEvent("reborn:ambient-motion"));
      }, 0);
    });
  });

  if (typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", () => {
      reduced = motionQuery.matches;
      if (reduced) {
        stopLoopTicker();
        const media = currentMedia(active);
        if (media) media.pause();
        if (active) active.pause();
        revealUI();
      } else if (!started) {
        startVideo(active);
      }
    });
  }

  const syncViewportVariant = () => {
    if (!active || reduced || !started) return;
    if (loopActiveMap.get(active)) {
      const comp = companions.get(active);
      const nextLoop = loopSourceFor(active);
      if (comp && nextLoop && comp.dataset.loadedSrc !== nextLoop) {
        const curTime = Number.isFinite(comp.currentTime) ? comp.currentTime : 0;
        const shouldResume = !comp.paused && !root.classList.contains("ambient-paused");
        handoffPending.delete(active);
        handoffToCompanion(active, curTime, shouldResume, true);
      }
      return;
    }
    const nextIntro = sourceFor(active);
    if (nextIntro && active.dataset.loadedSrc !== nextIntro) {
      const curTime = Number.isFinite(active.currentTime) ? active.currentTime : 0;
      const shouldResume = !active.paused && !root.classList.contains("ambient-paused");
      startVideo(active, { seek: curTime, resume: shouldResume });
    }
  };

  const scheduleViewportSync = () => {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resizeTimer = 0;
      syncViewportVariant();
    }, 150);
  };

  window.addEventListener("resize", scheduleViewportSync, { passive: true });
  window.addEventListener("orientationchange", scheduleViewportSync, { passive: true });

  return {
    reveal: revealUI,
    get activeVideo() {
      return currentMedia(active);
    },
  };
}
