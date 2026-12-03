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
    assert.match(html, /href="\/styles\/bundle\.min\.css\?v=81"/);
    assert.match(html, /src="\/scripts\/legal\.js\?v=81"/);
    assert.match(html, /data-open-cookie-settings/);
    assert.match(html, /reborn\.moviema@gmail\.com/);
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

test("bundle.min.css contém estilos legais e banner de consentimento", () => {
  const css = read("styles/bundle.min.css");
  assert.match(css, /\.legal-hero\{/);
  assert.match(css, /\.legal-table\{/);
  assert.match(css, /\.cookie-banner-link\{/);
  assert.match(css, /\.footer-legal-link\{/);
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
