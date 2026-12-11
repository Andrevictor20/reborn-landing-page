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

function setupBrowserMock({ host = "reborniema.vercel.app", protocol = "https:", lang = "pt-BR", gaId = "" } = {}) {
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
    { file: "privacidade/index.html", canonical: "https://reborniema.vercel.app/privacidade", lang: "pt-BR" },
    { file: "en/privacy/index.html", canonical: "https://reborniema.vercel.app/en/privacy", lang: "en" },
    { file: "termos/index.html", canonical: "https://reborniema.vercel.app/termos", lang: "pt-BR" },
    { file: "en/terms/index.html", canonical: "https://reborniema.vercel.app/en/terms", lang: "en" },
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
    "https://reborniema.vercel.app/privacidade",
    "https://reborniema.vercel.app/en/privacy",
    "https://reborniema.vercel.app/termos",
    "https://reborniema.vercel.app/en/terms",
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
    assert.match(html, /boot\.js\?v=88/);
    assert.match(html, /bundle\.min\.css\?v=[a-f0-9]{8}/);
    assert.match(html, /scripts\/main\.js\?v=91/);
    assert.match(html, /<canvas id="hero-ashes" class="hero-ashes" aria-hidden="true"><\/canvas>/);
    assert.equal(html.includes("mobile-lang-switch"), false);
    assert.equal(html.includes("telemetry-thread"), false);
    assert.equal(html.includes("data-thread-anchor"), false);
    const ashesIdx = html.indexOf('id="hero-ashes"');
    const mainIdx = html.indexOf('<main id="conteudo">');
    assert.ok(ashesIdx !== -1 && mainIdx !== -1 && ashesIdx < mainIdx, `${file}: ashes deve ficar fora de <main>`);
  }
});

