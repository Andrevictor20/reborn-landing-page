#!/usr/bin/env node
// Gerador estático do Blog & Notícias da Reborn (Sanity CMS -> HTML estático na Vercel)
// Zero dependências externas: roda nativamente em Node 18+

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { translatePostsToEn, EN_CALLOUT_LABELS } from "./translate-blog.mjs";
import { writeLegalPages } from "./build-legal.mjs";
import { buildCssBundle, getCssBundleHash, getHomeCssBundleHash } from "./build-css.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE_URL = "https://rebornslz.vercel.app";
const DEFAULT_GTAG_ID = "G-71YMRJ5PK3";
const ASSET_VER = "84";
let CSS_HASH = ASSET_VER;

const BLOG_UI = {
  pt: {
    htmlLang: "pt-BR",
    ogLocale: "pt_BR",
    ogLocaleAlt: "en_US",
    homePath: "/",
    blogPath: "/blog",
    skipToContent: "Pular para o conteúdo",
    backHomeSr: ", voltar ao início",
    navLabel: "Navegação principal",
    mobileNavLabel: "Navegação mobile",
    menuDialogLabel: "Menu de navegação",
    langLabel: "Idioma",
    navProjects: "Projetos",
    navTeam: "Equipe",
    navTimeline: "Trajetória",
    navSponsors: "Patrocínio",
    navBlog: "Blog",
    navBlogLong: "Blog e Notícias",
    navContact: "Contato",
    ctaLabel: "Patrocinar",
    themeAria: "Alternar tema claro e escuro",
    themeSr: "Tema",
    themeDark: "Tema escuro",
    openMenu: "Abrir menu",
    newTabSr: " (abre em nova aba)",
    featured: "Destaque",
    readArticle: "Ler publicação",
    newsTrack: "Notícias & Bastidores",
    travelTrack: "Relatórios de Viagem",
    academyTrack: "Academia Reborn",
    exploreBlog: "Explorar todo o blog",
    blogTitle: "Blog & Notícias | Reborn · Robótica MOVIEMA",
    blogDesc: "Resultados de campeonatos, relatórios de viagem, treinos e Academia Reborn: guias educativos do básico ao avançado sobre robótica e competições.",
    blogName: "Blog & Notícias · Reborn MOVIEMA",
    breadcrumbAria: "Navegação estrutural",
    homeCrumb: "Início",
    blogCrumb: "Blog & Notícias",
    heroH1: 'Notícias da pista e guias de <span class="text-ember">robótica aplicada.</span>',
    heroLead: "Resultados de campeonatos, relatórios de viagem, agenda de treinos e conteúdos educativos, do zero aos algoritmos autônomos, escritos pelos integrantes da Reborn.",
    metricsAria: "Resumo do acervo",
    metricPosts: "Publicações",
    metricNews: "Notícias & viagens",
    metricGuides: "Guias educativos",
    toolbarAria: "Busca e filtros do blog",
    tabsAria: "Filtrar por seção",
    tabAll: "Tudo",
    tabNews: "Notícias",
    tabAcademy: "Academia",
    searchSr: "Buscar artigos por título, tema ou autor",
    searchPlaceholder: "Buscar no acervo…",
    filtersBtn: "Filtros",
    catLabel: "Categoria",
    catAll: "Todas",
    catCompeticoes: "Competições & Resultados",
    catViagem: "Relatórios de Viagem",
    catEventos: "Eventos & Treinos",
    catGuia: "Guia de Competições",
    catPratica: "Robótica na Prática",
    levelLabel: "Nível técnico (Academia Reborn)",
    levelAll: "Todos os níveis",
    levelInit: "Iniciante",
    levelMid: "Intermediário",
    levelAdv: "Avançado",
    clearFilters: "Limpar filtros",
    applyClose: "Aplicar e fechar",
    showingWord: "Mostrando",
    postsWord: "publicações",
    emptyTitle: "Nenhum artigo encontrado com esses filtros.",
    emptyDesc: "Tente outro termo de busca ou volte para todas as categorias da Reborn.",
    emptyBtn: "Ver todos os artigos",
    tocSummary: (n) => `Neste artigo (${n} seções)`,
    tocTitle: "Neste artigo",
    shareAria: "Compartilhar artigo",
    shareWa: "Compartilhar no WhatsApp",
    shareLi: "Compartilhar no LinkedIn",
    copyLinkAria: "Copiar link do artigo",
    copyLinkTitle: "Copiar link",
    relatedTitle: "Outros artigos da Reborn",
    relatedAll: "Ver todo o blog",
    minRead: "min de leitura",
    writtenBy: "Escrito por",
    backToAll: "← Voltar para todos os artigos",
    lightboxAria: "Visualização ampliada da imagem",
    closeImgAria: "Fechar imagem",
    articleTitleSuffix: "Blog Reborn",
    openIg: "Abrir no Instagram ↗",
    watchVideo: "Assistir vídeo",
    playYtAria: "Reproduzir vídeo do YouTube",
    watchYt: "Assistir no YouTube",
    noVideoSupport: "Seu navegador não suporta reprodução de vídeo.",
    copyCode: "Copiar",
    copyCodeAria: "Copiar código",
    footerSub: "Equipe oficial MOVIEMA",
    footerDesc: "Robótica competitiva de São Luís (MA): engenharia, pesquisa aplicada e pódio nacional.",
    footerStatus: "Campeã Nacional FIRA Brasil 2026",
    footerNav: "Navegação",
    footerProjects: "Projetos na bancada",
    footerTeam: "Equipe e disciplinas",
    footerTimeline: "Trajetória 2025/2026",
    footerSponsors: "Apoio e patrocínio",
    footerBlog: "Blog e notícias",
    footerTracks: "Frentes &amp; Blog",
    footerTrackAuto: "Carros Autônomos Pro",
    footerTrackRescue: "Resgate Autônomo &amp; Drones",
    footerContact: "Contato e base",
    footerDm: "Mensagem direta (DM)",
    footerLocation: "São Luís, Maranhão, Brasil",
    privacyLabel: "Política de Privacidade",
    termsLabel: "Termos de Uso",
    privacyPath: "/privacidade",
    termsPath: "/termos",
    backToTop: "Voltar ao topo",
  },
  en: {
    htmlLang: "en",
    ogLocale: "en_US",
    ogLocaleAlt: "pt_BR",
    homePath: "/en",
    blogPath: "/en/blog",
    skipToContent: "Skip to content",
    backHomeSr: ", back to home",
    navLabel: "Primary navigation",
    mobileNavLabel: "Mobile navigation",
    menuDialogLabel: "Navigation menu",
    langLabel: "Language",
    navProjects: "Projects",
    navTeam: "Team",
    navTimeline: "Timeline",
    navSponsors: "Sponsors",
    navBlog: "Blog",
    navBlogLong: "Blog & News",
    navContact: "Contact",
    ctaLabel: "Sponsor",
    themeAria: "Toggle light and dark theme",
    themeSr: "Theme",
    themeDark: "Dark theme",
    openMenu: "Open menu",
    newTabSr: " (opens in a new tab)",
    featured: "Featured",
    readArticle: "Read article",
    newsTrack: "News & Lab Logs",
    travelTrack: "Travel Reports",
    academyTrack: "Reborn Academy",
    exploreBlog: "Explore all articles",
    blogTitle: "Blog & News | Reborn · MOVIEMA Robotics",
    blogDesc: "Competition results, travel reports, lab logs, and Reborn Academy: hands-on robotics guides from fundamentals to autonomous algorithms.",
    blogName: "Blog & News · Reborn MOVIEMA",
    breadcrumbAria: "Breadcrumb",
    homeCrumb: "Home",
    blogCrumb: "Blog & News",
    heroH1: 'Track reports and guides on <span class="text-ember">applied robotics.</span>',
    heroLead: "Competition results, travel logs, training sessions, and technical guides from fundamentals to autonomous navigation, written by Reborn engineers.",
    metricsAria: "Archive summary",
    metricPosts: "Articles",
    metricNews: "News & travel",
    metricGuides: "Technical guides",
    toolbarAria: "Blog search and filters",
    tabsAria: "Filter by section",
    tabAll: "All",
    tabNews: "News",
    tabAcademy: "Academy",
    searchSr: "Search articles by title, topic, or author",
    searchPlaceholder: "Search archive…",
    filtersBtn: "Filters",
    catLabel: "Category",
    catAll: "All",
    catCompeticoes: "Competitions & Results",
    catViagem: "Travel Reports",
    catEventos: "Events & Training",
    catGuia: "Competition Guides",
    catPratica: "Hands-on Robotics",
    levelLabel: "Technical level (Reborn Academy)",
    levelAll: "All levels",
    levelInit: "Beginner",
    levelMid: "Intermediate",
    levelAdv: "Advanced",
    clearFilters: "Clear filters",
    applyClose: "Apply & close",
    showingWord: "Showing",
    postsWord: "articles",
    emptyTitle: "No articles match these filters.",
    emptyDesc: "Try another search term or return to all Reborn categories.",
    emptyBtn: "View all articles",
    tocSummary: (n) => `In this article (${n} sections)`,
    tocTitle: "In this article",
    shareAria: "Share article",
    shareWa: "Share on WhatsApp",
    shareLi: "Share on LinkedIn",
    copyLinkAria: "Copy article link",
    copyLinkTitle: "Copy link",
    relatedTitle: "More articles from Reborn",
    relatedAll: "View full blog",
    minRead: "min read",
    writtenBy: "Written by",
    backToAll: "← Back to all articles",
    lightboxAria: "Expanded image preview",
    closeImgAria: "Close image",
    articleTitleSuffix: "Reborn Blog",
    openIg: "Open on Instagram ↗",
    watchVideo: "Watch video",
    playYtAria: "Play YouTube video",
    watchYt: "Watch on YouTube",
    noVideoSupport: "Your browser does not support video playback.",
    copyCode: "Copy",
    copyCodeAria: "Copy code",
    footerSub: "Official MOVIEMA team",
    footerDesc: "Competitive robotics from São Luís, Brazil: engineering, applied research, and national podiums.",
    footerStatus: "FIRA Brazil 2026 National Champions",
    footerNav: "Navigation",
    footerProjects: "Projects",
    footerTeam: "Team & tracks",
    footerTimeline: "2025/2026 Timeline",
    footerSponsors: "Sponsorship",
    footerBlog: "Blog & news",
    footerTracks: "Tracks &amp; Blog",
    footerTrackAuto: "Autonomous Cars Pro",
    footerTrackRescue: "Autonomous Rescue &amp; Drones",
    footerContact: "Contact & lab",
    footerDm: "Direct message (DM)",
    footerLocation: "São Luís, Maranhão, Brazil",
    privacyLabel: "Privacy Policy",
    termsLabel: "Terms of Use",
    privacyPath: "/en/privacy",
    termsPath: "/en/terms",
    backToTop: "Back to top",
  },
};

