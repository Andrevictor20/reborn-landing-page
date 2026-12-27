import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function setupBrowserMock({ host = "rebornslz.vercel.app", protocol = "https:", lang = "pt-BR", gaId = "" } = {}) {
  const storage = new Map();
  const listeners = new Map();
  const appendedHead = [];
  const appendedBody = [];
  const dispatchedEvents = [];

  const makeEl = (tag) => {
    const attrs = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      id: "",
      className: "",
      hidden: false,
      innerHTML: "",
      dataset: {},
      attributes: attrs,
      setAttribute(k, v) {
        attrs.set(k, String(v));
      },
      getAttribute(k) {
        return attrs.has(k) ? attrs.get(k) : null;
      },
      querySelector(sel) {
        if (sel === '[data-consent-action="all"]') return makeEl("button");
        if (sel === '[data-consent-action="essential"]') return makeEl("button");
        return null;
      },
      addEventListener(type, fn) {
        const list = listeners.get(type) || [];
        list.push(fn);
        listeners.set(type, list);
      },
      focus() {},
    };
    return el;
  };

  const metaEl = makeEl("meta");
  metaEl.setAttribute("name", "ga-measurement-id");
  metaEl.setAttribute("content", gaId);

  globalThis.localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
  };

  globalThis.CustomEvent = class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  };

  globalThis.document = {
    documentElement: { lang, dataset: { theme: "dark" }, classList: { add() {} } },
    body: {
      classList: { contains: () => false },
      appendChild: (el) => appendedBody.push(el),
    },
    head: {
      appendChild: (el) => appendedHead.push(el),
    },
    createElement: (tag) => makeEl(tag),
    getElementById: () => null,
    querySelector: (sel) => {
      if (sel === 'meta[name="ga-measurement-id"]') return metaEl;
      return null;
    },
    querySelectorAll: () => [],
    addEventListener(type, fn) {
      const list = listeners.get(type) || [];
      list.push(fn);
      listeners.set(type, list);
    },
  };

  globalThis.window = {
    localStorage: globalThis.localStorage,
    location: { hostname: host, protocol, origin: `${protocol}//${host}`, pathname: "/" },
    matchMedia: () => ({ matches: false }),
    setTimeout: () => 1,
    addEventListener(type, fn) {
      const list = listeners.get(`win:${type}`) || [];
      list.push(fn);
      listeners.set(`win:${type}`, list);
    },
    dispatchEvent(evt) {
      dispatchedEvents.push(evt);
      for (const fn of listeners.get(`win:${evt.type}`) || []) {
        fn(evt);
      }
      return true;
    },
  };

  return { storage, appendedHead, appendedBody, dispatchedEvents, metaEl };
}

test("vercel.json possui CSP válida para GA4 e Vercel Analytics e cache das páginas legais", () => {
  const cfg = JSON.parse(read("vercel.json"));
  const cspHeaders = cfg.headers.filter((h) =>
    h.headers.some((item) => item.key === "Content-Security-Policy")
  );
  assert.equal(cspHeaders.length, 3);

  for (const rule of cspHeaders) {
    const csp = rule.headers.find((item) => item.key === "Content-Security-Policy").value;
    assert.match(csp, /default-src 'self';/);
    assert.match(csp, /script-src[^;]*https:\/\/www\.googletagmanager\.com/);
    assert.match(csp, /script-src[^;]*https:\/\/va\.vercel-scripts\.com/);
    assert.match(csp, /connect-src[^;]*https:\/\/vitals\.vercel-insights\.com/);
    assert.match(csp, /connect-src[^;]*https:\/\/\*\.google-analytics\.com/);
    assert.match(csp, /object-src 'none'/);
    assert.match(csp, /frame-ancestors 'none'/);
  }

  for (const route of ["/privacidade", "/en/privacy", "/termos", "/en/terms"]) {
    assert.ok(
      cfg.headers.some((h) => h.source === route),
      `Faltou regra de Cache-Control para ${route}`
    );
  }
});

test("páginas legais PT/EN existem, apontam para CSS bundle e possuem hreflang", () => {
  const legalFiles = [
    { file: "privacidade/index.html", canonical: "https://rebornslz.vercel.app/privacidade", lang: "pt-BR" },
    { file: "en/privacy/index.html", canonical: "https://rebornslz.vercel.app/en/privacy", lang: "en" },
    { file: "termos/index.html", canonical: "https://rebornslz.vercel.app/termos", lang: "pt-BR" },
    { file: "en/terms/index.html", canonical: "https://rebornslz.vercel.app/en/terms", lang: "en" },
  ];

  for (const item of legalFiles) {
    const html = read(item.file);
    assert.match(html, new RegExp(`<html lang="${item.lang}"`));
    assert.match(html, new RegExp(`<link rel="canonical" href="${item.canonical}">`));
    assert.match(html, /href="\/styles\/bundle\.min\.css\?v=[a-f0-9]{8}"/);
    assert.match(html, /src="\/scripts\/legal\.js\?v=84"/);
    assert.match(html, /data-open-cookie-settings/);
    assert.match(html, /reborniemaslz@gmail\.com/);
  }
});

test("Home, Blog e Sitemap incluem links de Política de Privacidade e Termos de Uso", () => {
  const indexPt = read("index.html");
  assert.match(indexPt, /href="\/privacidade"/);
  assert.match(indexPt, /href="\/termos"/);
  assert.match(indexPt, /meta name="ga-measurement-id" content="G-71YMRJ5PK3"/);

  const indexEn = read("en/index.html");
  assert.match(indexEn, /href="\/en\/privacy"/);
  assert.match(indexEn, /href="\/en\/terms"/);
  assert.match(indexEn, /meta name="ga-measurement-id" content="G-71YMRJ5PK3"/);

  const blogPt = read("blog/index.html");
  assert.match(blogPt, /href="\/privacidade"/);
  assert.match(blogPt, /href="\/termos"/);

  const blogEn = read("en/blog/index.html");
  assert.match(blogEn, /href="\/en\/privacy"/);
  assert.match(blogEn, /href="\/en\/terms"/);

  const sitemap = read("sitemap.xml");
  for (const url of [
    "https://rebornslz.vercel.app/privacidade",
    "https://rebornslz.vercel.app/en/privacy",
    "https://rebornslz.vercel.app/termos",
    "https://rebornslz.vercel.app/en/terms",
  ]) {
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), `Sitemap sem ${url}`);
  }
});

