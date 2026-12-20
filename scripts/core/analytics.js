// Analytics modular — Google Tag / GA4 (Consent Mode v2) + Vercel Web Analytics (cookieless)
import { isEn } from "./env.js";

const TAG_ID_RE = /^(?:G|GT|GTM)-[A-Z0-9]{4,}$/i;
const CONSENT_KEY = "reborn_cookie_consent_v1";

let configuredTagId = "";
let googleScriptRequested = false;
let vercelLoaded = false;
let trackersBound = false;

function readStoredConsent() {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.analytics === "boolean") return parsed.analytics;
    if (typeof parsed.media === "boolean") return parsed.media;
  } catch {}
  return null;
}

export function getGaMeasurementId() {
  if (typeof document === "undefined") return "";
  const meta = document.querySelector('meta[name="ga-measurement-id"]');
  const id = (meta?.getAttribute("content") || "").trim();
  return TAG_ID_RE.test(id) ? id : "";
}

function ensureGtagStub() {
  if (typeof window === "undefined") return () => {};
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }
  return window.gtag;
}

function buildConsentPayload(granted) {
  const value = granted ? "granted" : "denied";
  return {
    analytics_storage: value,
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  };
}

function loadGoogleTagScript(tagId) {
  if (!tagId || googleScriptRequested || typeof document === "undefined") return;
  const host = window.location?.hostname || "";
  if (!host || host === "localhost" || host === "127.0.0.1" || window.location?.protocol === "file:") {
    return;
  }
  const existing = document.querySelector(`script[data-ga-id="${tagId}"]`);
  if (existing) {
    googleScriptRequested = true;
    configuredTagId = tagId;
    return;
  }

  googleScriptRequested = true;
  configuredTagId = tagId;
  const isGtm = /^GTM-/i.test(tagId);
  const gtag = ensureGtagStub();

  if (isGtm) {
    window.dataLayer.push({
      "gtm.start": Date.now(),
      event: "gtm.js",
    });
  }

  gtag("js", new Date());
  if (!isGtm) {
    gtag("config", tagId, {
      anonymize_ip: true,
      page_language: isEn() ? "en" : "pt-BR",
    });
  }

  const script = document.createElement("script");
  script.async = true;
  script.src = isGtm
    ? `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tagId)}`
    : `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagId)}`;
  script.dataset.gaId = tagId;
  document.head.appendChild(script);
}

function loadVercelAnalytics() {
  if (vercelLoaded || typeof window === "undefined" || typeof document === "undefined") return;
  const host = window.location?.hostname || "";
  const isLocal = !host || host === "localhost" || host === "127.0.0.1" || window.location?.protocol === "file:";
  if (isLocal) return;

  vercelLoaded = true;
  if (typeof window.va !== "function") {
    window.va = function va() {
      (window.vaq = window.vaq || []).push(arguments);
    };
  }

  if (!document.querySelector('script[src="/_vercel/insights/script.js"]')) {
    const script = document.createElement("script");
    script.defer = true;
    script.src = "/_vercel/insights/script.js";
    document.head.appendChild(script);
  }
}

export function applyConsentToAnalytics(analyticsAllowed) {
  const gtag = ensureGtagStub();
  const granted = Boolean(analyticsAllowed);
  gtag("consent", "update", buildConsentPayload(granted));

  const tagId = configuredTagId || getGaMeasurementId();
  if (tagId) {
    loadGoogleTagScript(tagId);
  }
}

export function trackEvent(name, params = {}) {
  if (!name || typeof window === "undefined") return;
  const cleanParams = {};
  for (const [key, val] of Object.entries(params)) {
    if (val === undefined || val === null) continue;
    cleanParams[key] = typeof val === "string" ? val.slice(0, 100) : val;
  }

  try {
    if (typeof window.va === "function") {
      window.va("event", { name, data: cleanParams });
    }
  } catch {}

  try {
    if (typeof window.gtag === "function" && readStoredConsent() === true && configuredTagId) {
      window.gtag("event", name, cleanParams);
    }
  } catch {}
}

function bindAutomaticTrackers() {
  if (trackersBound || typeof document === "undefined") return;
  trackersBound = true;

  document.addEventListener("click", (e) => {
    const target = e.target && typeof e.target.closest === "function" ? e.target : null;
    if (!target) return;

    const langLink = target.closest(".lang-switch a");
    if (langLink) {
      trackEvent("language_switch", {
        target_lang: langLink.getAttribute("lang") || "",
        from_path: window.location?.pathname || "/",
      });
      return;
    }

    const themeBtn = target.closest("[data-theme-toggle]");
    if (themeBtn) {
      const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      trackEvent("theme_toggle", { next_theme: nextTheme });
      return;
    }

    const link = target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href") || "";

    if (href.startsWith("http://") || href.startsWith("https://")) {
      try {
        const parsed = new URL(href);
        if (parsed.origin !== window.location?.origin) {
          trackEvent("outbound_click", {
            host: parsed.hostname,
            path: parsed.pathname.slice(0, 80),
          });
          return;
        }
      } catch {}
    }

    if (
      link.classList.contains("btn-primary") ||
      link.classList.contains("header-cta") ||
      link.classList.contains("mobile-cta") ||
      link.classList.contains("cta")
    ) {
      trackEvent("cta_click", {
        href: href.slice(0, 80),
        location: window.location?.pathname || "/",
      });
    }
  });

  window.addEventListener("reborn:consent-change", (e) => {
    const analyticsAllowed = Boolean(e?.detail?.analytics);
    applyConsentToAnalytics(analyticsAllowed);
    trackEvent("consent_update", {
      choice: analyticsAllowed ? "all" : "essential",
    });
  });
}

export function initAnalytics() {
  const gtag = ensureGtagStub();
  const initialGranted = readStoredConsent() === true;
  gtag("consent", "default", {
    ...buildConsentPayload(initialGranted),
    wait_for_update: 500,
  });

  loadVercelAnalytics();

  const tagId = getGaMeasurementId();
  if (tagId) {
    if (document.readyState === "loading" && typeof window.addEventListener === "function") {
      window.addEventListener(
        "load",
        () => {
          if (typeof window.requestIdleCallback === "function") {
            window.requestIdleCallback(() => loadGoogleTagScript(tagId), { timeout: 2500 });
          } else {
            loadGoogleTagScript(tagId);
          }
        },
        { once: true }
      );
    } else {
      loadGoogleTagScript(tagId);
    }
  }

  bindAutomaticTrackers();
}