const PILLARS = {
  noticias: { label: "Notícias & Bastidores", short: "Notícias" },
  academia: { label: "Academia Reborn", short: "Academia" },
};

const CATEGORIES = {
  competicoes: { label: "Competições & Resultados", pillar: "noticias" },
  viagem: { label: "Relatórios de Viagem", pillar: "noticias" },
  eventos: { label: "Eventos & Treinos", pillar: "noticias" },
  "guia-competicoes": { label: "Guia de Competições", pillar: "academia" },
  "robotica-pratica": { label: "Robótica na Prática", pillar: "academia" },
};

const LEVELS = {
  iniciante: { label: "Iniciante", order: 1 },
  intermediario: { label: "Intermediário", order: 2 },
  avancado: { label: "Avançado", order: 3 },
};

const CALLOUT_LABELS = {
  dica: "Dica de Bancada",
  regra: "Regra da Arena",
  resultado: "Placar & Resultado",
  atencao: "Atenção Técnica",
};

function loadLocalEnv() {
  for (const envName of [".env.local", ".env"]) {
    const filePath = path.join(ROOT, envName);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !process.env[key]) process.env[key] = val;
    }
  }
}

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeUrl(url = "", { allowRelative = true } = {}) {
  const value = String(url || "").trim();
  if (!value) return "";
  if (allowRelative && value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const parsed = new URL(value);
    if (["https:", "http:", "mailto:"].includes(parsed.protocol)) return parsed.href;
  } catch {
    return "";
  }
  return "";
}

function slugify(text = "") {
  return (
    String(text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "secao"
  );
}

function initialsFromName(name = "Reborn") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "RB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDatePt(iso) {
  const date = new Date(iso || Date.now());
  if (Number.isNaN(date.getTime())) return "2026";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  })
    .format(date)
    .replaceAll(" de ", " ")
    .replace(".", "");
}

function formatIsoDate(iso) {
  const date = new Date(iso || Date.now());
  if (Number.isNaN(date.getTime())) return "2026-12-01";
  return date.toISOString().slice(0, 10);
}

function sanityImageUrl(url, width = 1000, quality = 75) {
  const clean = safeUrl(url);
  if (!clean) return "/assets/images/phoenix-rest-dark.webp";
  if (!clean.includes("cdn.sanity.io")) return clean;
  const sep = clean.includes("?") ? "&" : "?";
  return `${clean}${sep}auto=format&fit=max&w=${width}&q=${quality}`;
}

function sanityResponsiveAttrs(url, widths = [480, 800, 1200], sizes = "(max-width: 768px) 100vw, 800px", quality = 75) {
  const clean = safeUrl(url);
  if (!clean || !clean.includes("cdn.sanity.io")) {
    return `src="${escapeHtml(clean || "/assets/images/phoenix-rest-dark.webp")}"`;
  }
  const fallbackWidth = widths[Math.min(1, widths.length - 1)] || widths[0];
  const srcset = widths.map((w) => `${sanityImageUrl(clean, w, quality)} ${w}w`).join(", ");
  return `src="${escapeHtml(sanityImageUrl(clean, fallbackWidth, quality))}" srcset="${escapeHtml(srcset)}" sizes="${escapeHtml(sizes)}"`;
}

function parseInstagramUrl(rawUrl) {
  const clean = safeUrl(rawUrl, { allowRelative: false });
  if (!clean) return null;
  const match = clean.match(/instagram\.com\/(?:([A-Za-z0-9._]+)\/)?(p|reel|tv)\/([A-Za-z0-9_-]+)/i);
  if (!match) return null;
  const rawHandle = match[1] && !["p", "reel", "tv"].includes(match[1].toLowerCase()) ? match[1] : "reborn.iemaslz";
  const kind = match[2].toLowerCase();
  const code = match[3];
  const localThumbFile = path.join(ROOT, "assets", "images", "instagram", `${code}.webp`);
  const localThumbUrl = fs.existsSync(localThumbFile) ? `/assets/images/instagram/${code}.webp` : null;
  return {
    handle: rawHandle,
    kind,
    code,
    canonicalUrl: `https://www.instagram.com/${kind}/${code}/`,
    localThumbUrl,
    isReel: kind === "reel",
  };
}

function parseYouTubeId(rawUrl) {
  const clean = safeUrl(rawUrl, { allowRelative: false });
  if (!clean) return null;
  try {
    const u = new URL(clean);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace("/", "").slice(0, 11) || null;
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.searchParams.get("v")) return u.searchParams.get("v").slice(0, 11);
      const m = u.pathname.match(/\/(?:embed|shorts)\/([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
    }
  } catch {
    return null;
  }
  return null;
}

function countWordsFromBody(body = []) {
  let words = 0;
  for (const block of body || []) {
    if (block?._type === "block" && Array.isArray(block.children)) {
      const text = block.children.map((c) => c.text || "").join(" ");
      words += text.trim().split(/\s+/).filter(Boolean).length;
    } else if (block?._type === "callout") {
      words += `${block.title || ""} ${block.text || ""}`.trim().split(/\s+/).filter(Boolean).length;
    } else if (block?._type === "codeBlock") {
      words += 20;
    }
  }
  return Math.max(1, Math.round(words / 190));
}

async function fetchSanityPosts() {
  const projectId = (process.env.SANITY_PROJECT_ID || "z2dg2wz0").trim();
  const dataset = (process.env.SANITY_DATASET || "production").trim();
  const apiVersion = (process.env.SANITY_API_VERSION || "2025-01-01").trim();
  const token = (process.env.SANITY_READ_TOKEN || "").trim();

  if (!projectId || projectId === "COLOQUE_SEU_PROJECT_ID_AQUI") {
    console.warn("[blog] SANITY_PROJECT_ID não definido. Gerando blog em estado vazio.");
    return { source: "sanity-empty", posts: [] };
  }

  const groq = `*[_type == "post" && defined(slug.current)] | order(publishedAt desc) {
    "slug": slug.current,
    title,
    featured,
    pillar,
    category,
    level,
    publishedAt,
    excerpt,
    tags,
    "coverImage": {
      "url": coverImage.asset->url,
      "alt": coverImage.alt,
      "caption": coverImage.caption,
      "hotspot": coverImage.hotspot
    },
    "author": author->{
      name,
      area,
      role,
      bio,
      instagram,
      "avatarUrl": avatar.asset->url
    },
    body[]{
      ...,
      _type == "image" => {
        ...,
        "url": asset->url
      },
      _type == "gallery" => {
        ...,
        images[]{
          ...,
          "url": asset->url
        }
      },
      _type == "videoFile" => {
        ...,
        "videoUrl": video.asset->url,
        "posterUrl": poster.asset->url
      }
    }
  }`;

  const endpoint = `https://${encodeURIComponent(projectId)}.api.sanity.io/v${encodeURIComponent(apiVersion)}/data/query/${encodeURIComponent(dataset)}?query=${encodeURIComponent(groq)}`;
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(endpoint, { headers });
    if (!res.ok) {
      console.warn(`[blog] Sanity retornou HTTP ${res.status}. Gerando blog sem posts.`);
      return { source: "sanity-error", posts: [] };
    }
    const payload = await res.json();
    const list = Array.isArray(payload?.result) ? payload.result : [];
    console.log(`[blog] ${list.length} post(s) real(is) carregado(s) do Sanity (${projectId}/${dataset}).`);
    return { source: "sanity", posts: list };
  } catch (err) {
    console.warn(`[blog] Falha ao consultar Sanity (${err.message}). Gerando blog sem posts.`);
    return { source: "sanity-error", posts: [] };
  }
}

function normalizePost(raw) {
  const categoryKey = CATEGORIES[raw.category] ? raw.category : "competicoes";
  const categoryInfo = CATEGORIES[categoryKey];
  const pillarKey = PILLARS[raw.pillar] ? raw.pillar : categoryInfo.pillar;
  const levelKey = pillarKey === "academia" && LEVELS[raw.level] ? raw.level : null;
  const authorName = raw.author?.name || "Equipe Reborn";
  const coverUrl = safeUrl(raw.coverImage?.url) || "/assets/images/phoenix-rest-dark.webp";

  return {
    slug: slugify(raw.slug || raw.title || "artigo"),
    title: String(raw.title || "Sem título").trim(),
    featured: Boolean(raw.featured),
    pillar: pillarKey,
    pillarLabel: PILLARS[pillarKey].label,
    category: categoryKey,
    categoryLabel: categoryInfo.label,
    level: levelKey,
    levelLabel: levelKey ? LEVELS[levelKey].label : null,
    publishedAt: raw.publishedAt || new Date().toISOString(),
    dateFormatted: formatDatePt(raw.publishedAt),
    dateIso: formatIsoDate(raw.publishedAt),
    readingMinutes: countWordsFromBody(raw.body),
    excerpt: String(raw.excerpt || "").trim(),
    coverImage: {
      url: coverUrl,
      alt: String(raw.coverImage?.alt || raw.title || "Capa do artigo Reborn").trim(),
      caption: String(raw.coverImage?.caption || "").trim(),
      hotspot: raw.coverImage?.hotspot || null,
    },
    author: {
      name: authorName,
      area: String(raw.author?.area || "Equipe Reborn").trim(),
      role: String(raw.author?.role || "Integrante MOVIEMA · IEMA São Luís").trim(),
      initials: raw.author?.initials || initialsFromName(authorName),
      avatarUrl: safeUrl(raw.author?.avatarUrl || raw.author?.avatar?.url || ""),
      bio: String(
        raw.author?.bio ||
          "Integrante da equipe de robótica Reborn (MOVIEMA / IEMA São Luís Centro), atuando em engenharia aplicada e divulgação científica."
      ).trim(),
      instagram: String(raw.author?.instagram || "@reborn.iemaslz").trim(),
    },
    tags: Array.isArray(raw.tags) ? raw.tags.map((t) => String(t).trim()).filter(Boolean) : [],
    body: Array.isArray(raw.body) ? raw.body : [],
  };
}

