// Reborn — Ponto de entrada modular (ES Modules nativos)
import { initMotionClass } from "./core/env.js";
import { initTheme } from "./core/theme.js?v=2";
import { initNavigation } from "./components/navigation.js";
import { initScrollChoreography } from "./components/scroll-choreography.js";
import { initStageTransitions } from "./components/stage.js";
import { initIntro } from "./components/intro.js?v=86";

initMotionClass();
initTheme();
initNavigation();

const { updateScrollMetrics, setPhoenixHandle } = initScrollChoreography();
const stageHandle = initStageTransitions();
initIntro({
  onReducedMotion: updateScrollMetrics,
  onPhoenixReady(handle) {
    setPhoenixHandle(handle);
    stageHandle?.setPhoenixHandle?.(handle);
  },
});

const scheduleIdle = typeof window.requestIdleCallback === "function"
  ? (cb) => window.requestIdleCallback(cb, { timeout: 1200 })
  : (cb) => window.setTimeout(cb, 120);

scheduleIdle(() => {
  Promise.all([
    import("./components/page-transitions.js?v=2").then((m) => m.initPageTransitions()),
    import("./components/skeleton.js").then((m) => m.initSkeletons()),
    import("./core/analytics.js").then((m) => m.initAnalytics()),
    import("./components/spotlight.js").then((m) => m.initSpotlight()),
    import("./components/supporters.js").then((m) => m.initSupporters()),
    import("./components/custom-cursor.js").then((m) => m.initCustomCursor()),
    import("./components/stats.js").then((m) => m.initStats()),
    import("./components/projects.js").then((m) => m.initProjects()),
    import("./components/team.js?v=89").then((m) => m.initTeam()),
    import("./components/timeline.js").then((m) => m.initTimeline()),
    import("./components/consent.js").then((m) => m.initCookieConsent()),
    import("./components/contact.js").then((m) => m.initContact()),
  ]).catch(() => {});
});
