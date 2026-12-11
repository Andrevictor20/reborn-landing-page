// Reborn — Ponto de entrada modular (ES Modules nativos)
import { initMotionClass } from "./core/env.js";
import { initTheme } from "./core/theme.js?v=2";
import { initAnalytics } from "./core/analytics.js";
import { initNavigation } from "./components/navigation.js";
import { initSpotlight } from "./components/spotlight.js";
import { initSupporters } from "./components/supporters.js";
import { initCustomCursor } from "./components/custom-cursor.js";
import { initStats } from "./components/stats.js";
import { initProjects } from "./components/projects.js";
import { initTeam } from "./components/team.js?v=89";
import { initTimeline } from "./components/timeline.js";
import { initScrollChoreography } from "./components/scroll-choreography.js";
import { initStageTransitions } from "./components/stage.js";
import { initIntro } from "./components/intro.js?v=86";
import { initCookieConsent } from "./components/consent.js";
import { initContact } from "./components/contact.js";
import { initSkeletons } from "./components/skeleton.js";
import { initPageTransitions } from "./components/page-transitions.js?v=2";

initMotionClass();
initPageTransitions();
initSkeletons();
initTheme();
initAnalytics();
initNavigation();
initSpotlight();
initSupporters();
initCustomCursor();
initStats();
initProjects();
initTeam();
initTimeline();

const { updateScrollMetrics, setPhoenixHandle } = initScrollChoreography();
const stageHandle = initStageTransitions();
initIntro({
  onReducedMotion: updateScrollMetrics,
  onPhoenixReady(handle) {
    setPhoenixHandle(handle);
    stageHandle?.setPhoenixHandle?.(handle);
  },
});
initCookieConsent();
initContact();