function renderSpans(block) {
  const markDefs = new Map((block.markDefs || []).map((def) => [def._key, def]));
  return (block.children || [])
    .map((child) => {
      let html = escapeHtml(child.text || "");
      const marks = Array.isArray(child.marks) ? child.marks : [];
      for (const mark of marks) {
        if (mark === "strong") html = `<strong>${html}</strong>`;
        else if (mark === "em") html = `<em>${html}</em>`;
        else if (mark === "code") html = `<code class="prose-inline-code">${html}</code>`;
        else if (markDefs.has(mark)) {
          const def = markDefs.get(mark);
          const href = safeUrl(def?.href || "");
          if (href) {
            const isExt = /^https?:/i.test(href);
            html = `<a href="${escapeHtml(href)}"${isExt ? ' target="_blank" rel="noopener noreferrer"' : ""}>${html}</a>`;
          }
        }
      }
      return html;
    })
    .join("");
}

function renderPortableText(blocks = [], lang = "pt") {
  const ui = BLOG_UI[lang] || BLOG_UI.pt;
  const calloutMap = lang === "en" ? EN_CALLOUT_LABELS : CALLOUT_LABELS;
  const toc = [];
  const usedIds = new Map();
  const out = [];
  let listType = null;

  const closeList = () => {
    if (listType) {
      out.push(listType === "number" ? "</ol>" : "</ul>");
      listType = null;
    }
  };

  const uniqueHeadingId = (text) => {
    const base = slugify(text);
    const count = usedIds.get(base) || 0;
    usedIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  for (const block of blocks) {
    if (!block || typeof block !== "object") continue;

    if (block._type === "block") {
      if (block.listItem) {
        const nextType = block.listItem === "number" ? "number" : "bullet";
        if (listType !== nextType) {
          closeList();
          out.push(nextType === "number" ? '<ol class="prose-list">' : '<ul class="prose-list">');
          listType = nextType;
        }
        out.push(`<li>${renderSpans(block)}</li>`);
        continue;
      }

      closeList();
      const style = block.style || "normal";
      const plainText = (block.children || []).map((c) => c.text || "").join("").trim();
      const inner = renderSpans(block);

      if (style === "h2" || style === "h3") {
        const id = uniqueHeadingId(plainText);
        toc.push({ id, text: plainText, level: style === "h3" ? 3 : 2 });
        out.push(`<${style} id="${escapeHtml(id)}">${inner}</${style}>`);
      } else if (style === "blockquote") {
        out.push(`<blockquote class="prose-quote"><p>${inner}</p></blockquote>`);
      } else if (inner.trim()) {
        out.push(`<p>${inner}</p>`);
      }
      continue;
    }

    closeList();

    if (block._type === "image") {
      const fullSrc = sanityImageUrl(block.url, 1440, 80);
      const imgAttrs = sanityResponsiveAttrs(block.url, [480, 760, 1080], "(max-width: 768px) 94vw, 760px", 75);
      const alt = escapeHtml(block.alt || "Imagem do artigo");
      const caption = block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : "";
      out.push(`
        <figure class="prose-figure">
          <button type="button" class="prose-figure-trigger" data-lightbox-src="${escapeHtml(fullSrc)}" data-lightbox-alt="${alt}" data-lightbox-caption="${escapeHtml(block.caption || "")}" aria-label="Ampliar imagem: ${alt}">
            <img ${imgAttrs} alt="${alt}" loading="lazy" decoding="async">
          </button>
          ${caption}
        </figure>
      `);
      continue;
    }

    if (block._type === "gallery" && Array.isArray(block.images) && block.images.length > 0) {
      const items = block.images
        .map((img) => {
          const imgAttrs = sanityResponsiveAttrs(img.url, [360, 560, 760], "(max-width: 768px) 92vw, 370px", 72);
          const fullSrc = sanityImageUrl(img.url, 1440, 80);
          const alt = escapeHtml(img.alt || "Foto da galeria Reborn");
          const cap = escapeHtml(img.caption || "");
          return `
            <button type="button" class="prose-gallery-item" data-lightbox-src="${escapeHtml(fullSrc)}" data-lightbox-alt="${alt}" data-lightbox-caption="${cap}" aria-label="Ampliar foto: ${alt}">
              <img ${imgAttrs} alt="${alt}" loading="lazy" decoding="async">
            </button>
          `;
        })
        .join("");
      const cap = block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : "";
      out.push(`
        <figure class="prose-gallery-wrap">
          <div class="prose-gallery">${items}</div>
          ${cap}
        </figure>
      `);
      continue;
    }

    if (block._type === "instagramEmbed") {
      const parsed = parseInstagramUrl(block.url);
      if (parsed) {
        const typeLabel = parsed.isReel ? "Reel" : "Publicação";
        const ctaLabel = parsed.isReel ? "Assistir Reel no Instagram" : "Ver publicação no Instagram";
        const captionText = block.caption || `${typeLabel} oficial de @${parsed.handle} no Instagram.`;
        const mediaHtml = parsed.localThumbUrl
          ? `
            <a class="instagram-card-media" href="${escapeHtml(parsed.canonicalUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(ctaLabel)} (abre em nova aba)">
              <img src="${escapeHtml(parsed.localThumbUrl)}" alt="${escapeHtml(captionText)}" loading="lazy" decoding="async">
              <span class="instagram-card-overlay" aria-hidden="true">
                <span class="instagram-card-play">
                  ${
                    parsed.isReel
                      ? '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z"/></svg>'
                      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>'
                  }
                  <span>${escapeHtml(ctaLabel)}</span>
                </span>
              </span>
            </a>
          `
          : `
            <div class="instagram-card-fallback">
              <p>${escapeHtml(captionText)}</p>
              <a class="btn-quiet" href="${escapeHtml(parsed.canonicalUrl)}" target="_blank" rel="noopener noreferrer">
                ${escapeHtml(ctaLabel)} →<span class="sr-only"> (abre em nova aba)</span>
              </a>
            </div>
          `;
        out.push(`
          <figure class="prose-embed prose-embed-instagram${parsed.isReel ? " is-reel" : ""}">
            <div class="embed-bar">
              <span class="embed-badge">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>
                <span>@${escapeHtml(parsed.handle)} · ${typeLabel}</span>
              </span>
              <a class="embed-external-link" href="${escapeHtml(parsed.canonicalUrl)}" target="_blank" rel="noopener noreferrer">
                ${ui.openIg}<span class="sr-only">${ui.newTabSr}</span>
              </a>
            </div>
            ${mediaHtml}
            ${block.caption ? `<figcaption class="embed-caption">${escapeHtml(block.caption)}</figcaption>` : ""}
          </figure>
        `);
      }
      continue;
    }

    if (block._type === "youtubeEmbed") {
      const videoId = parseYouTubeId(block.url);
      if (videoId) {
        const thumb = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
        const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
        const captionHtml = block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : "";
        out.push(`
          <figure class="prose-embed prose-embed-youtube">
            <div class="youtube-facade" data-youtube-embed="${escapeHtml(videoId)}">
              <img src="${escapeHtml(thumb)}" alt="${escapeHtml(block.caption || "Reborn YouTube video")}" loading="lazy" decoding="async">
              <button type="button" class="youtube-play-btn" aria-label="${escapeHtml(ui.playYtAria)}">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>
                <span>${escapeHtml(ui.watchVideo)}</span>
              </button>
              <noscript><a href="${escapeHtml(watchUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ui.watchYt)}</a></noscript>
            </div>
            ${captionHtml}
          </figure>
        `);
      }
      continue;
    }

    if (block._type === "videoFile") {
      const videoUrl = safeUrl(block.videoUrl);
      if (videoUrl) {
        const poster = block.posterUrl ? ` poster="${escapeHtml(sanityImageUrl(block.posterUrl, 1200))}"` : "";
        const captionHtml = block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : "";
        out.push(`
          <figure class="prose-figure prose-video">
            <video controls playsinline preload="metadata"${poster}>
              <source src="${escapeHtml(videoUrl)}" type="video/mp4">
              ${escapeHtml(ui.noVideoSupport)}
            </video>
            ${captionHtml}
          </figure>
        `);
      }
      continue;
    }

    if (block._type === "callout") {
      const tone = calloutMap[block.tone] ? block.tone : "dica";
      out.push(`
        <aside class="prose-callout prose-callout-${escapeHtml(tone)}">
          <div class="prose-callout-head">
            <span class="prose-callout-tag">${escapeHtml(calloutMap[tone])}</span>
            <strong>${escapeHtml(block.title || "")}</strong>
          </div>
          <p>${escapeHtml(block.text || "")}</p>
        </aside>
      `);
      continue;
    }

    if (block._type === "codeBlock") {
      const codeLang = String(block.language || "text").toLowerCase();
      const title = block.filename || codeLang.toUpperCase();
      const code = String(block.code || "");
      out.push(`
        <div class="prose-code-block" data-code-block>
          <div class="prose-code-bar">
            <span class="prose-code-title">${escapeHtml(title)}</span>
            <div class="prose-code-actions">
              <span class="prose-code-lang">${escapeHtml(codeLang)}</span>
              <button type="button" class="prose-code-copy" data-copy-code aria-label="${escapeHtml(ui.copyCodeAria)}">${escapeHtml(ui.copyCode)}</button>
            </div>
          </div>
          <pre><code class="language-${escapeHtml(codeLang)}">${escapeHtml(code)}</code></pre>
        </div>
      `);
    }
  }

  closeList();
  return { html: out.join("\n"), toc };
}

function renderAuthorAvatar(author, sizeClass = "") {
  if (author.avatarUrl) {
    return `<img class="blog-avatar ${sizeClass}" src="${escapeHtml(sanityImageUrl(author.avatarUrl, 160))}" alt="${escapeHtml(author.name)}" width="40" height="40" loading="lazy" decoding="async">`;
  }
  return `<span class="blog-avatar blog-avatar-initials ${sizeClass}" aria-hidden="true">${escapeHtml(author.initials)}</span>`;
}

function renderMetaLine(post, { showFeatured = false, lang = "pt" } = {}) {
  const ui = BLOG_UI[lang] || BLOG_UI.pt;
  const parts = [];
  if (showFeatured) parts.push(`<span class="blog-meta-featured">${escapeHtml(ui.featured)}</span>`);
  parts.push(`<span class="blog-meta-cat">${escapeHtml(post.categoryLabel)}</span>`);
  if (post.levelLabel) {
    parts.push(`<span class="blog-level-tag blog-level-${escapeHtml(post.level)}">${escapeHtml(post.levelLabel)}</span>`);
  }
  return `<div class="blog-meta-line">${parts.join('<span class="blog-meta-sep" aria-hidden="true">/</span>')}</div>`;
}

function coverStyleAttr(coverImage) {
  const hs = coverImage?.hotspot;
  if (hs && typeof hs.x === "number" && typeof hs.y === "number") {
    const x = Math.round(Math.min(1, Math.max(0, hs.x)) * 100);
    const y = Math.round(Math.min(1, Math.max(0, hs.y)) * 100);
    return ` style="object-position:${x}% ${y}%"`;
  }
  return "";
}

function renderHomePreviewHtml(posts, lang = "pt") {
  const ui = BLOG_UI[lang] || BLOG_UI.pt;
  const baseBlog = ui.blogPath;
  if (!posts.length) {
    return `
    <div class="blog-empty-home" data-reveal="up">
      <div class="blog-empty-home-copy">
        <span class="blog-meta-mono">${lang === "en" ? "COMING SOON · LAB LOG" : "EM BREVE · DIÁRIO DE BANCADA"}</span>
        <h3>${lang === "en" ? "Reborn’s first official articles are on the way." : "As primeiras publicações oficiais da Reborn estão sendo preparadas."}</h3>
        <p>${escapeHtml(ui.blogDesc)}</p>
      </div>
      <div class="blog-empty-home-actions">
        <a class="btn-primary btn-cinema" href="${baseBlog}">
          <span>${escapeHtml(ui.exploreBlog)}</span>
          <svg class="btn-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10h11m0 0-4.2-4.2M15.5 10l-4.2 4.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <a class="btn-ghost" href="https://www.instagram.com/reborn.iemaslz/" target="_blank" rel="noopener noreferrer">
          @reborn.iemaslz<span class="sr-only">${ui.newTabSr}</span>
        </a>
      </div>
    </div>
    `.trim();
  }
  const featured = posts.find((p) => p.featured) || posts[0];
  const secondary = posts.filter((p) => p.slug !== featured.slug).slice(0, 3);
  const isSingle = secondary.length === 0;

  const featuredHtml = `
    <article class="blog-lead-story magic-card" data-spotlight data-reveal="up">
      <a class="blog-lead-link" href="${baseBlog}/${escapeHtml(featured.slug)}">
        <div class="blog-frame">
          <img ${sanityResponsiveAttrs(featured.coverImage.url, [480, 760, 1080], "(max-width: 1023px) 94vw, 56vw", 76)} alt="${escapeHtml(featured.coverImage.alt)}" width="1080" height="608"${coverStyleAttr(featured.coverImage)} loading="lazy" decoding="async">
        </div>
        <div class="blog-lead-copy">
          <div class="blog-lead-meta">
            ${renderMetaLine(featured, { indexLabel: "01", showFeatured: true, lang })}
            <span class="blog-meta-mono">${escapeHtml(featured.dateFormatted)} · ${featured.readingMinutes} min</span>
          </div>
          <h3>${escapeHtml(featured.title)}</h3>
          <p class="blog-lead-excerpt">${escapeHtml(featured.excerpt)}</p>
          <div class="blog-lead-foot">
            <span class="blog-byline-simple">${escapeHtml(featured.author.name)} · ${escapeHtml(featured.author.area)}</span>
            <span class="blog-inline-cta">
              ${escapeHtml(ui.readArticle)}
              <svg class="btn-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10h11m0 0-4.2-4.2M15.5 10l-4.2 4.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </span>
          </div>
        </div>
      </a>
    </article>
  `;

  const secondaryHtml = secondary
    .map((post, idx) => {
      const num = String(idx + 2).padStart(2, "0");
      return `
        <article class="blog-index-item magic-card" data-spotlight data-reveal="up" style="--stagger-i:${idx + 1}">
          <a class="blog-index-link" href="${baseBlog}/${escapeHtml(post.slug)}">
            <div class="blog-index-head">
              ${renderMetaLine(post, { indexLabel: num, lang })}
              <span class="blog-meta-mono">${escapeHtml(post.dateFormatted)}</span>
            </div>
            <h3>${escapeHtml(post.title)}</h3>
            <div class="blog-index-foot">
              <span class="blog-meta-mono">${escapeHtml(post.author.name)} · ${post.readingMinutes} min</span>
              <span class="blog-index-arrow" aria-hidden="true">→</span>
            </div>
          </a>
        </article>
      `;
    })
    .join("\n");

  return `
    <div class="blog-editorial-split${isSingle ? " is-single" : ""}">
      ${featuredHtml}
      ${isSingle ? "" : `<div class="blog-editorial-index">\n        ${secondaryHtml}\n      </div>`}
    </div>
    <div class="blog-home-footer" data-reveal="up">
      <div class="blog-home-tracks">
        <a class="blog-track-link" href="${baseBlog}?pilar=noticias">${escapeHtml(ui.newsTrack)}</a>
        <span aria-hidden="true">·</span>
        <a class="blog-track-link" href="${baseBlog}?categoria=viagem">${escapeHtml(ui.travelTrack)}</a>
        <span aria-hidden="true">·</span>
        <a class="blog-track-link" href="${baseBlog}?pilar=academia">${escapeHtml(ui.academyTrack)}</a>
      </div>
      <a class="btn-primary btn-cinema" href="${baseBlog}">
        <span>${escapeHtml(ui.exploreBlog)}</span>
        <svg class="btn-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10h11m0 0-4.2-4.2M15.5 10l-4.2 4.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </a>
    </div>
  `.trim();
}

function renderSharedHead({ title, description, canonical, ogType = "website", ogImage, jsonLd, lang = "pt", ptPath = "/blog", enPath = "/en/blog" }) {
  const ui = BLOG_UI[lang] || BLOG_UI.pt;
  const resolvedOgImage = ogImage.startsWith("http") ? ogImage : `${SITE_URL}${ogImage}`;
  const ptUrl = `${SITE_URL}${ptPath}`;
  const enUrl = `${SITE_URL}${enPath}`;
  const gaId = (process.env.GA_MEASUREMENT_ID || DEFAULT_GTAG_ID).trim();
  const gaMeta = gaId ? `\n  <meta name="ga-measurement-id" content="${escapeHtml(gaId)}">` : `\n  <meta name="ga-measurement-id" content="">`;
  return `<!doctype html>
<html lang="${ui.htmlLang}" class="no-js" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">${gaMeta}
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="alternate" hreflang="pt-BR" href="${escapeHtml(ptUrl)}">
  <link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}">
  <link rel="alternate" hreflang="x-default" href="${escapeHtml(ptUrl)}">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preconnect" href="https://cdn.sanity.io" crossorigin>
  <link rel="dns-prefetch" href="https://cdn.sanity.io">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:type" content="${escapeHtml(ogType)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:locale" content="${ui.ogLocale}">
  <meta property="og:locale:alternate" content="${ui.ogLocaleAlt}">
  <meta property="og:site_name" content="Reborn">
  <meta property="og:image" content="${escapeHtml(resolvedOgImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(resolvedOgImage)}">
  <meta name="theme-color" content="#0b0a09" id="meta-theme-color">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/icons/favicon-48x48.png">
  <link rel="icon" type="image/png" sizes="96x96" href="/assets/icons/favicon-96x96.png">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/icons/icon-192.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/apple-touch-icon.png">
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/archivo-latin.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/instrument-sans-latin.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/spline-sans-mono-latin.woff2" crossorigin>
  <link rel="expect" href="#conteudo" blocking="render">
  <script src="/scripts/core/boot.js?v=${ASSET_VER}"></script>
  <link rel="stylesheet" href="/styles/bundle.min.css?v=${CSS_HASH}">
  <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
  </script>
</head>`;
}

function renderSharedHeader({ isBlogActive = true, lang = "pt", ptPath = "/blog", enPath = "/en/blog" } = {}) {
  const ui = BLOG_UI[lang] || BLOG_UI.pt;
  const homePrefix = lang === "en" ? "/en" : "";
  return `
  <a class="skip-link" href="#conteudo">${escapeHtml(ui.skipToContent)}</a>

  <header class="site-header" id="site-header">
    <div class="header-pill">
      <a class="brand" href="${ui.homePath}">
        <img src="/assets/images/brand-avatar-64.webp" alt="" width="32" height="32" decoding="async">
        <span class="brand-text">
          <strong>REBORN</strong>
          <small>MOVIEMA, São Luís</small>
        </span>
        <span class="sr-only">${escapeHtml(ui.backHomeSr)}</span>
      </a>

      <nav id="nav-principal" class="header-nav" aria-label="${escapeHtml(ui.navLabel)}">
        <a href="${homePrefix}/#projetos">${escapeHtml(ui.navProjects)}</a>
        <a href="${homePrefix}/#equipe">${escapeHtml(ui.navTeam)}</a>
        <a href="${homePrefix}/#trajetoria">${escapeHtml(ui.navTimeline)}</a>
        <a href="${homePrefix}/#patrocinio">${escapeHtml(ui.navSponsors)}</a>
        <a href="${ui.blogPath}"${isBlogActive ? ' class="is-current" aria-current="page"' : ""}>${escapeHtml(ui.navBlog)}</a>
        <a href="${homePrefix}/#contato">${escapeHtml(ui.navContact)}</a>
      </nav>

      <div class="header-actions">
        <a class="btn-quiet header-cta" href="${homePrefix}/#contato" data-contact-preset="patrocinio">
          ${escapeHtml(ui.ctaLabel)}
        </a>

        <nav class="lang-switch" aria-label="${escapeHtml(ui.langLabel)}">
          <a href="${escapeHtml(ptPath)}" lang="pt-BR" hreflang="pt-BR"${lang === "pt" ? ' aria-current="page"' : ""}>PT</a>
          <a href="${escapeHtml(enPath)}" lang="en" hreflang="en"${lang === "en" ? ' aria-current="page"' : ""}>EN</a>
        </nav>

        <button class="theme-toggle" type="button" data-theme-toggle aria-label="${escapeHtml(ui.themeAria)}" aria-pressed="false">
          <svg class="theme-icon" data-icon="moon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/></svg>
          <svg class="theme-icon" data-icon="sun" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/></svg>
          <span class="sr-only">${escapeHtml(ui.themeSr)}</span>
        </button>

        <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="${escapeHtml(ui.openMenu)}">
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>
  </header>

  <div class="mobile-menu" id="mobile-menu" role="dialog" aria-modal="true" aria-label="${escapeHtml(ui.menuDialogLabel)}" hidden>
    <nav aria-label="${escapeHtml(ui.mobileNavLabel)}">
      <a href="${homePrefix}/#projetos">${escapeHtml(ui.navProjects)}</a>
      <a href="${homePrefix}/#equipe">${escapeHtml(ui.navTeam)}</a>
      <a href="${homePrefix}/#trajetoria">${escapeHtml(ui.navTimeline)}</a>
      <a href="${homePrefix}/#patrocinio">${escapeHtml(ui.navSponsors)}</a>
      <a href="${ui.blogPath}"${isBlogActive ? ' aria-current="page"' : ""}>${escapeHtml(ui.navBlogLong)}</a>
      <a href="${homePrefix}/#contato">${escapeHtml(ui.navContact)}</a>
    </nav>
    <a class="btn-primary mobile-cta" href="${homePrefix}/#contato" data-contact-preset="patrocinio">
      ${escapeHtml(ui.ctaLabel)}
    </a>
    <button class="theme-toggle mobile-theme-toggle" type="button" data-theme-toggle aria-label="${escapeHtml(ui.themeAria)}" aria-pressed="false">
      <svg class="theme-icon" data-icon="moon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/></svg>
      <svg class="theme-icon" data-icon="sun" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/></svg>
      <span data-theme-label>${escapeHtml(ui.themeDark)}</span>
    </button>
  </div>`;
}

function renderSharedFooter(lang = "pt", { scriptSrc = `/scripts/blog.js?v=${ASSET_VER}` } = {}) {
  const ui = BLOG_UI[lang] || BLOG_UI.pt;
  const homePrefix = lang === "en" ? "/en" : "";
  return `
  <footer class="site-footer">
    <div class="container container-wide">
      <div class="footer-grid">
        <div class="footer-col footer-col-brand">
          <a class="footer-logo-lockup" href="${ui.homePath}">
            <img src="/assets/icons/icon-192.png" alt="Reborn" width="64" height="64" decoding="async">
            <span>
              <strong>REBORN</strong>
              <small>${escapeHtml(ui.footerSub)}</small>
            </span>
          </a>
          <p class="footer-desc">${escapeHtml(ui.footerDesc)}</p>
          <span class="footer-status">${escapeHtml(ui.footerStatus)}</span>
        </div>

        <div class="footer-col footer-col-nav">
          <h3 class="footer-heading">${escapeHtml(ui.footerNav)}</h3>
          <ul class="footer-links">
            <li><a href="${ui.homePath}">${escapeHtml(ui.homeCrumb)}</a></li>
            <li><a href="${homePrefix}/#projetos">${escapeHtml(ui.footerProjects)}</a></li>
            <li><a href="${homePrefix}/#equipe">${escapeHtml(ui.footerTeam)}</a></li>
            <li><a href="${homePrefix}/#trajetoria">${escapeHtml(ui.footerTimeline)}</a></li>
            <li><a href="${homePrefix}/#patrocinio">${escapeHtml(ui.footerSponsors)}</a></li>
            <li><a href="${ui.blogPath}">${escapeHtml(ui.footerBlog)}</a></li>
          </ul>
        </div>

        <div class="footer-col footer-col-tracks">
          <h3 class="footer-heading">${ui.footerTracks}</h3>
          <ul class="footer-links">
            <li><a href="${homePrefix}/#projetos">${escapeHtml(ui.footerTrackAuto)}</a></li>
            <li><a href="${homePrefix}/#projetos">${escapeHtml(ui.footerTrackRescue)}</a></li>
            <li><a href="${ui.blogPath}?pilar=noticias">${escapeHtml(ui.newsTrack)}</a></li>
            <li><a href="${ui.blogPath}?pilar=academia">${escapeHtml(ui.academyTrack)}</a></li>
          </ul>
        </div>

        <div class="footer-col footer-col-contact">
          <h3 class="footer-heading">${escapeHtml(ui.footerContact)}</h3>
          <ul class="footer-links">
            <li><a href="mailto:reborniemaslz@gmail.com">reborniemaslz@gmail.com</a></li>
            <li><a href="https://www.instagram.com/reborn.iemaslz/" target="_blank" rel="noopener noreferrer">Instagram @reborn.iemaslz</a></li>
            <li><a href="https://ig.me/m/reborn.iemaslz" target="_blank" rel="noopener noreferrer">${escapeHtml(ui.footerDm)}</a></li>
            <li><span class="footer-meta-text">IEMA São Luís Centro, MOVIEMA</span></li>
            <li><span class="footer-meta-text">${escapeHtml(ui.footerLocation)}</span></li>
          </ul>
        </div>
      </div>

      <div class="footer-wordmark-wrap" aria-hidden="true">
        <div class="footer-wordmark" id="footer-wordmark">
          <span class="wordmark-outline">REBORN</span>
          <span class="wordmark-fill">REBORN</span>
          <span class="wordmark-ember">REBORN</span>
        </div>
      </div>

      <div class="footer-bar">
        <div class="footer-brand">
          <span>© 2026 Reborn, MOVIEMA, IEMA São Luís Centro</span>
        </div>
        <div class="footer-bar-right">
          <span class="footer-coords">02°31'S 44°18'W, São Luís</span>
          <a class="footer-legal-link" href="${ui.privacyPath}">${escapeHtml(ui.privacyLabel)}</a>
          <a class="footer-legal-link" href="${ui.termsPath}">${escapeHtml(ui.termsLabel)}</a>
          <button type="button" class="footer-cookie-trigger" data-open-cookie-settings>Cookies</button>
          <a class="inline-link footer-top" href="#topo">${escapeHtml(ui.backToTop)}</a>
        </div>
      </div>
    </div>
  </footer>

  <script type="module" src="${escapeHtml(scriptSrc)}"></script>
</body>
</html>`;
}

function renderBlogIndexPage(posts, lang = "pt") {
  const ui = BLOG_UI[lang] || BLOG_UI.pt;
  const baseBlog = ui.blogPath;
  const featured = posts.find((p) => p.featured) || posts[0];
  const noticiasCount = posts.filter((p) => p.pillar === "noticias").length;
  const academiaCount = posts.filter((p) => p.pillar === "academia").length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: ui.blogName,
    description: ui.blogDesc,
    url: `${SITE_URL}${baseBlog}`,
    inLanguage: ui.htmlLang,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  const head = renderSharedHead({
    title: ui.blogTitle,
    description: ui.blogDesc,
    canonical: `${SITE_URL}${baseBlog}`,
    ogImage: featured?.coverImage?.url || "/assets/images/phoenix-rest-dark.webp",
    jsonLd,
    lang,
    ptPath: "/blog",
    enPath: "/en/blog",
  });

  const entriesHtml = posts
    .map((post, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      const searchBlob = [
        post.title,
        post.excerpt,
        post.categoryLabel,
        post.pillarLabel,
        post.levelLabel || "",
        post.author.name,
        ...(post.tags || []),
      ]
        .join(" ")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();

      return `
        <article class="blog-grid-entry magic-card" data-spotlight data-blog-card
          data-pillar="${escapeHtml(post.pillar)}"
          data-category="${escapeHtml(post.category)}"
          data-level="${escapeHtml(post.level || "")}"
          data-search="${escapeHtml(searchBlob)}">
          <a class="blog-grid-entry-link" href="${baseBlog}/${escapeHtml(post.slug)}">
            <div class="blog-frame blog-frame-sm">
              <img ${sanityResponsiveAttrs(post.coverImage.url, [380, 640, 880], "(max-width: 767px) 94vw, (max-width: 1199px) 46vw, 31vw", 74)} alt="${escapeHtml(post.coverImage.alt)}" width="640" height="360"${coverStyleAttr(post.coverImage)} loading="lazy" decoding="async">
            </div>
            <div class="blog-entry-meta">
              ${renderMetaLine(post, { indexLabel: num, showFeatured: post.featured, lang })}
              <span class="blog-meta-mono">${escapeHtml(post.dateFormatted)}</span>
            </div>
            <h2>${escapeHtml(post.title)}</h2>
            <p class="blog-entry-excerpt">${escapeHtml(post.excerpt)}</p>
            <div class="blog-entry-foot">
              <span class="blog-meta-mono">${escapeHtml(post.author.name)} · ${post.readingMinutes} min</span>
              <span class="blog-index-arrow" aria-hidden="true">→</span>
            </div>
          </a>
        </article>
      `;
    })
    .join("\n");

  const featuredBanner = featured
    ? `
      <section class="blog-spotlight-wrap" data-blog-spotlight>
        <article class="blog-spotlight-entry magic-card" data-spotlight>
          <a class="blog-spotlight-link" href="${baseBlog}/${escapeHtml(featured.slug)}">
            <div class="blog-frame">
              <img ${sanityResponsiveAttrs(featured.coverImage.url, [480, 800, 1120], "(max-width: 1023px) 94vw, 52vw", 76)} alt="${escapeHtml(featured.coverImage.alt)}" width="1120" height="630"${coverStyleAttr(featured.coverImage)} loading="eager" fetchpriority="high" decoding="async">
            </div>
            <div class="blog-spotlight-copy">
              <div class="blog-lead-meta">
                ${renderMetaLine(featured, { indexLabel: "01", showFeatured: true, lang })}
                <span class="blog-meta-mono">${escapeHtml(featured.dateFormatted)} · ${featured.readingMinutes} min</span>
              </div>
              <h2>${escapeHtml(featured.title)}</h2>
              <p class="blog-spotlight-excerpt">${escapeHtml(featured.excerpt)}</p>
              <div class="blog-lead-foot">
                <span class="blog-byline-simple">${escapeHtml(featured.author.name)} · ${escapeHtml(featured.author.role)}</span>
                <span class="blog-inline-cta">
                  ${escapeHtml(ui.readArticle)}
                  <svg class="btn-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10h11m0 0-4.2-4.2M15.5 10l-4.2 4.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </span>
              </div>
            </div>
          </a>
        </article>
      </section>
    `
    : "";

  return `${head}
<body class="blog-page">
  <div id="topo"></div>
  ${renderSharedHeader({ isBlogActive: true, lang, ptPath: "/blog", enPath: "/en/blog" })}

  <main id="conteudo" class="blog-main">
    <section class="blog-hero">
      <div class="container container-wide">
        <nav class="blog-breadcrumb" aria-label="${escapeHtml(ui.breadcrumbAria)}">
          <a href="${ui.homePath}">${escapeHtml(ui.homeCrumb)}</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(ui.blogCrumb)}</span>
        </nav>

        <div class="blog-hero-copy">
          <h1>${ui.heroH1}</h1>
          <p class="section-lead">${escapeHtml(ui.heroLead)}</p>
        </div>
      </div>
    </section>

    <section class="blog-catalog-section">
      <div class="container container-wide">
        <div class="blog-toolbar" role="region" aria-label="${escapeHtml(ui.toolbarAria)}">
          <div class="blog-toolbar-row">
            <div class="blog-pillar-tabs" role="tablist" aria-label="${escapeHtml(ui.tabsAria)}">
              <button type="button" class="team-filter-pill is-active" role="tab" aria-selected="true" data-filter-pillar="all">
                <span>${escapeHtml(ui.tabAll)}</span><span class="pill-count">${posts.length}</span>
              </button>
              <button type="button" class="team-filter-pill" role="tab" aria-selected="false" data-filter-pillar="noticias">
                <span>${escapeHtml(ui.tabNews)}</span><span class="pill-count">${noticiasCount}</span>
              </button>
              <button type="button" class="team-filter-pill" role="tab" aria-selected="false" data-filter-pillar="academia">
                <span>${escapeHtml(ui.tabAcademy)}</span><span class="pill-count">${academiaCount}</span>
              </button>
            </div>

            <div class="blog-toolbar-actions">
              <label class="blog-search-box">
                <span class="sr-only">${escapeHtml(ui.searchSr)}</span>
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="m14 14 3.5 3.5" stroke-linecap="round"/></svg>
                <input type="search" id="blog-search-input" placeholder="${escapeHtml(ui.searchPlaceholder)}" autocomplete="off">
              </label>

              <button type="button" class="blog-filter-trigger" id="blog-filter-toggle" aria-expanded="false" aria-controls="blog-filter-drawer">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 5h14M6 10h8M8.5 15h3" stroke-linecap="round"/></svg>
                <span>${escapeHtml(ui.filtersBtn)}</span>
                <span class="blog-filter-badge" id="blog-filter-badge" hidden>0</span>
              </button>
            </div>
          </div>

          <div class="blog-filter-drawer" id="blog-filter-drawer" hidden>
            <div class="blog-drawer-grid">
              <div class="blog-drawer-group">
                <span class="blog-drawer-label">${escapeHtml(ui.catLabel)}</span>
                <div class="blog-drawer-options">
                  <button type="button" class="blog-option-btn is-active" data-filter-category="all">${escapeHtml(ui.catAll)}</button>
                  <button type="button" class="blog-option-btn" data-filter-category="competicoes" data-chip-pillar="noticias">${escapeHtml(ui.catCompeticoes)}</button>
                  <button type="button" class="blog-option-btn" data-filter-category="viagem" data-chip-pillar="noticias">${escapeHtml(ui.catViagem)}</button>
                  <button type="button" class="blog-option-btn" data-filter-category="eventos" data-chip-pillar="noticias">${escapeHtml(ui.catEventos)}</button>
                  <button type="button" class="blog-option-btn" data-filter-category="guia-competicoes" data-chip-pillar="academia">${escapeHtml(ui.catGuia)}</button>
                  <button type="button" class="blog-option-btn" data-filter-category="robotica-pratica" data-chip-pillar="academia">${escapeHtml(ui.catPratica)}</button>
                </div>
              </div>

              <div class="blog-drawer-group" data-level-bar>
                <span class="blog-drawer-label">${escapeHtml(ui.levelLabel)}</span>
                <div class="blog-drawer-options">
                  <button type="button" class="blog-option-btn is-active" data-filter-level="all">${escapeHtml(ui.levelAll)}</button>
                  <button type="button" class="blog-option-btn" data-filter-level="iniciante">${escapeHtml(ui.levelInit)}</button>
                  <button type="button" class="blog-option-btn" data-filter-level="intermediario">${escapeHtml(ui.levelMid)}</button>
                  <button type="button" class="blog-option-btn" data-filter-level="avancado">${escapeHtml(ui.levelAdv)}</button>
                </div>
              </div>
            </div>

            <div class="blog-drawer-foot">
              <button type="button" class="inline-link blog-drawer-reset" data-reset-filters>${escapeHtml(ui.clearFilters)}</button>
              <button type="button" class="btn-quiet" id="blog-filter-done">${escapeHtml(ui.applyClose)}</button>
            </div>
          </div>

          <div class="blog-results-bar">
            <p id="blog-results-count" aria-live="polite">${escapeHtml(ui.showingWord)} <strong>${posts.length}</strong> ${escapeHtml(ui.postsWord)}</p>
            <button type="button" id="blog-clear-filters" class="inline-link" hidden>${escapeHtml(ui.clearFilters)}</button>
          </div>
        </div>

        ${featuredBanner}

        <div class="blog-catalog-grid" id="blog-catalog-grid" data-visible-count="${posts.length}"${posts.length === 0 ? " hidden" : ""}>
          ${entriesHtml}
        </div>

        <div class="blog-empty-state" id="blog-empty-state"${posts.length > 0 ? " hidden" : ""}>
          <h3>${escapeHtml(ui.emptyTitle)}</h3>
          <p>${escapeHtml(ui.emptyDesc)}</p>
          <button type="button" class="btn-ghost" data-reset-filters>${escapeHtml(ui.emptyBtn)}</button>
        </div>
      </div>
    </section>
  </main>

  ${renderSharedFooter(lang)}`;
}

function renderArticlePage(post, allPosts, lang = "pt") {
  const ui = BLOG_UI[lang] || BLOG_UI.pt;
  const baseBlog = ui.blogPath;
  const ptPath = `/blog/${post.slug}`;
  const enPath = `/en/blog/${post.slug}`;
  const { html: bodyHtml, toc } = renderPortableText(post.body, lang);
  const canonical = `${SITE_URL}${baseBlog}/${post.slug}`;
  const shareText = encodeURIComponent(`${post.title} | Reborn`);
  const shareUrl = encodeURIComponent(canonical);

  const related = allPosts
    .filter((p) => p.slug !== post.slug)
    .sort((a, b) => {
      const scoreA = (a.category === post.category ? 2 : 0) + (a.pillar === post.pillar ? 1 : 0);
      const scoreB = (b.category === post.category ? 2 : 0) + (b.pillar === post.pillar ? 1 : 0);
      return scoreB - scoreA;
    })
    .slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt,
        image: post.coverImage.url.startsWith("http") ? post.coverImage.url : `${SITE_URL}${post.coverImage.url}`,
        datePublished: post.publishedAt,
        dateModified: post.publishedAt,
        inLanguage: ui.htmlLang,
        mainEntityOfPage: canonical,
        author: {
          "@type": "Person",
          name: post.author.name,
        },
        publisher: {
          "@id": `${SITE_URL}/#organization`,
        },
        keywords: post.tags.join(", "),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: ui.homeCrumb, item: `${SITE_URL}${ui.homePath}` },
          { "@type": "ListItem", position: 2, name: ui.blogCrumb, item: `${SITE_URL}${baseBlog}` },
          { "@type": "ListItem", position: 3, name: post.title, item: canonical },
        ],
      },
    ],
  };

  const head = renderSharedHead({
    title: `${post.title} | ${ui.articleTitleSuffix}`,
    description: post.excerpt,
    canonical,
    ogType: "article",
    ogImage: sanityImageUrl(post.coverImage.url, 1200, 80),
    jsonLd,
    lang,
    ptPath,
    enPath,
  });

  const tocItemsHtml = toc
    .map(
      (item) =>
        `<li class="toc-item toc-l${item.level}"><a href="#${escapeHtml(item.id)}" data-toc-link="${escapeHtml(item.id)}">${escapeHtml(item.text)}</a></li>`
    )
    .join("\n");

  const asideTocHtml =
    toc.length >= 2
      ? `
        <aside class="article-toc-aside" aria-label="${escapeHtml(ui.tocTitle)}">
          <div class="article-toc-sticky">
            <span class="article-side-label">${escapeHtml(ui.tocTitle)}</span>
            <ol class="toc-list">${tocItemsHtml}</ol>
          </div>
        </aside>
      `
      : "";

  const inlineTocHtml =
    toc.length >= 2
      ? `
        <details class="article-toc-inline">
          <summary>${escapeHtml(ui.tocSummary(toc.length))}</summary>
          <ol class="toc-list">${tocItemsHtml}</ol>
        </details>
      `
      : "";

  const shareIconsHtml = `
    <div class="article-share-icons" aria-label="${escapeHtml(ui.shareAria)}">
      <a class="share-icon-btn" href="https://wa.me/?text=${shareText}%20${shareUrl}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(ui.shareWa)}" title="${escapeHtml(ui.shareWa)}">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.8a8.5 8.5 0 0 1-12.5 7.5L3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 20.5 11.8Z"/><path d="M9.5 9.2c.2-.4.5-.4.8-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.5-.1.7l-.5.6c.5.9 1.3 1.7 2.2 2.2l.6-.5c.2-.2.5-.2.7-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .6-.4.8-.5.3-1.4.5-2.7 0-1.5-.6-3.4-2.5-4-4-.5-1.3-.3-2.2 0-2.7Z"/></svg>
      </a>
      <a class="share-icon-btn" href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(ui.shareLi)}" title="${escapeHtml(ui.shareLi)}">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v5M8 8v.01M12 16v-5M12 13a2.5 2.5 0 0 1 5 0v3"/></svg>
      </a>
      <button type="button" class="share-icon-btn" data-copy-url="${escapeHtml(canonical)}" aria-label="${escapeHtml(ui.copyLinkAria)}" title="${escapeHtml(ui.copyLinkTitle)}">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1.4l2.1-2.1a5 5 0 0 0-7.1-7.1l-1.2 1.2"/><path d="M14 11a5 5 0 0 0-7.1-.4L4.8 12.7a5 5 0 0 0 7.1 7.1l1.2-1.2"/></svg>
      </button>
    </div>
  `;

  const tagsHtml = post.tags.length
    ? `<div class="article-tags">${post.tags.map((t) => `<span class="article-tag">#${escapeHtml(t)}</span>`).join("")}</div>`
    : "";

  const relatedHtml = related.length
    ? `
      <section class="article-related-section">
        <div class="container container-wide">
          <div class="article-related-head">
            <div>
              <h2>${escapeHtml(ui.relatedTitle)}</h2>
            </div>
            <a class="inline-link" href="${baseBlog}">${escapeHtml(ui.relatedAll)}</a>
          </div>
          <div class="article-related-grid">
            ${related
              .map(
                (item, idx) => `
              <article class="blog-grid-entry">
                <a class="blog-grid-entry-link" href="${baseBlog}/${escapeHtml(item.slug)}">
                  <div class="blog-frame blog-frame-sm">
                    <img ${sanityResponsiveAttrs(item.coverImage.url, [360, 600, 800], "(max-width: 767px) 94vw, 31vw", 74)} alt="${escapeHtml(item.coverImage.alt)}" width="600" height="338"${coverStyleAttr(item.coverImage)} loading="lazy" decoding="async">
                  </div>
                  <div class="blog-entry-meta">
                    ${renderMetaLine(item, { indexLabel: String(idx + 1).padStart(2, "0"), lang })}
                    <span class="blog-meta-mono">${escapeHtml(item.dateFormatted)}</span>
                  </div>
                  <h3>${escapeHtml(item.title)}</h3>
                  <div class="blog-entry-foot">
                    <span class="blog-meta-mono">${item.readingMinutes} ${escapeHtml(ui.minRead)}</span>
                    <span class="blog-index-arrow" aria-hidden="true">→</span>
                  </div>
                </a>
              </article>
            `
              )
              .join("\n")}
          </div>
        </div>
      </section>
    `
    : "";

  return `${head}
<body class="blog-page article-page">
  <div id="topo"></div>
  <div class="reading-progress-track" aria-hidden="true">
    <span class="reading-progress-bar" id="reading-progress-bar"></span>
  </div>

  ${renderSharedHeader({ isBlogActive: true, lang, ptPath, enPath })}

  <main id="conteudo" class="blog-main">
    <article class="article-shell">
      <header class="article-header">
        <div class="article-container article-container-wide">
          <nav class="blog-breadcrumb" aria-label="${escapeHtml(ui.breadcrumbAria)}">
            <a href="${ui.homePath}">${escapeHtml(ui.homeCrumb)}</a>
            <span aria-hidden="true">/</span>
            <a href="${baseBlog}">${escapeHtml(ui.blogCrumb)}</a>
            <span aria-hidden="true">/</span>
            <a href="${baseBlog}?categoria=${escapeHtml(post.category)}">${escapeHtml(post.categoryLabel)}</a>
          </nav>

          <div class="article-header-inner">
            ${renderMetaLine(post, { lang })}

            <h1>${escapeHtml(post.title)}</h1>
            <p class="article-excerpt">${escapeHtml(post.excerpt)}</p>

            <div class="article-byline-bar">
              <div class="blog-author-inline">
                ${renderAuthorAvatar(post.author)}
                <div>
                  <strong>${escapeHtml(post.author.name)}</strong>
                  <span>${escapeHtml(post.author.role)}</span>
                </div>
              </div>

              <div class="article-byline-right">
                <div class="article-byline-meta">
                  <time datetime="${escapeHtml(post.dateIso)}">${escapeHtml(post.dateFormatted)}</time>
                  <span aria-hidden="true">·</span>
                  <span>${post.readingMinutes} min</span>
                </div>
                ${shareIconsHtml}
              </div>
            </div>
          </div>

          <figure class="article-cover">
            <img ${sanityResponsiveAttrs(post.coverImage.url, [480, 840, 1200], "(max-width: 768px) 94vw, 960px", 78)} alt="${escapeHtml(post.coverImage.alt)}" width="1200" height="675"${coverStyleAttr(post.coverImage)} loading="eager" fetchpriority="high" decoding="async">
            ${post.coverImage.caption ? `<figcaption>${escapeHtml(post.coverImage.caption)}</figcaption>` : ""}
          </figure>
        </div>
      </header>

      <div class="article-container article-container-reading${asideTocHtml ? " has-toc-aside" : ""}">
        ${asideTocHtml}
        <div class="article-reading-main">
          ${inlineTocHtml}
          <div class="article-prose">
            ${bodyHtml}
          </div>

          <footer class="article-foot">
          <div class="article-foot-meta">
            ${tagsHtml}
            ${shareIconsHtml}
          </div>

          <div class="article-author-band">
            ${renderAuthorAvatar(post.author, "blog-avatar-lg")}
            <div class="article-author-info">
              <span class="article-side-label">${escapeHtml(ui.writtenBy)} · ${escapeHtml(post.author.area)}</span>
              <h3>${escapeHtml(post.author.name)}</h3>
              <p>${escapeHtml(post.author.bio)}</p>
            </div>
          </div>

          <div class="article-back-row">
            <a class="inline-link" href="${baseBlog}">${escapeHtml(ui.backToAll)}</a>
          </div>
          </footer>
        </div>
      </div>
    </article>

    ${relatedHtml}
  </main>

  <div class="blog-lightbox" id="blog-lightbox" role="dialog" aria-modal="true" aria-label="${escapeHtml(ui.lightboxAria)}" hidden>
    <button type="button" class="blog-lightbox-close" data-lightbox-close aria-label="${escapeHtml(ui.closeImgAria)}">✕</button>
    <figure class="blog-lightbox-stage">
      <img id="blog-lightbox-img" src="" alt="">
      <figcaption id="blog-lightbox-caption"></figcaption>
    </figure>
  </div>

  ${renderSharedFooter(lang)}`;
}

