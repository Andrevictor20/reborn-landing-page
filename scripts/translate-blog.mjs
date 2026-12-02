// Tradutor automático de artigos do Blog (PT-BR -> EN) com cache por hash
// Cascata: 1) Cache local (.blog-i18n-cache.json) -> 2) Gemini API (GEMINI_API_KEY) -> 3) Google Translate gtx gratuito
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const CACHE_FILENAME = ".blog-i18n-cache.json";

const EN_PILLARS = {
  noticias: { label: "News & Lab Logs", short: "News" },
  academia: { label: "Reborn Academy", short: "Academy" },
};

const EN_CATEGORIES = {
  competicoes: { label: "Competitions & Results", pillar: "noticias" },
  viagem: { label: "Travel Reports", pillar: "noticias" },
  eventos: { label: "Events & Training", pillar: "noticias" },
  "guia-competicoes": { label: "Competition Guides", pillar: "academia" },
  "robotica-pratica": { label: "Hands-on Robotics", pillar: "academia" },
};

const EN_LEVELS = {
  iniciante: { label: "Beginner", order: 1 },
  intermediario: { label: "Intermediate", order: 2 },
  avancado: { label: "Advanced", order: 3 },
};

export const EN_CALLOUT_LABELS = {
  dica: "Lab Tip",
  regra: "Arena Rule",
  resultado: "Score & Result",
  atencao: "Technical Note",
};

