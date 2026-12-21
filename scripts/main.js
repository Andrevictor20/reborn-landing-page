// Reborn — Ponto de entrada modular (ES Modules nativos)
import { initMotionClass } from "./core/env.js";
import { initTheme } from "./core/theme.js?v=2";
import { initNavigation } from "./components/navigation.js";
import { initScrollChoreography } from "./components/scroll-choreography.js";
import { initStageTransitions } from "./components/stage.js";
import { initHeroVideo } from "./components/hero-video.js?v=8";

initMotionClass();
initTheme();
initNavigation();

const isMobileBoot = (window.innerWidth || 0) < 768;
if (isMobileBoot) {
  let mobileScrollStarted = false;
  const startMobileScroll = () => {
    if (mobileScrollStarted) return;
    mobileScrollStarted = true;
    window.removeEventListener("touchstart", startMobileScroll);
    window.removeEventListener("scroll", startMobileScroll);
    initScrollChoreography();
  };
  const queueMobileScroll = () => {
    window.addEventListener("touchstart", startMobileScroll, { once: true, passive: true });
    window.addEventListener("scroll", startMobileScroll, { once: true, passive: true });
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(startMobileScroll, { timeout: 3500 });
    } else {
      window.setTimeout(startMobileScroll, 1500);
    }
  };
  if (document.readyState === "complete") queueMobileScroll();
  else window.addEventListener("load", queueMobileScroll, { once: true });
} else {
  initScrollChoreography();
}
initStageTransitions();
initHeroVideo();

const scheduleIdle = typeof window.requestIdleCallback === "function"
  ? (cb) => window.requestIdleCallback(cb, { timeout: 2200 })
  : (cb) => window.setTimeout(cb, 260);

const bootDeferred = () => {
  scheduleIdle(() => {
    const hasFinePointer = Boolean(
      window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches
    );
    const jobs = [
      import("./components/page-transitions.js?v=2").then((m) => m.initPageTransitions()),
      import("./components/skeleton.js").then((m) => m.initSkeletons()),
      import("./core/analytics.js").then((m) => m.initAnalytics()),
      import("./components/supporters.js").then((m) => m.initSupporters()),
      import("./components/stats.js").then((m) => m.initStats()),
      import("./components/projects.js").then((m) => m.initProjects()),
      import("./components/team.js?v=89").then((m) => m.initTeam()),
      import("./components/timeline.js").then((m) => m.initTimeline()),
      import("./components/consent.js").then((m) => m.initCookieConsent()),
      import("./components/contact.js").then((m) => m.initContact()),
    ];
    if (hasFinePointer) {
      jobs.push(
        import("./components/spotlight.js").then((m) => m.initSpotlight()),
        import("./components/custom-cursor.js").then((m) => m.initCustomCursor())
      );
    }
    Promise.all(jobs).catch(() => {});
  });
};

if (document.readyState === "complete") bootDeferred();
else window.addEventListener("load", bootDeferred, { once: true });