function updateHomeIndex(posts, lang = "pt") {
  const indexPath = lang === "en" ? path.join(ROOT, "en", "index.html") : path.join(ROOT, "index.html");
  if (!fs.existsSync(indexPath)) return;
  const html = fs.readFileSync(indexPath, "utf8");
  const startMarker = "<!-- BLOG_HOME_START -->";
  const endMarker = "<!-- BLOG_HOME_END -->";
  const startIdx = html.indexOf(startMarker);
  const endIdx = html.indexOf(endMarker);

  if (startIdx === -1 || endIdx === -1) {
    console.warn(`[blog] Marcadores BLOG_HOME_START/END não encontrados em ${path.relative(ROOT, indexPath)}.`);
    return;
  }

  const previewMarkup = renderHomePreviewHtml(posts, lang);
  let updated = `${html.slice(0, startIdx + startMarker.length)}\n        ${previewMarkup}\n        ${html.slice(endIdx)}`;
  const gaId = (process.env.GA_MEASUREMENT_ID || DEFAULT_GTAG_ID).trim();
  if (gaId) {
    updated = updated.replace(
      /<meta name="ga-measurement-id" content="[^"]*">/,
      `<meta name="ga-measurement-id" content="${escapeHtml(gaId)}">`
    );
  }
  const homeHash = getHomeCssBundleHash();
  updated = updated.replace(
    /styles\/bundle-home\.min\.css\?v=[a-zA-Z0-9_-]+/g,
    `styles/bundle-home.min.css?v=${homeHash}`
  );
  updated = updated.replace(
    /styles\/bundle\.min\.css\?v=[a-zA-Z0-9_-]+/g,
    `styles/bundle.min.css?v=${CSS_HASH}`
  );
  fs.writeFileSync(indexPath, updated, "utf8");
  console.log(`[blog] Prévia na Home (${path.relative(ROOT, indexPath)}) atualizada com 1 destaque + 3 matérias.`);
}