function formatDateEn(isoDate) {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export function hashPostSource(post) {
  const source = {
    title: post.title,
    excerpt: post.excerpt,
    tags: post.tags,
    coverAlt: post.coverImage?.alt || "",
    coverCaption: post.coverImage?.caption || "",
    authorRole: post.author?.role || "",
    authorArea: post.author?.area || "",
    authorBio: post.author?.bio || "",
    body: post.body || [],
  };
  return crypto.createHash("sha256").update(JSON.stringify(source)).digest("hex").slice(0, 16);
}

// Extrai todas as strings traduzíveis de um post mantendo os caminhos exatos para reconstrução fiel
export function extractStrings(post) {
  const entries = [];
  const push = (key, value) => {
    if (typeof value === "string" && value.trim().length > 0) {
      entries.push({ key, value });
    }
  };

  push("title", post.title);
  push("excerpt", post.excerpt);
  push("coverAlt", post.coverImage?.alt);
  push("coverCaption", post.coverImage?.caption);
  push("authorRole", post.author?.role);
  push("authorArea", post.author?.area);
  push("authorBio", post.author?.bio);

  (post.tags || []).forEach((tag, i) => push(`tag.${i}`, tag));

  (post.body || []).forEach((block, bi) => {
    if (!block || typeof block !== "object") return;
    if (block._type === "block" && Array.isArray(block.children)) {
      block.children.forEach((child, ci) => {
        if (child?._type === "span" && typeof child.text === "string" && child.text.trim()) {
          push(`body.${bi}.child.${ci}`, child.text);
        }
      });
    } else if (block._type === "image") {
      push(`body.${bi}.alt`, block.alt);
      push(`body.${bi}.caption`, block.caption);
    } else if (block._type === "callout") {
      push(`body.${bi}.title`, block.title);
      push(`body.${bi}.text`, block.text);
    } else if (block._type === "youtubeEmbed") {
      push(`body.${bi}.title`, block.title);
      push(`body.${bi}.caption`, block.caption);
    } else if (block._type === "instagramEmbed") {
      push(`body.${bi}.caption`, block.caption);
    } else if (block._type === "gallery" && Array.isArray(block.images)) {
      block.images.forEach((img, ii) => {
        push(`body.${bi}.img.${ii}.alt`, img?.alt);
        push(`body.${bi}.img.${ii}.caption`, img?.caption);
      });
    }
  });

  return entries;
}

function applyTranslatedStrings(post, translatedMap) {
  const get = (key, fallback) => {
    const val = translatedMap[key];
    return typeof val === "string" && val.trim() ? val : fallback;
  };

  const clonedBody = JSON.parse(JSON.stringify(post.body || []));
  clonedBody.forEach((block, bi) => {
    if (!block || typeof block !== "object") return;
    if (block._type === "block" && Array.isArray(block.children)) {
      block.children.forEach((child, ci) => {
        if (child?._type === "span" && typeof child.text === "string" && child.text.trim()) {
          // Preserva espaços nas bordas entre spans (negrito/links inline)
          const lead = child.text.match(/^\s*/)?.[0] || "";
          const trail = child.text.match(/\s*$/)?.[0] || "";
          const translated = get(`body.${bi}.child.${ci}`, child.text).trim();
          child.text = `${lead}${translated}${trail}`;
        }
      });
    } else if (block._type === "image") {
      block.alt = get(`body.${bi}.alt`, block.alt);
      block.caption = get(`body.${bi}.caption`, block.caption);
    } else if (block._type === "callout") {
      block.title = get(`body.${bi}.title`, block.title);
      block.text = get(`body.${bi}.text`, block.text);
    } else if (block._type === "youtubeEmbed") {
      block.title = get(`body.${bi}.title`, block.title);
      block.caption = get(`body.${bi}.caption`, block.caption);
    } else if (block._type === "instagramEmbed") {
      block.caption = get(`body.${bi}.caption`, block.caption);
    } else if (block._type === "gallery" && Array.isArray(block.images)) {
      block.images.forEach((img, ii) => {
        if (!img) return;
        img.alt = get(`body.${bi}.img.${ii}.alt`, img.alt);
        img.caption = get(`body.${bi}.img.${ii}.caption`, img.caption);
      });
    }
  });

  const catInfo = EN_CATEGORIES[post.category] || { label: post.categoryLabel, pillar: post.pillar };
  const pillarInfo = EN_PILLARS[post.pillar] || { label: post.pillarLabel, short: post.pillarShort };
  const levelInfo = post.level ? EN_LEVELS[post.level] : null;

  return {
    ...post,
    title: get("title", post.title),
    excerpt: get("excerpt", post.excerpt),
    tags: (post.tags || []).map((tag, i) => get(`tag.${i}`, tag)),
    categoryLabel: catInfo.label,
    pillarLabel: pillarInfo.label,
    pillarShort: pillarInfo.short,
    levelLabel: levelInfo ? levelInfo.label : "",
    dateFormatted: formatDateEn(post.publishedAt) || post.dateFormatted,
    coverImage: {
      ...post.coverImage,
      alt: get("coverAlt", post.coverImage?.alt || ""),
      caption: get("coverCaption", post.coverImage?.caption || ""),
    },
    author: {
      ...post.author,
      role: get("authorRole", post.author?.role || ""),
      area: get("authorArea", post.author?.area || ""),
      bio: get("authorBio", post.author?.bio || ""),
    },
    body: clonedBody,
  };
}

// 1) Gemini API (alta qualidade editorial) quando GEMINI_API_KEY está configurada
async function translateBatchWithGemini(entries, apiKey) {
  const payload = Object.fromEntries(entries.map((e) => [e.key, e.value]));
  const prompt = [
    "Translate the JSON values below from Brazilian Portuguese (pt-BR) to natural, crisp American English for a competitive university robotics team blog (Reborn MOVIEMA).",
    "Rules:",
    "- Keep all JSON keys identical.",
    "- Keep proper nouns and brand names untranslated: Reborn, MOVIEMA, IEMA, FIRA Brasil, FIRA, OMR, MRC Brasil, RoboSummit, SKA, Oxygeni Hub, OXYBOTS, LARA League, FSADU, São Luís, Maranhão, Conde (PB), Isabella Adler, Wanderson Aguiar, José Nascimento.",
    "- Preserve technical robotics terms accurately (PID, OpenCV, SLAM, Stanley, MPC, IMU, LiPo, CAD, PCB).",
    "- Return ONLY valid JSON with the same keys.",
    "",
    JSON.stringify(payload),
  ].join("\n");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini empty response");
  return JSON.parse(text);
}

// 2) Fallback gratuito sem chave via MyMemory API (<= 450 chars por requisição, concorrência controlada)
function splitForMyMemory(text, maxLen = 450) {
  if (text.length <= maxLen) return [text];
  const chunks = [];
  let rest = text;
  while (rest.length > maxLen) {
    let cut = rest.lastIndexOf(". ", maxLen);
    if (cut < maxLen * 0.4) cut = rest.lastIndexOf(" ", maxLen);
    if (cut <= 0) cut = maxLen;
    else cut += 1;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

async function translateSingleMyMemory(text) {
  const chunks = splitForMyMemory(text, 450);
  const translatedChunks = [];
  for (const chunk of chunks) {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=pt-BR|en&de=reborn.moviema@gmail.com`;
    const res = await fetch(url, { headers: { "User-Agent": "RebornBlogBuilder/1.0" } });
    if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
    const data = await res.json();
    if (data?.responseStatus !== 200 || data?.quotaFinished) {
      throw new Error(`MyMemory status ${data?.responseStatus || "quota"}`);
    }
    const out = String(data?.responseData?.translatedText || "").trim();
    if (!out || /MYMEMORY WARNING/i.test(out)) throw new Error("MyMemory quota warning");
    translatedChunks.push(out);
  }
  return translatedChunks.join(" ");
}

async function translateBatchWithMyMemory(entries) {
  const result = {};
  let succeeded = 0;
  const CONCURRENCY = 2;
  let idx = 0;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const worker = async () => {
    while (idx < entries.length) {
      const current = entries[idx++];
      const raw = current.value.trim();
      // Evita desperdiçar cota traduzindo apenas números, datas curtas ou nomes próprios puros
      if (raw.length <= 2 || /^[\d\s.,:/\-+()°'"%]+$/.test(raw)) {
        result[current.key] = current.value;
        succeeded += 1;
        continue;
      }
      try {
        result[current.key] = await translateSingleMyMemory(raw);
        succeeded += 1;
      } catch {
        result[current.key] = current.value;
      }
      await sleep(120);
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, entries.length) }, worker));
  if (succeeded < entries.length * 0.5) {
    throw new Error(`Apenas ${succeeded}/${entries.length} trechos traduzidos`);
  }
  return result;
}

export async function translatePostsToEn(posts, scriptsDir) {
  const cachePath = path.join(scriptsDir, CACHE_FILENAME);
  let cache = {};
  if (fs.existsSync(cachePath)) {
    try {
      cache = JSON.parse(fs.readFileSync(cachePath, "utf8"));
    } catch {
      cache = {};
    }
  }

  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  let cacheDirty = false;
  let translatedCount = 0;
  let cachedCount = 0;

  const enPosts = [];
  for (const post of posts) {
    const hash = hashPostSource(post);
    const cached = cache[post.slug];

    if (cached && cached.hash === hash && cached.strings) {
      cachedCount += 1;
      enPosts.push(applyTranslatedStrings(post, cached.strings));
      continue;
    }

    const entries = extractStrings(post);
    let translatedMap = null;

    let didTranslate = false;

    if (geminiKey) {
      try {
        translatedMap = await translateBatchWithGemini(entries, geminiKey);
        didTranslate = true;
        console.log(`[blog-i18n] Traduzido via Gemini: ${post.slug}`);
      } catch (err) {
        console.warn(`[blog-i18n] Gemini falhou em ${post.slug} (${err.message}); usando fallback gratuito.`);
      }
    }

    if (!translatedMap) {
      try {
        translatedMap = await translateBatchWithMyMemory(entries);
        didTranslate = true;
        console.log(`[blog-i18n] Traduzido automaticamente (EN): ${post.slug}`);
      } catch (err) {
        console.warn(`[blog-i18n] Tradução indisponível para ${post.slug} (${err.message}); mantendo cache/original sem sobrescrever cache.`);
        translatedMap = cached?.strings || {};
      }
    }

    if (didTranslate) {
      cache[post.slug] = { hash, updatedAt: new Date().toISOString(), strings: translatedMap };
      cacheDirty = true;
      translatedCount += 1;
    }
    enPosts.push(applyTranslatedStrings(post, translatedMap));
  }

  if (cacheDirty) {
    try {
      fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2) + "\n", "utf8");
    } catch (err) {
      console.warn(`[blog-i18n] Não foi possível salvar cache: ${err.message}`);
    }
  }

  console.log(`[blog-i18n] EN pronto: ${cachedCount} do cache, ${translatedCount} traduzido(s) agora.`);
  return enPosts;
}
