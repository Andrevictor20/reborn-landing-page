// Sincroniza assets, estilos compilados e scripts ES públicos para public/ antes do build Astro.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");

const SKIP_ASSETS_DIRS = new Set(["source"]);
const SKIP_SCRIPTS_FILES = new Set([
  "build-blog.mjs",
  "build-css.mjs",
  "build-legal.mjs",
  "translate-blog.mjs",
  "sync-public.mjs",
  ".blog-i18n-cache.json",
]);

function copyDirFiltered(src, dest, { skipDirs = new Set(), skipFiles = new Set() } = {}) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.isDirectory() && skipDirs.has(entry.name)) continue;
    if (!entry.isDirectory() && skipFiles.has(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirFiltered(s, d, { skipDirs, skipFiles });
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

fs.rmSync(PUBLIC_DIR, { recursive: true, force: true });
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

// Arquivos raiz estáticos
for (const f of ["favicon.ico", "robots.txt", "llms.txt", "site.webmanifest", "sitemap.xml"]) {
  const src = path.join(ROOT, f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(PUBLIC_DIR, f));
}

// Assets (sem arquivos-fonte brutos de vídeo)
copyDirFiltered(path.join(ROOT, "assets"), path.join(PUBLIC_DIR, "assets"), {
  skipDirs: SKIP_ASSETS_DIRS,
});

// Scripts públicos (ES Modules nativos servidos sob script-src 'self')
copyDirFiltered(path.join(ROOT, "scripts"), path.join(PUBLIC_DIR, "scripts"), {
  skipFiles: SKIP_SCRIPTS_FILES,
});

// CSS bundles compilados pelo scripts/build-css.mjs
const stylesOut = path.join(PUBLIC_DIR, "styles");
fs.mkdirSync(stylesOut, { recursive: true });
for (const f of ["bundle.min.css", "bundle-home.min.css"]) {
  const src = path.join(ROOT, "styles", f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(stylesOut, f));
}

console.log("[sync:public] public/ sincronizado com sucesso.");
