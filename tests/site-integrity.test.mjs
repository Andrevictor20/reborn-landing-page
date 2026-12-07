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
    assert.match(html, /href="\/styles\/bundle\.min\.css\?v=83"/);
    assert.match(html, /src="\/scripts\/legal\.js\?v=83"/);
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

test("Home PT/EN possuem atmosfera fixa contínua, ?v=92 e zero fio condutor SVG", () => {
  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.match(html, /boot\.js\?v=87/);
    assert.match(html, /bundle\.min\.css\?v=92/);
    assert.match(html, /scripts\/main\.js\?v=89/);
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
  assert.match(css, /\.hero-scroll-cue\{/);
  assert.match(css, /\.footer-motion-toggle\{/);
  assert.match(css, /sdaStageDepth/);
  assert.match(css, /sdaHeadlineCurtain/);
  assert.match(css, /sdaBridgeSweep/);

  const scrollJs = read("scripts/components/scroll-choreography.js");
  assert.equal(scrollJs.includes("obs.unobserve"), false, "Reveals devem continuar bidirecionais ao subir e descer");
  assert.match(scrollJs, /--scroll-vel/);

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.match(html, /<div class="cinema-atmosphere" aria-hidden="true"><\/div>/);
    assert.match(html, /data-rail="contato"/);
    assert.match(html, /data-chapter="02"/);
    assert.match(html, /class="hero-scroll-cue"/);
    assert.match(html, /class="bridge-label"/);
    assert.match(html, /data-toggle-ambient-motion/);
    assert.match(html, /id="team-blueprint-stage"/);
    assert.match(html, /class="robot-blueprint-svg"/);
    assert.match(html, /id="team-subsystem-panel"/);
    assert.match(html, /id="team-full-directory"/);
    assert.match(html, /class="bp-hotspot is-active"/);
    assert.match(html, /class="team-op-avatar"/);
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
  assert.match(teamJs, /SUBSYSTEMS/);
  assert.match(teamJs, /team-blueprint-stage/);
  assert.match(teamJs, /team-directory-toggle/);
  assert.match(teamJs, /--stage-runway/);
  const teamSyncBody = teamJs.slice(teamJs.indexOf("const syncTeamOnScroll"), teamJs.indexOf("const requestTeamScrollSync"));
  assert.equal(teamSyncBody.includes("getBoundingClientRect"), false, "syncTeamOnScroll não deve causar reflow no scroll");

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
  assert.match(css, /\.team-blueprint-layout\{/);
  assert.match(css, /\.team-blueprint-stage\{/);
  assert.match(css, /\.bp-hotspot\{/);
  assert.match(css, /\.team-subsystem-panel\{/);
  assert.match(css, /\.team-full-directory\{/);
  assert.match(css, /\.supporter-item:hover/);
  assert.match(css, /\.cinema-atmosphere\{[^}]*contain:strict/);
  assert.match(css, /\.section-team,\.section-support,\.blog-home-section\{[^}]*min-height:100svh/);
  assert.match(css, /\.section-projects,\.section-traj,\.section-team\{[^}]*--stage-runway/);
  assert.match(css, /\.team-op-portrait\{[^}]*margin:0[^}]*mask-image:linear-gradient\(90deg,/);
  assert.match(css, /\.contact-info-block\{/);
  assert.match(css, /\.contact-channel-item\{/);
  assert.match(read("index.html"), /<section id="contato"[\s\S]{0,220}section-head section-head-split/);
  assert.match(read("index.html"), /data-channel="whatsapp"/);
  assert.match(read("en/index.html"), /<section id="contato"[\s\S]{0,220}section-head section-head-split/);
  assert.match(read("en/index.html"), /data-channel="whatsapp"/);
  assert.match(css, /@media \(max-width:1023px\)\{[\s\S]*\.project-step::after\{display:none\}/);
  assert.equal(css.includes(".lidar-sweep"), false, "CSS legado de SVG morto deve estar removido");
  assert.equal(css.includes(".team-filmstrip-runway"), false, "CSS legado de filmstrip deve estar removido");
});

test("Intro 2D Opção 3 (Ascensão da Fênix de circuitos + Cortina Curva Contínua) sem vídeo nem botão pular e toca em todo reload", async () => {
  assert.equal(fs.existsSync(path.join(ROOT, "assets/video/phoenix-intro-dark.mp4")), false);
  assert.equal(fs.existsSync(path.join(ROOT, "assets/video/phoenix-intro-light.mp4")), false);

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.equal(html.includes("intro-video"), false, `${file} não deve conter vídeo de intro legado`);
    assert.equal(html.includes("intro-skip"), false, `${file} não deve conter botão de pular intro`);
    assert.equal(html.includes("FIRA 2026 · MOVIEMA"), false, `${file} não deve exibir FIRA/MOVIEMA na intro`);
    assert.equal(html.includes("REV 2026.4 · MOVIEMA"), false, `${file} não deve exibir MOVIEMA no CAD`);
    assert.equal(html.includes("CONDE '26"), false, `${file} não deve exibir CONDE no CAD`);
    assert.equal(html.includes("SLZ · LAB"), false, `${file} não deve exibir SLZ · LAB no CAD`);
    assert.equal(html.includes("phoenix-intro-dark.mp4"), false);
    assert.equal(html.includes("phoenix-intro-light.mp4"), false);
    assert.match(html, /id="intro-curtain"/);
    assert.match(html, /class="intro-phoenix-svg"/);
    assert.match(html, /class="intro-curtain-curve"/);
    assert.match(html, /class="intro-sparks"/);
    assert.match(html, /id="intro-counter"/);
  }

  const css = read("styles/bundle.min.css");
  assert.equal(css.includes(".intro-video-wrap"), false, "bundle.min.css não deve conter .intro-video-wrap");
  assert.equal(css.includes(".intro-skip"), false, "bundle.min.css não deve conter .intro-skip");
  assert.match(css, /html\.intro-pending \.intro-curtain\{/);
  assert.match(css, /@keyframes introPhoenixAscend\{/);
  assert.match(css, /@keyframes introSparkRise\{/);
  assert.match(css, /@keyframes introCurveFlex\{/);

  const bootJs = read("scripts/core/boot.js");
  assert.match(bootJs, /navType === "reload"/);
  assert.match(bootJs, /root\.classList\.add\("intro-pending"\)/);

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

test("Equipe alinha ordem 01–05 entre pílulas, robô CAD, diretório e transição por scroll", async () => {
  const { SUBSYSTEMS, SUBSYSTEM_ORDER } = await import(`../scripts/data/team-data.js?t=${Date.now() + 4}`);
  assert.deepEqual(SUBSYSTEM_ORDER, ["software", "mecanica", "eletronica", "orientacao", "gestao"]);
  assert.equal(SUBSYSTEMS.software.code, "SYS-01");
  assert.equal(SUBSYSTEMS.mecanica.code, "SYS-02");
  assert.equal(SUBSYSTEMS.eletronica.code, "SYS-03");
  assert.equal(SUBSYSTEMS.orientacao.code, "SYS-04");
  assert.equal(SUBSYSTEMS.gestao.code, "SYS-05");

  setupBrowserMock({ host: "reborniema.vercel.app" });
  const { resolveSubsystemByProgress } = await import(`../scripts/components/team.js?t=${Date.now() + 5}`);
  assert.equal(resolveSubsystemByProgress(0), "software");
  assert.equal(resolveSubsystemByProgress(0.25), "mecanica");
  assert.equal(resolveSubsystemByProgress(0.5), "eletronica");
  assert.equal(resolveSubsystemByProgress(0.75), "orientacao");
  assert.equal(resolveSubsystemByProgress(1), "gestao");

  const ptHtml = read("index.html");
  assert.match(ptHtml, /data-sys="software"[^>]*>[\s\S]*?01 Software &amp; IA/);
  assert.match(ptHtml, /data-sys="mecanica"[^>]*>[\s\S]*?02 Mecânica/);
  assert.match(ptHtml, /data-sys="eletronica"[^>]*>[\s\S]*?03 Eletrônica/);
  assert.match(ptHtml, /data-sys="orientacao"[^>]*>[\s\S]*?04 Orientação/);
  assert.match(ptHtml, /data-sys="gestao"[^>]*>[\s\S]*?05 Gestão/);
  assert.match(ptHtml, /id="team-mobile-pager"/);
  assert.match(read("en/index.html"), /id="team-mobile-pager"/);

  const css = read("styles/bundle.min.css");
  assert.match(css, /scroll-snap-type:x mandatory/);
  assert.match(css, /\.team-mobile-pager\{display:flex;/);
});

test("build-blog.mjs delega bundle CSS para build-css.mjs e gera bundle.min.css sem @import pendente", async () => {
  const buildBlogSrc = read("scripts/build-blog.mjs");
  assert.match(buildBlogSrc, /import\s*\{\s*buildCssBundle\s*\}\s*from\s*"\.\/build-css\.mjs"/);
  assert.equal(buildBlogSrc.includes("function buildCssBundle()"), false, "Não deve manter duplicata quebrada de buildCssBundle em build-blog.mjs");

  const { buildCssBundle } = await import(`../scripts/build-css.mjs?t=${Date.now() + 6}`);
  const bundle = buildCssBundle();
  assert.equal(bundle.includes("@import"), false, "bundle.min.css jamais pode conter @import não resolvido");
  assert.match(bundle, /^\/\* Hallmark[^\n]*\*\/\n@layer reset,base,components,utilities;@layer base\{/);
  assert.match(bundle, /@layer components\{[\s\S]*\.intro-curtain\{/);
  assert.match(bundle, /@layer utilities\{[\s\S]*\.section-projects,\.section-traj,\.section-team\{/);
});
