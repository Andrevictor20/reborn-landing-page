// Consentimento de Cookies & Privacidade (LGPD) — compartilhado entre Home e Blog
const CONSENT_KEY = "reborn_cookie_consent_v1";

export function getCookieConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.media === "boolean") return parsed;
  } catch {}
  return null;
}

export function hasExternalMediaConsent() {
  const consent = getCookieConsent();
  // Se ainda não rejeitou explicitamente, permite apenas se aceitou ou padrão não-bloqueante:
  // quando o usuário escolhe "Apenas essenciais", media === false bloqueia iframes externos.
  return consent ? consent.media !== false : true;
}

function saveConsent(mediaAllowed) {
  const payload = {
    essential: true,
    media: Boolean(mediaAllowed),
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

  banner = document.createElement("aside");
  banner.id = "cookie-banner";
  banner.className = "cookie-banner";
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-live", "polite");
  banner.setAttribute("aria-label", "Preferências de cookies e privacidade");
  banner.hidden = true;

  banner.innerHTML = `
    <div class="cookie-banner-copy">
      <span class="cookie-banner-eyebrow">PRIVACIDADE &amp; COOKIES · LGPD</span>
      <p>
        Usamos armazenamento local <strong>essencial</strong> para salvar sua preferência de tema e
        <strong>mídias externas</strong> (Instagram e YouTube nos artigos do blog). Nenhum dado é vendido ou usado para anúncios.
      </p>
    </div>
    <div class="cookie-banner-actions">
      <button type="button" class="btn-quiet cookie-btn-essential" data-consent-action="essential">Apenas essenciais</button>
      <button type="button" class="btn-primary cookie-btn-accept" data-consent-action="all">Aceitar tudo</button>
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
