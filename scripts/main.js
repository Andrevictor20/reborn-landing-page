// Reborn — Ponto de entrada modular (ES Modules nativos)
import { initMotionClass } from "./core/env.js";
import { initTheme } from "./core/theme.js?v=2";
import { initNavigation } from "./components/navigation.js?v=2";
import { initScrollChoreography } from "./components/scroll-choreography.js";
import { initStageTransitions } from "./components/stage.js";
import { initHeroVideo } from "./components/hero-video.js?v=8";

initMotionClass();
initTheme();
initNavigation();

initScrollChoreography();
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
      import("./components/supporters.js").then((m) => m.initSupporters()),
      import("./components/stats.js").then((m) => m.initStats()),
      import("./components/continuity-flow.js").then((m) => m.initContinuityFlow()),
      import("./components/projects.js?v=100").then((m) => m.initProjects()),
      import("./components/team.js?v=91").then((m) => m.initTeam()),
      import("./components/timeline.js?v=100").then((m) => m.initTimeline()),
      import("./components/continuity-lab.js?v=8").then((m) => m.initContinuityLab()),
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

  // Adia analytics (GA4/GTM) para primeira interação ou idle tardio (reduz TBT sem perder sessões)
  let analyticsStarted = false;
  const startAnalytics = () => {
    if (analyticsStarted) return;
    analyticsStarted = true;
    ["pointerdown", "scroll", "keydown", "touchstart"].forEach((ev) =>
      window.removeEventListener(ev, startAnalytics)
    );
    import("./core/analytics.js").then((m) => m.initAnalytics()).catch(() => {});
  };
  ["pointerdown", "scroll", "keydown", "touchstart"].forEach((ev) =>
    window.addEventListener(ev, startAnalytics, { once: true, passive: true })
  );
  window.setTimeout(startAnalytics, 4500);
};

if (document.readyState === "complete") bootDeferred();
else window.addEventListener("load", bootDeferred, { once: true });
