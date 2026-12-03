// Gerador das páginas estáticas de Política de Privacidade e Termos de Uso (PT-BR e EN)
import fs from "node:fs";
import path from "node:path";
import { LEGAL_CONTENT, LEGAL_UPDATED_ISO } from "./data/legal-content.mjs";

function renderSectionHtml(section, escapeHtml) {
  const paragraphs = (section.paragraphs || [])
    .map((p) => `<p>${p}</p>`)
    .join("\n          ");

  const list = section.list?.length
    ? `\n          <ul class="prose-list">\n            ${section.list
        .map((item) => `<li>${item}</li>`)
        .join("\n            ")}\n          </ul>`
    : "";

  const table = section.table
    ? `\n          <div class="legal-table-wrap">\n            <table class="legal-table">\n              <thead>\n                <tr>${section.table.headers
        .map((h) => `<th scope="col">${escapeHtml(h)}</th>`)
        .join("")}</tr>\n              </thead>\n              <tbody>\n                ${section.table.rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`
        )
        .join("\n                ")}\n              </tbody>\n            </table>\n          </div>`
    : "";

  return `<section id="${escapeHtml(section.id)}" aria-labelledby="heading-${escapeHtml(section.id)}">
          <h2 id="heading-${escapeHtml(section.id)}">${escapeHtml(section.heading)}</h2>
          ${paragraphs}${list}${table}
        </section>`;
}

export function renderLegalPage(docType, lang, helpers) {
  const {
    SITE_URL,
    ASSET_VER,
    escapeHtml,
    renderSharedHead,
    renderSharedHeader,
    renderSharedFooter,
  } = helpers;

  const doc = LEGAL_CONTENT[docType][lang];
  const ptDoc = LEGAL_CONTENT[docType].pt;
  const enDoc = LEGAL_CONTENT[docType].en;
  const homePath = lang === "en" ? "/en" : "/";
  const homeLabel = lang === "en" ? "Home" : "Início";
  const breadcrumbAria = lang === "en" ? "Breadcrumb" : "Navegação estrutural";
  const docTitleShort =
    docType === "privacy"
      ? lang === "en"
        ? "Privacy Policy"
        : "Política de Privacidade"
      : lang === "en"
        ? "Terms of Use"
        : "Termos de Uso";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: doc.title,
    description: doc.description,
    url: `${SITE_URL}${doc.path}`,
    inLanguage: lang === "en" ? "en" : "pt-BR",
    dateModified: LEGAL_UPDATED_ISO,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  const head = renderSharedHead({
    title: doc.title,
    description: doc.description,
    canonical: `${SITE_URL}${doc.path}`,
    ogImage: "/assets/images/phoenix-rest-dark.webp",
    jsonLd,
    lang,
    ptPath: ptDoc.path,
    enPath: enDoc.path,
  });

  const header = renderSharedHeader({
    isBlogActive: false,
    lang,
    ptPath: ptDoc.path,
    enPath: enDoc.path,
  });

  const footer = renderSharedFooter(lang, {
    scriptSrc: `/scripts/legal.js?v=${ASSET_VER}`,
  });

  const sectionsHtml = doc.sections
    .map((s) => renderSectionHtml(s, escapeHtml))
    .join("\n\n        ");

  return `${head}
<body id="topo">
  ${header}

  <main id="conteudo" class="blog-main">
    <section class="legal-hero">
      <div class="container container-wide">
        <nav class="blog-breadcrumb" aria-label="${escapeHtml(breadcrumbAria)}">
          <a href="${homePath}">${escapeHtml(homeLabel)}</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(docTitleShort)}</span>
        </nav>

        <div class="legal-hero-copy">
          <span class="eyebrow">${escapeHtml(doc.eyebrow)}</span>
          <h1>${doc.h1}</h1>
          <p class="blog-hero-lead">${escapeHtml(doc.lead)}</p>
          <div class="legal-meta-bar">
            <span class="legal-badge">${escapeHtml(doc.badgeLabel)}</span>
            <span>${escapeHtml(doc.updatedLabel)}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="legal-body-wrap">
      <div class="container container-wide">
        <div class="article-prose legal-prose">
          <aside class="prose-callout prose-callout-dica">
            <div class="prose-callout-head">${escapeHtml(doc.calloutTitle)}</div>
            <p>${escapeHtml(doc.calloutBody)}</p>
          </aside>

          ${sectionsHtml}

          <div class="legal-actions-row">
            <button type="button" class="btn-primary" data-open-cookie-settings>${escapeHtml(doc.cookieBtnLabel)}</button>
            <a class="btn-quiet" href="${escapeHtml(doc.otherDocHref)}">${escapeHtml(doc.otherDocLabel)}</a>
            <a class="inline-link" href="${escapeHtml(doc.contactCtaHref)}">${escapeHtml(doc.contactCtaLabel)}</a>
          </div>
        </div>
      </div>
    </section>
  </main>

  ${footer}`;
}

export function writeLegalPages(rootDir, helpers) {
  const targets = [
    { docType: "privacy", lang: "pt", relDir: "privacidade" },
    { docType: "privacy", lang: "en", relDir: path.join("en", "privacy") },
    { docType: "terms", lang: "pt", relDir: "termos" },
    { docType: "terms", lang: "en", relDir: path.join("en", "terms") },
  ];

  for (const target of targets) {
    const outDir = path.join(rootDir, target.relDir);
    fs.mkdirSync(outDir, { recursive: true });
    const html = renderLegalPage(target.docType, target.lang, helpers);
    fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
  }

  console.log("[legal] Geradas páginas legais: /privacidade, /en/privacy, /termos e /en/terms.");
}