test("analytics e consentimento seguem LGPD opt-in e não carregam gtag sem ID válido", async () => {
  const env = setupBrowserMock({ host: "reborniema.vercel.app", gaId: "" });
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
  const env = setupBrowserMock({ host: "reborniema.vercel.app", gaId: "GTM-TMN2KM7L" });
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
  const env = setupBrowserMock({ host: "reborniema.vercel.app", gaId: "G-TEST123456" });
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
  assert.match(css, /\.is-phoenix-docked/);
  assert.match(css, /\.wordmark-char-mask/);
  assert.match(css, /--reb-chapter-warm:/);
  assert.equal(css.includes("--reb-chapter-cool"), false, "Não deve introduzir azul destoante na paleta quente");
  assert.equal(css.includes("--reb-accent-cool"), false, "Não deve introduzir azul destoante na paleta quente");
  assert.match(css, /\.footer-motion-toggle\{/);
  assert.match(css, /sdaStageDepth/);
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
  assert.match(timelineJs, /--stage-runway/);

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
  assert.match(css, /\.section-traj\{[^}]*--stage-runway/);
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

test("Intro em vídeo curto (dark/light) + Cortina Curva Contínua toca em todo reload", async () => {
  assert.equal(fs.existsSync(path.join(ROOT, "assets/video/phoenix-intro-dark.mp4")), true);
  assert.equal(fs.existsSync(path.join(ROOT, "assets/video/phoenix-intro-light.mp4")), true);

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.match(html, /id="intro-video"/);
    assert.match(html, /id="intro-skip"/, `${file} deve conter botão de pular intro integrado`);
    assert.equal(html.includes('intro-curtain-surface" aria-hidden="true"'), false, `${file} não deve ocultar o botão pular intro com aria-hidden no ancestral`);
    assert.equal(html.includes("FIRA 2026 · MOVIEMA"), false, `${file} não deve exibir FIRA/MOVIEMA na intro`);
    assert.equal(html.includes("REV 2026.4 · MOVIEMA"), false, `${file} não deve exibir MOVIEMA no CAD`);
    assert.equal(html.includes("CONDE '26"), false, `${file} não deve exibir CONDE no CAD`);
    assert.equal(html.includes("SLZ · LAB"), false, `${file} não deve exibir SLZ · LAB no CAD`);
    assert.match(html, /phoenix-intro-dark\.mp4/);
    assert.match(html, /phoenix-intro-light\.mp4/);
    assert.match(html, /id="intro-curtain"/);
    assert.match(html, /class="intro-video-stage"/);
    assert.match(html, /class="intro-curtain-curve"/);
    assert.match(html, /id="intro-counter"/);
  }

  const css = read("styles/bundle.min.css");
  assert.equal(css.includes(".intro-video-wrap"), false, "bundle.min.css não deve conter .intro-video-wrap");
  assert.match(css, /\.intro-skip\{/, "bundle.min.css deve conter .intro-skip");
  assert.match(css, /html\.intro-pending \.intro-curtain\{/);
  assert.match(css, /\.intro-video-stage\{/);
  assert.match(css, /@keyframes introCurveFlex\{/);

  const bootJs = read("scripts/core/boot.js");
  assert.match(bootJs, /navType === "reload"/);
  assert.match(bootJs, /root\.classList\.add\("intro-pending"\)/);

  const introJs = read("scripts/components/intro.js");
  assert.match(introJs, /INTRO_HOLD_MS = 3400/);
  assert.match(introJs, /getElementById\("intro-skip"\)/);

  const consentJs = read("scripts/components/consent.js");
  assert.match(consentJs, /showAfterIntro/);
  assert.equal(consentJs.includes("4500"), false, "Banner de cookies não deve aguardar 4500ms após a intro");

  setupBrowserMock({ host: "reborniema.vercel.app" });
  const { shouldRunIntro } = await import(`../scripts/components/intro.js?t=${Date.now() + 3}`);

  assert.equal(shouldRunIntro({ navType: "navigate", seen: false }), true, "1ª visita deve tocar intro");
  assert.equal(shouldRunIntro({ navType: "navigate", seen: true }), false, "Retorno interno já visto deve pular intro");
  assert.equal(shouldRunIntro({ navType: "reload", seen: true }), true, "Reload (F5/Ctrl+Shift+R) deve tocar intro mesmo já vista");
  assert.equal(shouldRunIntro({ navType: "reload", seen: true, hash: "#inicio" }), true, "Reload com #inicio deve tocar intro");
  assert.equal(shouldRunIntro({ navType: "reload", seen: true, hash: "#projetos" }), false, "Âncora profunda deve pular intro");
  assert.equal(shouldRunIntro({ navType: "back_forward", seen: false }), false, "Voltar/Avançar deve pular intro");
  assert.equal(shouldRunIntro({ navType: "reload", seen: false, reducedMotion: true }), false, "Reduced motion nunca toca intro");
  assert.equal(shouldRunIntro({ navType: "navigate", seen: true, force: true }), true, "?intro=1 força replay");
});

test("Equipe alinha ordem 01–02 entre pílulas, robô CAD, competidores/coordenadores e transição por scroll", async () => {
  const { SUBSYSTEMS, SUBSYSTEM_ORDER } = await import(`../scripts/data/team-data.js?t=${Date.now() + 4}`);
  assert.deepEqual(SUBSYSTEM_ORDER, ["competidores", "coordenadores"]);
  assert.equal(SUBSYSTEMS.competidores.code, "TEAM-01");
  assert.equal(SUBSYSTEMS.coordenadores.code, "TEAM-02");

  setupBrowserMock({ host: "reborniema.vercel.app" });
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
  assert.match(bundle, /@layer components\{[\s\S]*\.intro-curtain\{/);
  assert.match(bundle, /@layer utilities\{[\s\S]*\.section-projects\{/);
  assert.match(bundle, /@layer utilities\{[\s\S]*\.section-traj\{/);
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
    assert.ok(videos.length <= 4, `${file}: deve possuir no máximo 4 tags <video> (encontradas ${videos.length})`);
  }

  const dsHtml = read("design-system/index.html");
  assert.match(dsHtml, /Reborn Design System/);
  assert.match(dsHtml, /bundle\.min\.css\?v=[a-f0-9]{8}/);
  assert.match(dsHtml, /data-theme-toggle/);

  const blogPt = read("blog/index.html");
  assert.match(blogPt, /class="blog-catalog-grid" id="blog-catalog-grid" data-visible-count="/);
  assert.match(read("styles/bundle.min.css"), /\.blog-pillar-tabs \.team-filter-pill/);
});

test("Voo real bidirecional da Fênix (atlas 6x6, curvas Bézier ida/volta e posturas de pássaro)", async () => {
  assert.equal(fs.existsSync(path.join(ROOT, "assets/images/phoenix-flight-atlas.webp")), true);

  const css = read("styles/bundle.min.css");
  assert.match(css, /\.phoenix-flight-canvas\{/);
  assert.match(css, /\.scene-wrap\.is-phoenix-airborne \.scene-halo\{/);

  const stageJs = read("scripts/components/stage.js");
  assert.match(stageJs, /createPhoenixFlight/);
  assert.equal(stageJs.includes('toggleClass(scene, "is-flying"'), false, "Não deve arrastar .scene-wrap como PNG rígido");

  const { evaluateFlightCurve, sampleBirdFlightPose } = await import(`../scripts/components/phoenix-flight.js?t=${Date.now() + 7}`);

  const geom = {
    startX: 980,
    startY: 420,
    brandX: 56,
    brandY: 38,
    vw: 1280,
    vh: 800,
    sceneWidth: 500,
    brandWidth: 30,
  };

  // Ida (Hero -> Logo): decola na pose da Hero (frame 34), voa voltada à esquerda (flipX=true) batendo asas e encaixa no logo (frame 0)
  const outStart = sampleBirdFlightPose(0.0, 1, 0.0);
  assert.equal(Math.round(outStart.frame), 34);
  assert.equal(outStart.flipX, false);

  const outDownstroke = sampleBirdFlightPose(0.45, 1, 0.18);
  const outUpstroke = sampleBirdFlightPose(0.45, 1, 0.85);
  assert.equal(outDownstroke.flipX, true, "Na ida rumo ao logo à esquerda, a fênix deve voar de frente para a esquerda");
  assert.ok(outDownstroke.downstrokeLift > 0.5, "Downstroke deve gerar impulso de sustentação");
  assert.ok(outUpstroke.frame > outDownstroke.frame + 2, "Batida de asas deve alternar entre downstroke e upstroke/planagem");

  const outDock = sampleBirdFlightPose(1.0, 1, 0.0);
  assert.equal(Math.round(outDock.frame), 0);
  assert.equal(outDock.flipX, false);

  // Volta (Logo -> Hero): sai do logo (frame 0) voando para a direita (flipX=false), faz flare de pouso e repousa em frame 34
  const retLaunch = sampleBirdFlightPose(1.0, -1, 0.0);
  assert.equal(Math.round(retLaunch.frame), 0);
  assert.equal(retLaunch.flipX, false);

  const retCruise = sampleBirdFlightPose(0.5, -1, 0.2);
  assert.equal(retCruise.flipX, false, "Na volta do logo para a Hero, deve voar de frente para a direita (jamais de ré)");

  const retFlare = sampleBirdFlightPose(0.2, -1, 0.5);
  assert.equal(retFlare.phase, "flare");
  assert.ok(retFlare.frame >= 17 && retFlare.frame <= 25);

  const retLand = sampleBirdFlightPose(0.0, -1, 0.0);
  assert.equal(Math.round(retLand.frame), 34);

  // Trajetórias ida/volta são distintas e jamais cortam a borda superior do viewport
  const midOut = evaluateFlightCurve(0.5, 1, geom);
  const midRet = evaluateFlightCurve(0.5, -1, geom);
  assert.notEqual(Math.round(midOut.y), Math.round(midRet.y), "Ida e volta devem percorrer arcos orgânicos distintos");
  for (const p of [0.1, 0.25, 0.5, 0.75, 0.9]) {
    for (const dir of [1, -1]) {
      const pt = evaluateFlightCurve(p, dir, geom);
      assert.ok(pt.y >= geom.brandY, `Trajetória não pode cortar acima do header (p=${p}, dir=${dir}, y=${pt.y})`);
      assert.ok(pt.y <= geom.vh, `Trajetória deve permanecer visível no viewport (p=${p}, dir=${dir}, y=${pt.y})`);
    }
  }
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

test("vídeo da intro preserva proporção 16:9 sem corte lateral em orientação portrait/mobile", () => {
  const css = read("styles/bundle.min.css");
  assert.match(css, /\.intro-video-stage\{[^}]*display:grid;[^}]*place-items:center/);
  assert.match(css, /@media\s*\(orientation:portrait\)\{\.intro-video\{[^}]*aspect-ratio:16\s*\/\s*9;[^}]*object-fit:contain/);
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
  assert.match(txJs, /performLanguageSwap/);
  assert.match(txJs, /history\.pushState/);
  assert.match(txJs, /syncDomSubtree/);
  assert.match(txJs, /reborn:lang/);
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