function updateSitemap(posts) {
  const today = new Date().toISOString().slice(0, 10);
  const pairs = [
    { pt: `${SITE_URL}/`, en: `${SITE_URL}/en`, lastmod: today, changefreq: "weekly", priority: "1.0" },
    { pt: `${SITE_URL}/blog`, en: `${SITE_URL}/en/blog`, lastmod: today, changefreq: "weekly", priority: "0.9" },
    { pt: `${SITE_URL}/privacidade`, en: `${SITE_URL}/en/privacy`, lastmod: today, changefreq: "yearly", priority: "0.4" },
    { pt: `${SITE_URL}/termos`, en: `${SITE_URL}/en/terms`, lastmod: today, changefreq: "yearly", priority: "0.4" },
    ...posts.map((post) => ({
      pt: `${SITE_URL}/blog/${post.slug}`,
      en: `${SITE_URL}/en/blog/${post.slug}`,
      lastmod: post.dateIso || today,
      changefreq: "monthly",
      priority: "0.8",
    })),
  ];

  const entries = [];
  for (const pair of pairs) {
    const alts = `    <xhtml:link rel="alternate" hreflang="pt-BR" href="${escapeHtml(pair.pt)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${escapeHtml(pair.en)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(pair.pt)}"/>`;
    for (const loc of [pair.pt, pair.en]) {
      entries.push(`  <url>
    <loc>${escapeHtml(loc)}</loc>
    <lastmod>${escapeHtml(pair.lastmod)}</lastmod>
    <changefreq>${pair.changefreq}</changefreq>
    <priority>${pair.priority}</priority>
${alts}
  </url>`);
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join("\n")}
</urlset>
`;

  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), xml, "utf8");
  console.log(`[blog] sitemap.xml atualizado (${entries.length} URLs PT+EN com hreflang).`);
}

function writeBlogPages(posts, lang = "pt") {
  const blogDir = lang === "en" ? path.join(ROOT, "en", "blog") : path.join(ROOT, "blog");
  fs.mkdirSync(blogDir, { recursive: true });

  const validSlugs = new Set(posts.map((p) => p.slug));
  for (const entry of fs.readdirSync(blogDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !validSlugs.has(entry.name)) {
      fs.rmSync(path.join(blogDir, entry.name), { recursive: true, force: true });
    }
  }

  fs.writeFileSync(path.join(blogDir, "index.html"), renderBlogIndexPage(posts, lang), "utf8");

  for (const post of posts) {
    const postDir = path.join(blogDir, post.slug);
    fs.mkdirSync(postDir, { recursive: true });
    fs.writeFileSync(path.join(postDir, "index.html"), renderArticlePage(post, posts, lang), "utf8");
  }

  const prefix = lang === "en" ? "/en/blog" : "/blog";
  console.log(`[blog] Gerados ${prefix}/index.html e ${posts.length} página(s) de artigo em ${prefix}/<slug>/.`);
}

function syncExistingHtmlShell(lang = "pt") {
  const ui = BLOG_UI[lang] || BLOG_UI.pt;
  const blogDir = lang === "en" ? path.join(ROOT, "en", "blog") : path.join(ROOT, "blog");
  if (!fs.existsSync(blogDir)) return;

  const updateHtml = (html, { isArticle = false, ptPath, enPath }) => {
    let out = html.replace(
      /\/styles\/bundle\.min\.css\?v=[a-zA-Z0-9_-]+/g,
      `/styles/bundle.min.css?v=${CSS_HASH}`
    );
    if (!out.includes("spline-sans-mono-latin.woff2")) {
      out = out.replace(
        /<link rel="preload" as="font" type="font\/woff2" href="\/assets\/fonts\/instrument-sans-latin\.woff2" crossorigin>/,
        `<link rel="preload" as="font" type="font/woff2" href="/assets/fonts/instrument-sans-latin.woff2" crossorigin>\n  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/spline-sans-mono-latin.woff2" crossorigin>\n  <link rel="expect" href="#conteudo" blocking="render">`
      );
    }
    const headerStart = out.indexOf('<a class="skip-link"');
    const mainStart = out.indexOf('<main id="conteudo"');
    if (headerStart !== -1 && mainStart !== -1) {
      out = `${out.slice(0, headerStart)}${renderSharedHeader({ isBlogActive: true, lang, ptPath, enPath }).trimStart()}\n\n  ${out.slice(mainStart)}`;
    }
    const footerStart = out.indexOf('<footer class="site-footer">');
    if (footerStart !== -1) {
      out = `${out.slice(0, footerStart)}${renderSharedFooter(lang).trimStart()}`;
    }
    if (!isArticle) {
      out = out
        .replace('<div class="blog-catalog-grid" id="blog-catalog-grid">', '<div class="blog-catalog-grid" id="blog-catalog-grid" data-visible-count="4">')
        .replace('<article class="blog-spotlight-entry">', '<article class="blog-spotlight-entry magic-card" data-spotlight>')
        .replaceAll('<article class="blog-grid-entry" data-blog-card', '<article class="blog-grid-entry magic-card" data-spotlight data-blog-card');
    } else if (!out.includes("article-toc-aside")) {
      const tocMatch = out.match(/<details class="article-toc-inline">[\s\S]*?<ol class="toc-list">([\s\S]*?)<\/ol>\s*<\/details>/);
      const readingOpen = '<div class="article-container article-container-reading">';
      const footClose = '      </footer>\n    </div>\n  </article>';
      const altFootClose = '        </footer>\n      </div>\n    </article>';
      if (tocMatch && out.includes(readingOpen)) {
        const asideHtml = `\n        <aside class="article-toc-aside" aria-label="${escapeHtml(ui.tocTitle)}">\n          <div class="article-toc-sticky">\n            <span class="article-side-label">${escapeHtml(ui.tocTitle)}</span>\n            <ol class="toc-list">${tocMatch[1]}</ol>\n          </div>\n        </aside>\n        <div class="article-reading-main">`;
        out = out.replace(readingOpen, `<div class="article-container article-container-reading has-toc-aside">${asideHtml}`);
        if (out.includes(altFootClose)) {
          out = out.replace(altFootClose, '        </footer>\n        </div>\n      </div>\n    </article>');
        } else if (out.includes(footClose)) {
          out = out.replace(footClose, '      </footer>\n      </div>\n    </div>\n  </article>');
        }
      }
    }
    return out;
  };

  const indexPath = path.join(blogDir, "index.html");
  if (fs.existsSync(indexPath)) {
    fs.writeFileSync(indexPath, updateHtml(fs.readFileSync(indexPath, "utf8"), { isArticle: false, ptPath: "/blog", enPath: "/en/blog" }), "utf8");
  }
  for (const entry of fs.readdirSync(blogDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const postPath = path.join(blogDir, entry.name, "index.html");
    if (!fs.existsSync(postPath)) continue;
    fs.writeFileSync(
      postPath,
      updateHtml(fs.readFileSync(postPath, "utf8"), {
        isArticle: true,
        ptPath: `/blog/${entry.name}`,
        enPath: `/en/blog/${entry.name}`,
      }),
      "utf8"
    );
  }
}

