// Reborn — Ponto de entrada das páginas legais (/privacidade, /termos e versões EN)
import { initMotionClass } from "./core/env.js";
import { initTheme } from "./core/theme.js?v=2";
import { initAnalytics } from "./core/analytics.js";
import { initNavigation } from "./components/navigation.js";
import { initScrollChoreography } from "./components/scroll-choreography.js";
import { initCookieConsent } from "./components/consent.js";
import { initPageTransitions } from "./components/page-transitions.js?v=2";

initMotionClass();
initPageTransitions();
initTheme();
initAnalytics();
initNavigation();
initScrollChoreography();
initCookieConsent();
