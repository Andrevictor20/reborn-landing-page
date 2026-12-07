// Reborn — Ponto de entrada modular (ES Modules nativos)
import { initMotionClass } from "./core/env.js";
import { initTheme } from "./core/theme.js";
import { initAnalytics } from "./core/analytics.js";
import { initNavigation } from "./components/navigation.js";
import { initSpotlight } from "./components/spotlight.js";
import { initStats } from "./components/stats.js";
import { initProjects } from "./components/projects.js";
import { initTeam } from "./components/team.js?v=89";
import { initTimeline } from "./components/timeline.js";
import { initScrollChoreography } from "./components/scroll-choreography.js";
import { initIntro } from "./components/intro.js?v=86";
import { initCookieConsent } from "./components/consent.js";
import { initContact } from "./components/contact.js";
import { initSkeletons } from "./components/skeleton.js";

initMotionClass();
initSkeletons();
initTheme();
initAnalytics();
initNavigation();
initSpotlight();
initStats();
initProjects();
initTeam();
initTimeline();

const { updateScrollMetrics, setPhoenixHandle } = initScrollChoreography();
initIntro({
  onReducedMotion: updateScrollMetrics,
  onPhoenixReady: setPhoenixHandle,
});
initCookieConsent();
initContact();
