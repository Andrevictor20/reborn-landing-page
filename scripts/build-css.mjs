// Gera styles/bundle.min.css a partir dos módulos em styles/ na ordem exata de cascata
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const CSS_FILES = [
  { file: "styles/base/fonts.css", layer: "base" },
  { file: "styles/base/tokens.css", layer: "base" },
  { file: "styles/base/reset.css", layer: "reset" },
  { file: "styles/components/rails.css", layer: "components" },
  { file: "styles/components/magic-card.css", layer: "components" },
  { file: "styles/components/buttons.css", layer: "components" },
  { file: "styles/components/header.css", layer: "components" },
  { file: "styles/components/hero.css", layer: "components" },
  { file: "styles/components/stats.css", layer: "components" },
  { file: "styles/components/sections.css", layer: "components" },
  { file: "styles/components/projects.css", layer: "components" },
  { file: "styles/components/team.css", layer: "components" },
  { file: "styles/components/timeline.css", layer: "components" },
  { file: "styles/components/support.css", layer: "components" },
  { file: "styles/components/blog.css", layer: "components" },
  { file: "styles/components/contact.css", layer: "components" },
  { file: "styles/components/footer.css", layer: "components" },
  { file: "styles/components/consent.css", layer: "components" },
  { file: "styles/components/legal.css", layer: "components" },
  { file: "styles/components/skeleton.css", layer: "components" },
  { file: "styles/utilities/responsive.css", layer: "utilities" },
  { file: "styles/utilities/bridges.css", layer: "utilities" },
  { file: "styles/utilities/motion.css", layer: "utilities" },
  { file: "styles/utilities/stage.css", layer: "utilities" },
  { file: "styles/utilities/team-editorial.css", layer: "utilities" },
  { file: "styles/utilities/themes.css", layer: "utilities" },
];

// Minificador seguro que preserva strings, url(), calc() e espaços em expressões CSS modernas
function minifyCss(input) {
  const strings = [];
  const placeholder = (i) => `__CSS_STR_${i}__`;

  // 1. Protege strings entre aspas ("..." e '...') antes de remover comentários/espaços
  let out = input.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (match) => {
    const idx = strings.length;
    strings.push(match);
    return placeholder(idx);
  });

  // 2. Remove comentários /* ... */
  out = out.replace(/\/\*[\s\S]*?\*\//g, "");

  // 3. Normaliza quebras de linha e múltiplos espaços
  out = out.replace(/\s+/g, " ");

  // 4. Remove espaços seguros ao redor de delimitadores estruturais (sem tocar em +/- de calc())
  out = out.replace(/\s*\{\s*/g, "{");
  out = out.replace(/\s*\}\s*/g, "}");
  out = out.replace(/\s*;\s*/g, ";");
  out = out.replace(/;\}/g, "}");
  out = out.replace(/\s*,\s*/g, ",");
  out = out.replace(/:\s+/g, ":");

  // 5. Restaura espaços obrigatórios após ':' em pseudo-seletores? Não necessário;
  //    mas restaura espaços em custom properties vazias (--in-oklab: ;)
  out = out.replace(/--in-oklab:;/g, "--in-oklab: ;");

  // 6. Restaura strings protegidas
  out = out.replace(/__CSS_STR_(\d+)__/g, (_, i) => strings[Number(i)]);

  return out.trim();
}

const BLOG_DEDICATED_MARKER = "/* ---------- 2. PÁGINA DEDICADA (/blog) ---------- */";

function buildChunkList({ homeOnly = false } = {}) {
  const chunks = ["/* Hallmark · built: the project · redesign: polish · modes: light+dark */\n"];
  chunks.push("@layer reset,base,components,utilities;");

  for (const { file, layer } of CSS_FILES) {
    if (homeOnly && file === "styles/components/legal.css") continue;
    let raw = fs.readFileSync(path.join(ROOT, file), "utf8");
    if (homeOnly && file === "styles/components/blog.css") {
      const cutIdx = raw.indexOf(BLOG_DEDICATED_MARKER);
      if (cutIdx !== -1) raw = raw.slice(0, cutIdx);
    }
    raw = raw.replaceAll("../../assets/fonts/", "/assets/fonts/");
    raw = raw.replace(/url\(\s*(['"]?)(?:\.\.\/)+assets\//g, "url($1/assets/");
    const min = minifyCss(raw);
    chunks.push(`@layer ${layer}{${min}}`);
  }

  return chunks.join("");
}

export function buildCssBundle() {
  const bundle = buildChunkList({ homeOnly: false });
  const outPath = path.join(ROOT, "styles/bundle.min.css");
  fs.writeFileSync(outPath, bundle, "utf8");
  console.log(`Generated ${path.relative(ROOT, outPath)} (${(Buffer.byteLength(bundle) / 1024).toFixed(1)} KB)`);

  const homeBundle = buildChunkList({ homeOnly: true });
  const homeOutPath = path.join(ROOT, "styles/bundle-home.min.css");
  fs.writeFileSync(homeOutPath, homeBundle, "utf8");
  console.log(`Generated ${path.relative(ROOT, homeOutPath)} (${(Buffer.byteLength(homeBundle) / 1024).toFixed(1)} KB)`);

  return bundle;
}

export function getCssBundleHash(bundle) {
  const src = typeof bundle === "string" ? bundle : fs.readFileSync(path.join(ROOT, "styles/bundle.min.css"), "utf8");
  return crypto.createHash("sha256").update(src).digest("hex").slice(0, 8);
}

export function getHomeCssBundleHash() {
  const src = fs.readFileSync(path.join(ROOT, "styles/bundle-home.min.css"), "utf8");
  return crypto.createHash("sha256").update(src).digest("hex").slice(0, 8);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  buildCssBundle();
}