async function main() {
  loadLocalEnv();
  const bundle = buildCssBundle();
  CSS_HASH = getCssBundleHash(bundle);
  const { source, posts: rawPosts } = await fetchSanityPosts();

  if (source === "sanity-error" && fs.existsSync(path.join(ROOT, "blog", "index.html"))) {
    console.warn("[blog] Modo offline/fallback: preservando artigos estáticos existentes e atualizando CSS/header/footer.");
    syncExistingHtmlShell("pt");
    syncExistingHtmlShell("en");
  } else {
    const posts = rawPosts
      .map(normalizePost)
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    const enPosts = await translatePostsToEn(posts, __dirname);

    writeBlogPages(posts, "pt");
    writeBlogPages(enPosts, "en");
    updateHomeIndex(posts, "pt");
    updateHomeIndex(enPosts, "en");
    updateSitemap(posts);
  }

  for (const relHome of ["index.html", "en/index.html", "design-system/index.html"]) {
    const abs = path.join(ROOT, relHome);
    if (!fs.existsSync(abs)) continue;
    const updated = fs.readFileSync(abs, "utf8").replace(
      /styles\/bundle\.min\.css\?v=[a-zA-Z0-9_-]+/g,
      `styles/bundle.min.css?v=${CSS_HASH}`
    );
    fs.writeFileSync(abs, updated, "utf8");
  }

  writeLegalPages(ROOT, {
    SITE_URL,
    ASSET_VER,
    escapeHtml,
    renderSharedHead,
    renderSharedHeader,
    renderSharedFooter,
  });
  console.log(`[blog] Build finalizado com sucesso (origem: ${source}, hash: ${CSS_HASH}, PT + EN).`);
}

main().catch((err) => {
  console.error("[blog] Erro durante o build do blog:", err);
  process.exit(1);
});
