// Reborn — Ponto de entrada modular (ES Modules nativos)
import { initMotionClass } from "./core/env.js";
import { initTheme } from "./core/theme.js";
import { initAnalytics } from "./core/analytics.js";
import { initNavigation } from "./components/navigation.js";
import { initSpotlight } from "./components/spotlight.js";
import { initProjects } from "./components/projects.js";
import { initTeam } from "./components/team.js";
import { initTimeline } from "./components/timeline.js";
import { initScrollChoreography } from "./components/scroll-choreography.js";
import { initIntro } from "./components/intro.js";
import { initCookieConsent } from "./components/consent.js";
import { initContact } from "./components/contact.js";
import { initSkeletons } from "./components/skeleton.js";

initMotionClass();
initSkeletons();
initTheme();
initAnalytics();
initNavigation();
initSpotlight();
initProjects();
initTeam();
initTimeline();

const { updateScrollMetrics } = initScrollChoreography();
initIntro({ onReducedMotion: updateScrollMetrics });
initCookieConsent();
initContact();