test("bundle.min.css contém estilos legais, banner de consentimento, ignição do rodapé e fix do menu mobile", () => {
  const css = read("styles/bundle.min.css");
  assert.match(css, /\.legal-hero\{/);
  assert.match(css, /\.legal-table\{/);
  assert.match(css, /\.cookie-banner-link\{/);
  assert.match(css, /\.footer-legal-link\{/);
  assert.match(css, /--footer-reveal/);
  assert.match(css, /\.mobile-menu\s*>\s*nav\{/);
  assert.equal(css.includes(".mobile-lang-switch"), false);
  assert.equal(css.includes(".telemetry-thread"), false);
});

test("Home PT/EN possuem atmosfera fixa contínua, hash CSS dinâmico e zero fio condutor SVG", () => {
  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.match(html, /boot\.js\?v=90/);
    assert.match(html, /bundle(?:-home)?\.min\.css\?v=[a-f0-9]{8}/);
    assert.match(html, /scripts\/main\.js\?v=99/);
    assert.match(html, /class="hero-backdrop"/);
    assert.equal(html.includes("hero-ashes"), false, `${file} não deve manter o canvas de cinzas`);
    assert.equal(html.includes("mobile-lang-switch"), false);
    assert.equal(html.includes("telemetry-thread"), false);
    assert.equal(html.includes("data-thread-anchor"), false);
  }
});

test("analytics e consentimento seguem LGPD opt-in e não carregam gtag sem ID válido", async () => {
  const env = setupBrowserMock({ host: "rebornslz.vercel.app", gaId: "" });
  const consentMod = await import(`../scripts/components/consent.js?t=${Date.now()}`);
  const analyticsMod = await import(`../scripts/core/analytics.js?t=${Date.now()}`);

  assert.equal(consentMod.hasAnalyticsConsent(), false);
  analyticsMod.initAnalytics();

  // Vercel Web Analytics carregado em produção HTTPS; GA4 NÃO deve ser injetado com ID vazio
  assert.ok(env.appendedHead.some((el) => el.src === "/_vercel/insights/script.js"));
  assert.equal(env.appendedHead.some((el) => String(el.src || "").includes("googletagmanager.com")), false);

  // Consent Mode default começa denied
  const consentDefault = globalThis.window.dataLayer.find(
    (args) => args[0] === "consent" && args[1] === "default"
  );
  assert.equal(consentDefault[2].analytics_storage, "denied");
});

test("analytics injeta gtm.js com Consent Mode v2 (denied padrão -> granted no aceite)", async () => {
  const env = setupBrowserMock({ host: "rebornslz.vercel.app", gaId: "GTM-TMN2KM7L" });
  const analyticsMod = await import(`../scripts/core/analytics.js?t=${Date.now() + 1}`);

  analyticsMod.initAnalytics();

  const gtmScript = env.appendedHead.find((el) =>
    String(el.src || "").includes("https://www.googletagmanager.com/gtm.js?id=GTM-TMN2KM7L")
  );
  assert.ok(gtmScript, "Deveria carregar gtm.js com GTM-TMN2KM7L");

  const defaultIdx = globalThis.window.dataLayer.findIndex(
    (entry) => entry[0] === "consent" && entry[1] === "default"
  );
  const gtmStartIdx = globalThis.window.dataLayer.findIndex(
    (entry) => entry && entry.event === "gtm.js"
  );
  assert.ok(defaultIdx !== -1 && gtmStartIdx !== -1 && defaultIdx < gtmStartIdx);
  assert.equal(globalThis.window.dataLayer[defaultIdx][2].analytics_storage, "denied");

  env.storage.set(
    "reborn_cookie_consent_v1",
    JSON.stringify({ essential: true, analytics: true, media: true })
  );
  globalThis.window.dispatchEvent(
    new globalThis.CustomEvent("reborn:consent-change", { detail: { analytics: true, media: true } })
  );

  const consentUpdate = globalThis.window.dataLayer.find(
    (entry) => entry[0] === "consent" && entry[1] === "update"
  );
  assert.equal(consentUpdate[2].analytics_storage, "granted");
});

test("analytics suporta ID G- de GA4 via gtag/js", async () => {
  const env = setupBrowserMock({ host: "rebornslz.vercel.app", gaId: "G-TEST123456" });
  const analyticsMod = await import(`../scripts/core/analytics.js?t=${Date.now() + 2}`);

  analyticsMod.initAnalytics();

  const gaScript = env.appendedHead.find((el) =>
    String(el.src || "").includes("https://www.googletagmanager.com/gtag/js?id=G-TEST123456")
  );
  assert.ok(gaScript, "Deveria carregar gtag/js com ID G-");
});

test("transições cinematográficas contínuas e modern web design estão sincronizados em PT/EN e bundle.min.css", () => {
  const css = read("styles/bundle.min.css");
  assert.match(css, /@layer reset,base,components,utilities;/);
  assert.match(css, /\.cinema-atmosphere\{/);
  assert.match(css, /animation-timeline:view\(block\)/);
  assert.match(css, /animation-timeline:scroll\(root\)/);
  assert.match(css, /in oklab/);
  assert.equal(css.includes("in srgb"), false, "bundle.min.css não deve usar color-mix/gradientes in srgb");
  assert.match(css, /--reb-on-action:/);
  assert.match(css, /forced-colors:active/);
  assert.equal(css.includes(".hero-scroll-cue"), false, "Rótulo solto 'Explorar' não deve existir na Hero");
  assert.match(css, /\.hero-video\{/);
  assert.match(css, /\.wordmark-char-mask/);
  assert.match(css, /--reb-chapter-warm:/);
  assert.equal(css.includes("--reb-chapter-cool"), false, "Não deve introduzir azul destoante na paleta quente");
  assert.equal(css.includes("--reb-accent-cool"), false, "Não deve introduzir azul destoante na paleta quente");
  assert.match(css, /\.footer-motion-toggle\{/);
  assert.equal(css.includes("sdaStageDepth"), false, "SDA antigo de entrada deve ser removido (single-owner)");
  assert.match(css, /@view-transition/);
  assert.match(css, /\.reveal-word-mask/);
  assert.equal(css.includes("sdaHeadlineCurtain"), false, "h2 não deve disputar scroll-driven clip-path com reveal");
  assert.match(css, /sdaBridgeSweep/);

  const scrollJs = read("scripts/components/scroll-choreography.js");
  assert.equal(scrollJs.includes("obs.unobserve"), false, "Reveals devem continuar bidirecionais ao subir e descer");
  assert.match(scrollJs, /--scroll-vel/);

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.match(html, /<div class="cinema-atmosphere" aria-hidden="true"><\/div>/);
    assert.match(html, /data-rail="contato"/);
    assert.match(html, /data-chapter="02"/);
    assert.equal(html.includes("hero-scroll-cue"), false, `${file} não deve manter .hero-scroll-cue`);
    assert.match(html, /class="bridge-label"/);
    assert.match(html, /data-toggle-ambient-motion/);
    assert.equal(html.includes("team-blueprint-stage"), false, `${file} não deve manter robô CAD na equipe`);
    assert.equal(html.includes("robot-blueprint-svg"), false, `${file} não deve manter SVG do robô CAD`);
    assert.match(html, /id="team-subsystem-panel"/);
    assert.equal(html.includes("team-full-directory"), false, `${file} não deve conter diretório antigo`);
    assert.equal(html.includes("team-directory-toggle"), false, `${file} não deve conter botão Ver todos os 12`);
    assert.equal(html.includes("FOTO · EM BREVE"), false, `${file} não deve conter etiqueta FOTO · EM BREVE`);
    assert.equal(html.includes("PHOTO · SOON"), false, `${file} não deve conter etiqueta PHOTO · SOON`);
    assert.equal(html.includes("bp-hotspot"), false, `${file} não deve manter hotspots do robô`);
    assert.equal(html.includes("team-op-chips"), false, `${file} não deve manter tags dos membros`);
    assert.match(html, /class="team-op-portrait"/);
    assert.match(html, /id="team-filter-indicator"/);
    assert.match(html, /data-contact-preset="patrocinio"/);
    assert.match(html, /data-stat-value="1"/);
    assert.equal(html.includes("team-blade "), false, `${file} não deve manter lâminas inclinadas legadas`);
    assert.equal(html.includes("team-filmstrip-runway"), false, `${file} não deve manter filmstrip legado`);
    assert.match(html, /<section id="blog"[\s\S]{0,220}data-reveal="head"/);
  }
});

test("Lenis self-hosted, Equipe Proposta 2 (Blueprint Interativo de Subsistemas), GPU 0-repaint e zero reflow em scroll", () => {
  const lenisSrc = read("scripts/vendor/lenis.mjs");
  assert.match(lenisSrc, /export\s*\{\s*Lenis as default\s*\}/);
  assert.equal(lenisSrc.includes("sourceMappingURL"), false);

  const scrollJs = read("scripts/components/scroll-choreography.js");
  assert.match(scrollJs, /import Lenis from "\.\.\/vendor\/lenis\.mjs"/);
  assert.match(scrollJs, /lenis\.on\("scroll"/);
  assert.match(scrollJs, /reborn:select-project/);
  assert.match(scrollJs, /reborn:select-contact-topic/);
  assert.match(scrollJs, /atmoEl\.style\.setProperty\("--atmo-tx"/);
  assert.equal(scrollJs.includes('root.style.setProperty("--atmo-x"'), false, "Não deve forçar Recalculate Style no :root");

  const teamJs = read("scripts/components/team.js");
  assert.match(teamJs, /SUBSYSTEM_ORDER/);
  assert.equal(teamJs.includes("team-blueprint-stage"), false);
  assert.equal(teamJs.includes("cadZones"), false);
  assert.equal(teamJs.includes("team-directory-toggle"), false);
  assert.match(teamJs, /selectSubsystem/);

  const projectsJs = read("scripts/components/projects.js");
  const projSyncBody = projectsJs.slice(projectsJs.indexOf("const updateStepProgress"), projectsJs.indexOf("const requestStepProgress"));
  assert.equal(projSyncBody.includes("getBoundingClientRect"), false, "updateStepProgress não deve causar reflow no scroll");
  assert.match(projectsJs, /--stage-runway/);

  const timelineJs = read("scripts/components/timeline.js");
  const syncBody = timelineJs.slice(timelineJs.indexOf("const syncTrajOnScroll"));
  assert.equal(syncBody.includes("getBoundingClientRect"), false, "syncTrajOnScroll não deve causar reflow no scroll");
  assert.match(timelineJs, /dataset\.dir/);
  assert.equal(timelineJs.includes("--stage-runway"), false, "Trajetória não deve ter pin/runway");

  const css = read("styles/bundle.min.css");
  assert.match(css, /\.team-blueprint-layout\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.equal(css.includes(".team-blueprint-stage{"), false);
  assert.equal(css.includes(".bp-hotspot{"), false);
  assert.match(css, /\.team-subsystem-panel\{/);
  assert.equal(css.includes(".team-full-directory"), false);
  assert.match(css, /\.custom-cursor\{/);
  assert.match(css, /\.supporter-item:hover/);
  assert.match(css, /\.cinema-atmosphere\{[^}]*contain:strict/);
  assert.match(css, /\.section-team,\.section-support,\.blog-home-section\{[^}]*min-height:100svh/);
  assert.match(css, /\.section-projects\{[^}]*--stage-runway/);
  assert.equal(/\.section-traj\{[^}]*--stage-runway/.test(css), false, "Trajetória não deve ter --stage-runway");
  assert.match(css, /\.team-op-portrait\{[^}]*margin:0[^}]*mask-image:linear-gradient\(90deg,/);
  assert.match(css, /\.contact-info-block\{/);
  assert.match(css, /\.contact-channel-item\{/);
  assert.match(read("index.html"), /<section id="contato"[\s\S]{0,220}section-head section-head-split/);
  assert.equal(read("index.html").includes('data-channel="whatsapp"'), false);
  assert.match(read("en/index.html"), /<section id="contato"[\s\S]{0,220}section-head section-head-split/);
  assert.equal(read("en/index.html").includes('data-channel="whatsapp"'), false);
  assert.match(css, /@media \(max-width:1023px\)\{[\s\S]*\.project-step::after\{display:none\}/);
  assert.equal(css.includes(".lidar-sweep"), false, "CSS legado de SVG morto deve estar removido");
  assert.equal(css.includes(".team-filmstrip-runway"), false, "CSS legado de filmstrip deve estar removido");
});

test("Hero em vídeo full-bleed (dark/light, 1080p/4K/720p) substitui intro e cena WebGL", async () => {
  for (const asset of [
    "assets/video/hero-phoenix-dark-1080.mp4",
    "assets/video/hero-phoenix-light-1080.mp4",
    "assets/video/hero-phoenix-dark-4k.mp4",
    "assets/video/hero-phoenix-light-4k.mp4",
    "assets/video/hero-phoenix-dark-720.mp4",
    "assets/video/hero-phoenix-light-720.mp4",
    "assets/video/hero-phoenix-dark-loop-1080.mp4",
    "assets/video/hero-phoenix-light-loop-1080.mp4",
    "assets/video/hero-phoenix-dark-loop-4k.mp4",
    "assets/video/hero-phoenix-light-loop-4k.mp4",
    "assets/video/hero-phoenix-dark-loop-720.mp4",
    "assets/video/hero-phoenix-light-loop-720.mp4",
    "assets/images/hero-phoenix-dark-poster-1440.webp",
    "assets/images/hero-phoenix-light-poster-1440.webp",
    "assets/images/hero-phoenix-dark-poster-mobile.webp",
    "assets/images/hero-phoenix-light-poster-mobile.webp",
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, asset)), true, `Asset ausente: ${asset}`);
  }

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.match(html, /class="hero-stage"/, `${file} deve envolver a hero em .hero-stage`);
    assert.match(html, /id="hero-video-dark"/, `${file} deve conter o vídeo escuro do hero`);
    assert.match(html, /id="hero-video-light"/, `${file} deve conter o vídeo claro do hero`);
    assert.match(html, /class="hero-backdrop"/);
    assert.match(html, /class="hero-scrim"/);
    assert.match(html, /hero-phoenix-dark-1080\.mp4/);
    assert.match(html, /hero-phoenix-light-4k\.mp4/);
    assert.match(html, /hero-phoenix-dark-720\.mp4/);
    assert.match(html, /hero-phoenix-dark-loop-1080\.mp4/);
    assert.match(html, /hero-phoenix-light-loop-720\.mp4/);
    const heroVideos = html.match(/<video id="hero-video-(?:dark|light)"[\s\S]*?><\/video>/g) || [];
    assert.equal(heroVideos.length, 2, `${file} deve conter os dois vídeos do hero`);
    heroVideos.forEach((tag) => {
      const stripped = tag.replace(/data-loop-(?:start|end|src|src-4k|src-mobile)="[^"]*"/g, "");
      assert.equal(/\bloop\b/.test(stripped), false, `${file}: não deve usar loop no vídeo inteiro`);
      assert.match(tag, /data-loop-start="[0-9.]+"/, `${file}: deve definir início do trecho de batida de asas`);
      assert.match(tag, /data-loop-end="[0-9.]+"/, `${file}: deve definir fim do trecho de batida de asas`);
      assert.match(tag, /data-loop-src="[^"]+"/, `${file}: deve definir fonte do clipe de loop nativo`);
      assert.match(tag, /data-loop-src-mobile="[^"]+"/, `${file}: deve definir fonte mobile 9:16 do clipe de loop`);
    });
    const heroSub = (html.match(/<p class="hero-sub[^"]*"[^>]*>([\s\S]*?)<\/p>/) || [])[1] || "";
    assert.ok(heroSub.length > 0, `${file}: hero-sub ausente`);
    assert.equal(heroSub.includes("(MOVIEMA"), false, `${file}: texto principal não deve exibir (MOVIEMA · IEMA São Luís)`);
    assert.equal(html.includes('id="intro-curtain"'), false, `${file} não deve manter a cortina de intro`);
    assert.equal(html.includes('id="intro-video"'), false, `${file} não deve manter o vídeo da intro`);
    assert.equal(html.includes('id="scene"'), false, `${file} não deve manter o canvas WebGL da fênix`);
    assert.equal(html.includes('class="scene-wrap"'), false, `${file} não deve manter a cena WebGL`);
    assert.equal(html.includes("hero-ashes"), false, `${file} não deve manter o canvas de cinzas`);
    assert.equal(html.includes("FIRA 2026 · MOVIEMA"), false, `${file} não deve exibir FIRA/MOVIEMA na intro`);
  }

  const css = read("styles/bundle.min.css");
  assert.match(css, /\.hero-video\{/, "bundle.min.css deve conter .hero-video");
  assert.match(css, /\.hero-scrim\{/);
  assert.match(css, /hero-phoenix-dark-poster-1440\.webp/);
  assert.equal(css.includes(".intro-curtain"), false, "bundle.min.css não deve conter .intro-curtain");
  assert.equal(css.includes(".scene-wrap"), false, "bundle.min.css não deve conter .scene-wrap");
  assert.equal(css.includes(".phoenix-flight-canvas"), false, "bundle.min.css não deve conter .phoenix-flight-canvas");

  const bootJs = read("scripts/core/boot.js");
  assert.equal(bootJs.includes("intro-pending"), false, "boot.js não deve marcar intro-pending");
  assert.match(bootJs, /hero-awaiting/, "boot.js deve esconder a top bar até a revelação do hero");
  assert.match(css, /html\.motion-ready\.hero-awaiting \.site-header\{/, "CSS deve ocultar a top bar enquanto aguarda a revelação");
  const mainJs = read("scripts/main.js");
  assert.match(mainJs, /initHeroVideo/);
  assert.equal(mainJs.includes("initIntro"), false);
  const consentJs = read("scripts/components/consent.js");
  assert.equal(consentJs.includes("showAfterIntro"), false);
  assert.equal(consentJs.includes("4500"), false, "Banner de cookies não deve aguardar 4500ms");

  assert.equal(fs.existsSync(path.join(ROOT, "scripts/components/intro.js")), false, "intro.js deve ser removido");
  assert.equal(fs.existsSync(path.join(ROOT, "scripts/components/phoenix.js")), false, "phoenix.js deve ser removido");
  assert.equal(fs.existsSync(path.join(ROOT, "scripts/components/phoenix-flight.js")), false, "phoenix-flight.js deve ser removido");

  const heroJs = read("scripts/components/hero-video.js");
  assert.match(heroJs, /HERO_REVEAL_MS = 2200/);
  assert.match(heroJs, /HERO_SAFETY_REVEAL_MS = 3200/);
  assert.match(heroJs, /getLoopRange/);
  assert.match(heroJs, /loopBackIfNeeded/);
  assert.match(heroJs, /requestAnimationFrame/);
  assert.match(heroJs, /hero-video-loop/, "hero-video.js deve usar vídeo companheiro <video loop> nativo");
  assert.match(css, /hero-phoenix-dark-poster-mobile\.webp/, "CSS deve declarar poster 9:16 mobile para tema dark");
  assert.match(css, /hero-phoenix-light-poster-mobile\.webp/, "CSS deve declarar poster 9:16 mobile para tema light");
  assert.match(css, /\.footer-wordmark\.is-split-ready \.wordmark-fill\{background-image:none/, "wordmark não deve pintar o preenchimento em duplicidade após o split");

  setupBrowserMock({ host: "rebornslz.vercel.app" });
  const { pickHeroVariant, HERO_REVEAL_MS, getLoopRange, mapLoopTime } = await import(`../scripts/components/hero-video.js?t=${Date.now() + 3}`);
  assert.equal(HERO_REVEAL_MS, 2200);
  assert.equal(pickHeroVariant(390), "mobile");
  assert.equal(pickHeroVariant(1440), "hd");
  assert.equal(pickHeroVariant(1920), "4k");
  const darkV = { dataset: { loopStart: "10.416667", loopEnd: "14.083333" } };
  const lightV = { dataset: { loopStart: "10.416667", loopEnd: "14.083333" } };
  assert.deepEqual(getLoopRange(darkV), { start: 10.416667, end: 14.083333, duration: 14.083333 - 10.416667 });
  assert.equal(mapLoopTime(darkV, lightV, 3), 3, "antes do loop o tempo é preservado");
  assert.ok(Math.abs(mapLoopTime(darkV, lightV, 10.916667) - (10.416667 + 0.5)) < 1e-9, "fase do loop é preservada ao trocar tema");
});

test("Equipe alinha ordem 01–02 entre pílulas, robô CAD, competidores/coordenadores e transição por scroll", async () => {
  const { SUBSYSTEMS, SUBSYSTEM_ORDER } = await import(`../scripts/data/team-data.js?t=${Date.now() + 4}`);
  assert.deepEqual(SUBSYSTEM_ORDER, ["competidores", "coordenadores"]);
  assert.equal(SUBSYSTEMS.competidores.code, "TEAM-01");
  assert.equal(SUBSYSTEMS.coordenadores.code, "TEAM-02");

  setupBrowserMock({ host: "rebornslz.vercel.app" });
  const { resolveSubsystemByProgress } = await import(`../scripts/components/team.js?t=${Date.now() + 5}`);
  assert.equal(resolveSubsystemByProgress(0), "competidores");
  assert.equal(resolveSubsystemByProgress(1), "coordenadores");

  const ptHtml = read("index.html");
  assert.match(ptHtml, /data-sys="competidores"[^>]*>[\s\S]*?01 Competidores/);
  assert.match(ptHtml, /data-sys="coordenadores"[^>]*>[\s\S]*?02 Coordenadores/);
  assert.match(ptHtml, /assets\/images\/team\/isabella\.webp/);
  assert.match(ptHtml, /assets\/images\/team\/wanderson\.webp/);
  assert.match(ptHtml, /id="team-mobile-pager"/);
  assert.match(read("en/index.html"), /id="team-mobile-pager"/);

  const css = read("styles/bundle.min.css");
  assert.match(css, /scroll-snap-type:x mandatory/);
  assert.match(css, /\.team-mobile-pager\{display:flex;/);
});

test("build-blog.mjs delega bundle CSS para build-css.mjs e gera bundle.min.css sem @import pendente", async () => {
  const buildBlogSrc = read("scripts/build-blog.mjs");
  assert.match(buildBlogSrc, /import\s*\{[^}]*\bbuildCssBundle\b[^}]*\}\s*from\s*"\.\/build-css\.mjs"/);
  assert.equal(buildBlogSrc.includes("function buildCssBundle()"), false, "Não deve manter duplicata quebrada de buildCssBundle em build-blog.mjs");

  const { buildCssBundle } = await import(`../scripts/build-css.mjs?t=${Date.now() + 6}`);
  const bundle = buildCssBundle();
  assert.equal(bundle.includes("@import"), false, "bundle.min.css jamais pode conter @import não resolvido");
  assert.match(bundle, /^\/\* Hallmark[^\n]*\*\/\n@layer reset,base,components,utilities;@layer base\{/);
  assert.match(bundle, /@layer components\{[\s\S]*\.hero-video\{/);
  assert.match(bundle, /@layer utilities\{[\s\S]*\.section-projects\{/);
  assert.match(bundle, /@layer utilities\{[\s\S]*\.section-bridge\{/);
  assert.match(bundle, /@layer components\{[\s\S]*\.section-traj\{/);
});

test("Design System v8: Spline Sans Mono declarada, piso >= 13px, zero raios literais, zero vídeos duplicados e /design-system ativo", () => {
  const fontsCss = read("styles/base/fonts.css");
  assert.match(fontsCss, /font-family:\s*"Spline Sans Mono"/);
  const tokensCss = read("styles/base/tokens.css");
  assert.match(tokensCss, /--reb-font-mono:\s*"Spline Sans Mono"/);
  assert.match(tokensCss, /--reb-accent-action:/);
  assert.match(tokensCss, /--reb-accent-live:/);
  assert.match(tokensCss, /--reb-accent-link:/);

  const cssDirs = ["styles/components", "styles/utilities"];
  for (const dir of cssDirs) {
    for (const entry of fs.readdirSync(path.join(ROOT, dir))) {
      if (!entry.endsWith(".css")) continue;
      const rel = `${dir}/${entry}`;
      const src = read(rel);

      // Piso tipográfico: nenhum font-size literal em rem < 0.8125rem ou px < 13px (exceto font-size: 0 no skeleton e labels internas SVG >= 11px)
      for (const m of src.matchAll(/font-size:\s*([0-9.]+)(rem|px)/g)) {
        const val = Number(m[1]);
        const unit = m[2];
        if (val === 0 && entry === "skeleton.css") continue;
        if (unit === "px" && val >= 11 && src.slice(Math.max(0, m.index - 120), m.index).includes(".bp-")) continue;
        const px = unit === "rem" ? val * 16 : val;
        assert.ok(px >= 13, `${rel}: font-size ${m[0]} abaixo do piso de 13px`);
      }

      // Raios: nenhum border-radius literal em px/rem/% fora de tokens.css
      for (const m of src.matchAll(/border-radius:\s*([^;}{]+);/g)) {
        const val = m[1].trim();
        assert.ok(
          val.startsWith("var(--reb-radius-") || val.startsWith("calc(var(--reb-radius-") || val === "inherit",
          `${rel}: border-radius literal proibido (${val}) — use --reb-radius-*`
        );
      }
    }
  }

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    const videos = html.match(/<video\b/g) || [];
    assert.ok(videos.length <= 5, `${file}: deve possuir no máximo 5 tags <video> (2 hero dark/light + 3 projetos; encontradas ${videos.length})`);
  }

  const dsHtml = read("design-system/index.html");
  assert.match(dsHtml, /Reborn Design System/);
  assert.match(dsHtml, /bundle\.min\.css\?v=[a-f0-9]{8}/);
  assert.match(dsHtml, /data-theme-toggle/);

  const blogPt = read("blog/index.html");
  assert.match(blogPt, /class="blog-catalog-grid" id="blog-catalog-grid" data-visible-count="/);
  assert.match(read("styles/bundle.min.css"), /\.blog-pillar-tabs \.team-filter-pill/);
});

test("Animações da fênix voadora (WebGL e voo até o logo) foram removidas sem quebrar o palco de scroll", () => {
  const stageJs = read("scripts/components/stage.js");
  assert.equal(stageJs.includes("createPhoenixFlight"), false, "stage.js não deve importar o voo da fênix");
  assert.equal(stageJs.includes("phoenix"), false, "stage.js não deve manter lógica da fênix");
  assert.equal(stageJs.includes("setPhoenixHandle"), false, "stage.js não deve expor handle da fênix");
  assert.match(stageJs, /initStageTransitions/, "palco de scroll deve permanecer");
  assert.match(stageJs, /stage-temperature-layer/);
  assert.match(stageJs, /stage-flash/);
  assert.equal(stageJs.includes("__stageDebug"), false, "stage.js não deve expor __stageDebug");

  const scrollJs = read("scripts/components/scroll-choreography.js");
  assert.equal(scrollJs.includes("phoenixHandle"), false, "scroll-choreography não deve manter handle da fênix");

  const flightAsset = path.join(ROOT, "assets/images/phoenix-flight-atlas.webp");
  assert.equal(fs.existsSync(flightAsset), false, "atlas do voo da fênix deve ser removido");
});

test("Projetos em trilho horizontal integrado, Equipe fluida sem robô no mobile e transições compositor-only", () => {
  const css = read("styles/bundle.min.css");
  assert.match(css, /\.projects-rail-bar\{/);
  assert.match(css, /\.project-rail-chip\{/);
  assert.match(css, /\.projects-steps\{[^}]*flex-direction:row/);
  assert.match(css, /overscroll-behavior-x:contain/);
  assert.equal(css.includes(".team-blueprint-stage"), false);
  assert.equal(css.includes(".team-roster-dock"), false);
  assert.equal(css.includes(".team-roster-pill"), false);

  const teamJs = read("scripts/components/team.js");
  assert.equal(teamJs.includes("CAD_ZONE_TO_SYS"), false);
  assert.equal(teamJs.includes("team-roster-dock"), false);
  assert.match(teamJs, /selectMemberByIndex/);

  const projectsJs = read("scripts/components/projects.js");
  assert.match(projectsJs, /projects-progress-fill/);
  assert.match(projectsJs, /translate3d\(\$\{-currentX\.toFixed\(1\)\}px, 0, 0\)/);
  assert.match(projectsJs, /onscrollend/);
  assert.equal(projectsJs.includes("window.innerWidth >= 1024"), false, "Projetos deve usar modo pinned automático também no mobile");
  assert.equal(css.includes(".project-inline-tag"), false, "Tags inline dos projetos devem estar removidas do CSS");

  const stageJs = read("scripts/components/stage.js");
  assert.equal(stageJs.includes("repeating-linear-gradient(90deg"), false, "Equipe não deve usar máscara serrilhada de persiana");
  assert.equal(stageJs.includes("filter\", blur"), false, "Patrocínio não deve animar filter:blur em seção inteira");

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.match(html, /class="projects-rail-bar"/);
    assert.match(html, /id="projects-progress-fill"/);
    assert.equal(html.includes("team-roster-dock"), false, `${file} não deve manter pílulas da equipe`);
    assert.equal(html.includes("projects-art-sticky"), false, `${file} não deve manter console lateral separado`);
    assert.equal(html.includes("project-inline-tag"), false, `${file} não deve manter tags inline nos vídeos de projetos`);
  }
});

test("hero em vídeo mantém enquadramento cover e scrim responsivo", () => {
  const css = read("styles/bundle.min.css");
  assert.match(css, /\.hero-video\{[^}]*object-fit:cover/);
  assert.match(css, /\.hero-backdrop\{[^}]*background-size:cover/);
  assert.match(css, /@media \(max-width:1023px\)\{[\s\S]*\.hero-scrim\{/);
});

test("transições bidirecionais Home <-> Blog <-> Artigos com morph, header ancorado e fallback", () => {
  const css = read("styles/bundle.min.css");
  assert.match(css, /:active-view-transition-type\(forward\)/);
  assert.match(css, /:active-view-transition-type\(backward\)/);
  assert.match(css, /::view-transition-group\(site-header\)/);
  assert.match(css, /::view-transition-group\(blog-active-cover\)/);
  assert.match(css, /::view-transition-group\(blog-active-title\)/);
  assert.match(css, /\.is-page-leaving/);
  assert.match(css, /\.page-entering/);

  const txJs = read("scripts/components/page-transitions.js");
  assert.match(txJs, /pageswap/);
  assert.match(txJs, /pagereveal/);
  assert.match(txJs, /blog-active-cover/);
  assert.match(txJs, /viewTransition\.finished/);
  assert.match(txJs, /rel = "prefetch"/);

  for (const entry of ["scripts/main.js", "scripts/blog.js", "scripts/legal.js"]) {
    const src = read(entry);
    assert.match(src, /initPageTransitions/, `${entry} deve inicializar initPageTransitions`);
  }
});

test("troca de temas possui animação radial suave via View Transitions e fallback", () => {
  const css = read("styles/bundle.min.css");
  assert.match(css, /rebThemeReveal/);
  assert.match(css, /rebThemeIconPop/);
  assert.match(css, /is-theme-transition/);
  assert.match(css, /is-theme-fading/);

  const themeJs = read("scripts/core/theme.js");
  assert.match(themeJs, /startViewTransition/);
  assert.match(themeJs, /--theme-tx-x/);
  assert.match(themeJs, /--theme-tx-r/);
  assert.match(themeJs, /is-theme-fading/);
});

test("troca de idiomas ocorre in-place sem reload do início com animação suave", () => {
  const css = read("styles/bundle.min.css");
  assert.match(css, /rebLangOut/);
  assert.match(css, /rebLangIn/);
  assert.match(css, /is-lang-transition/);
  assert.match(css, /is-lang-fading/);

  const txJs = read("scripts/components/page-transitions.js");
  assert.match(txJs, /setupLanguageTransitions/);
  const langJs = read("scripts/core/lang-swap.js");
  assert.match(langJs, /performLanguageSwap/);
  assert.match(langJs, /history\.pushState/);
  assert.match(langJs, /syncDomSubtree/);
  assert.match(langJs, /reborn:lang/);
});

test("Placares de conquistas, parcerias e copy geral alinhados ao Dossiê Oficial em PT e EN", () => {
  const ptHtml = read("index.html");
  const enHtml = read("en/index.html");

  // 4 placares resumidos cobrindo FIRA Brasil, RoboWorld Cup & Summit (7 pódios), TJR Nacional e OMR 2026
  for (const html of [ptHtml, enHtml]) {
    assert.match(html, /data-stat-value="1"/);
    assert.match(html, /data-stat-value="7"/);
    assert.match(html, /data-stat-value="2"/);
    assert.match(html, /RoboWorld Cup &amp; Summit/);
    assert.match(html, /TJR/);
    assert.match(html, /OMR 2026/);
  }

  // Copy de parcerias alinhada ao dossiê (PT e EN)
  assert.match(ptHtml, /parcerias que transformam realidades/);
  assert.match(ptHtml, /Materiais, equipamentos e tecnologia/);
  assert.match(ptHtml, /Impacto STEM e responsabilidade social/);
  assert.match(enHtml, /partnerships that transform lives/);
  assert.match(enHtml, /Materials, equipment &amp; technology/);
  assert.match(enHtml, /STEM talent &amp; social responsibility/);

  // Sem resquícios óbvios de português na página em inglês (JSON-LD FAQ, timeline e parceiros)
  assert.equal(enHtml.includes("Quem é a equipe de robótica Reborn"), false);
  assert.equal(enHtml.includes("Standings Nível 4 e Bootcamp LARA"), false);
  assert.equal(enHtml.includes("2º lugar Resgate OMR Up e MRC Credential"), false);
  assert.equal(enHtml.includes("Preparação MRC Brazil"), false);
});

test("Patrocínio padroniza hover entre fileiras superior/inferior e integra botão de pausa ao Design System", () => {
  const css = read("styles/bundle.min.css");
  assert.match(css, /\.supporter-item::after\{[^}]*top:0;[^}]*height:2px/);
  assert.equal(css.includes(".supporters-institutional .supporter-item{min-height:124px"), false, "Fileira inferior não deve divergir da superior");
  assert.match(css, /\.supporters-motion-toggle\{[^}]*min-block-size:36px;[^}]*border-radius:var\(--reb-radius-sm\)/);
  assert.match(css, /html\[data-theme="dark"\] \.supporter-item:hover \.supporter-logo\{/);

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.match(html, /class="supporters-motion-icon supporters-motion-icon-pause"/);
    assert.match(html, /class="supporters-motion-icon supporters-motion-icon-play"/);
    assert.equal(html.includes("supporters-motion-dot"), false, `${file} não deve manter ponto solto no botão de pausa`);
  }
});

test("Hero video PT/EN usa v=5 forward-only e troca variante desktop <-> mobile no resize sem ReferenceError", async () => {
  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.match(html, /data-loop-start="12\.125000"/);
    assert.match(html, /data-loop-end="17\.625000"/);
    assert.match(html, /hero-phoenix-dark-1080\.mp4\?v=5/);
    assert.match(html, /hero-phoenix-dark-loop-720\.mp4\?v=5/);
    assert.match(html, /hero-phoenix-light-1080\.mp4\?v=5/);
    assert.match(html, /hero-phoenix-light-loop-720\.mp4\?v=5/);
  }
  const srcJs = read("scripts/components/hero-video.js");
  assert.equal(srcJs.match(/syncViewportVariant/g)?.length, 2, "syncViewportVariant não pode ficar duplicado fora de initHeroVideo");

  const timers = new Map();
  let nextTid = 1;
  const makeClassList = (initial = []) => {
    const set = new Set(initial);
    return { add: (...c) => c.forEach((x) => set.add(x)), remove: (...c) => c.forEach((x) => set.delete(x)), contains: (c) => set.has(c) };
  };
  const makeVideo = (id, theme) => {
    const vListeners = new Map();
    const v = {
      id,
      className: `hero-video hero-video-${theme}`,
      classList: makeClassList(["hero-video", `hero-video-${theme}`]),
      dataset: {
        loopStart: "12.125000",
        loopEnd: "17.625000",
        src: `assets/video/hero-phoenix-${theme}-1080.mp4?v=5`,
        src4k: `assets/video/hero-phoenix-${theme}-4k.mp4?v=5`,
        srcMobile: `assets/video/hero-phoenix-${theme}-720.mp4?v=5`,
        loopSrc: `assets/video/hero-phoenix-${theme}-loop-1080.mp4?v=5`,
        loopSrc4k: `assets/video/hero-phoenix-${theme}-loop-4k.mp4?v=5`,
        loopSrcMobile: `assets/video/hero-phoenix-${theme}-loop-720.mp4?v=5`,
      },
      readyState: 4,
      paused: false,
      ended: false,
      currentTime: 2.0,
      duration: 17.625,
      tabIndex: -1,
      parentNode: null,
      setAttribute() {},
      load() {},
      play: () => Promise.resolve(),
      pause() { this.paused = true; },
      addEventListener(type, fn) {
        const list = vListeners.get(type) || [];
        list.push(fn);
        vListeners.set(type, list);
      },
      removeEventListener() {},
      emit(type) { for (const fn of vListeners.get(type) || []) fn(); },
    };
    return v;
  };
  const darkV = makeVideo("hero-video-dark", "dark");
  const lightV = makeVideo("hero-video-light", "light");
  const heroEl = { id: "inicio", classList: makeClassList() };
  darkV.parentNode = { insertBefore() {} };
  lightV.parentNode = darkV.parentNode;

  const docListeners = new Map();
  const winListeners = new Map();
  globalThis.document = {
    documentElement: { dataset: { theme: "dark" }, classList: makeClassList() },
    getElementById: (id) => ({ inicio: heroEl, "hero-video-dark": darkV, "hero-video-light": lightV }[id] || null),
    createElement: (tag) => makeVideo(tag, "dark"),
    querySelectorAll: () => [],
    addEventListener(t, fn) { docListeners.set(t, [...(docListeners.get(t) || []), fn]); },
  };
  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 800,
    matchMedia: () => ({ matches: false }),
    setTimeout(fn) { const id = nextTid++; timers.set(id, fn); return id; },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    addEventListener(t, fn) { winListeners.set(t, [...(winListeners.get(t) || []), fn]); },
  };

  const { root } = await import("../scripts/core/env.js");
  root.classList = makeClassList();
  root.dataset = { theme: "dark" };
  root.addEventListener = () => {};
  const { getLoopRange, initHeroVideo } = await import("../scripts/components/hero-video.js?test=1");
  assert.deepEqual(getLoopRange(darkV), { start: 12.125, end: 17.625, duration: 5.5 });
  const api = initHeroVideo();
  assert.ok(api);
  assert.equal(darkV.dataset.loadedSrc, "assets/video/hero-phoenix-dark-1080.mp4?v=5");
  darkV.emit("playing");

  window.innerWidth = 390;
  window.innerHeight = 844;
  for (const fn of winListeners.get("resize") || []) fn();
  for (const [id, fn] of [...timers]) { timers.delete(id); fn(); }
  assert.equal(darkV.dataset.loadedSrc, "assets/video/hero-phoenix-dark-720.mp4?v=5");

  window.innerWidth = 1280;
  window.innerHeight = 800;
  for (const fn of winListeners.get("resize") || []) fn();
  for (const [id, fn] of [...timers]) { timers.delete(id); fn(); }
  assert.equal(darkV.dataset.loadedSrc, "assets/video/hero-phoenix-dark-1080.mp4?v=5");
});
