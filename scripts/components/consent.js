// Consentimento de Cookies & Privacidade (LGPD) — compartilhado entre Home, Blog e Páginas Legais
import { isEn } from "../core/env.js";

const CONSENT_KEY = "reborn_cookie_consent_v1";

export function getCookieConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof parsed.media === "boolean") {
      return {
        essential: true,
        analytics: typeof parsed.analytics === "boolean" ? parsed.analytics : parsed.media,
        media: parsed.media,
        updatedAt: parsed.updatedAt || "",
      };
    }
  } catch {}
  return null;
}

export function hasAnalyticsConsent() {
  const consent = getCookieConsent();
  return Boolean(consent && consent.analytics === true);
}

export function hasExternalMediaConsent() {
  const consent = getCookieConsent();
  // Se ainda não rejeitou explicitamente, permite apenas se aceitou ou padrão não-bloqueante:
  // quando o usuário escolhe "Apenas essenciais", media === false bloqueia iframes externos.
  return consent ? consent.media !== false : true;
}

function saveConsent(allAllowed) {
  const allowed = Boolean(allAllowed);
  const payload = {
    essential: true,
    analytics: allowed,
    media: allowed,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(payload));
  } catch {}
  window.dispatchEvent(new CustomEvent("reborn:consent-change", { detail: payload }));
  return payload;
}

function createBannerElement() {
  let banner = document.getElementById("cookie-banner");
  if (banner) return banner;

  const en = isEn();
  banner = document.createElement("aside");
  banner.id = "cookie-banner";
  banner.className = "cookie-banner";
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-live", "polite");
  banner.setAttribute("aria-label", en ? "Cookie and privacy preferences" : "Preferências de cookies e privacidade");
  banner.hidden = true;

  banner.innerHTML = en
    ? `
    <div class="cookie-banner-copy">
      <p>
        We use essential storage (such as theme) and, with your permission, analytics cookies (Google Analytics) and embedded blog videos.
        <a class="cookie-banner-link" href="/en/privacy">Privacy Policy</a>.
      </p>
    </div>
    <div class="cookie-banner-actions">
      <button type="button" class="btn-quiet cookie-btn-essential" data-consent-action="essential">Essential only</button>
      <button type="button" class="btn-primary cookie-btn-accept" data-consent-action="all">Accept</button>
    </div>
  `
    : `
    <div class="cookie-banner-copy">
      <p>
        Usamos armazenamento essencial (como tema) e, com sua permissão, cookies de métricas (Google Analytics) e vídeos incorporados no blog.
        <a class="cookie-banner-link" href="/privacidade">Política de Privacidade</a>.
      </p>
    </div>
    <div class="cookie-banner-actions">
      <button type="button" class="btn-quiet cookie-btn-essential" data-consent-action="essential">Apenas essenciais</button>
      <button type="button" class="btn-primary cookie-btn-accept" data-consent-action="all">Aceitar</button>
    </div>
  `;

  document.body.appendChild(banner);
  return banner;
}

export function initCookieConsent() {
  const banner = createBannerElement();
  const existing = getCookieConsent();

  const hide = () => {
    banner.hidden = true;
  };
  const show = () => {
    banner.hidden = false;
  };

  // Na Home, o banner só aparece depois que a intro termina (ou é pulada).
  const introRunning = () =>
    document.body.classList.contains("intro-active") || document.body.classList.contains("intro-handoff");

  const showAfterIntro = () => {
    if (!introRunning()) {
      window.setTimeout(show, 900);
      return;
    }
    const observer = new MutationObserver(() => {
      if (introRunning()) return;
      observer.disconnect();
      window.setTimeout(show, 900);
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  };

  if (!existing) {
    showAfterIntro();
  }

  banner.querySelector('[data-consent-action="all"]')?.addEventListener("click", () => {
    saveConsent(true);
    hide();
  });

  banner.querySelector('[data-consent-action="essential"]')?.addEventListener("click", () => {
    saveConsent(false);
    hide();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !banner.hidden) {
      hide();
    }
  });

  document.querySelectorAll("[data-open-cookie-settings]").forEach((btn) => {
    btn.addEventListener("click", () => {
      show();
      banner.querySelector('[data-consent-action="all"]')?.focus();
    });
  });

  return {
    acceptMedia: () => {
      saveConsent(true);
      hide();
    },
  };
}
