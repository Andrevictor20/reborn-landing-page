import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const lineCount = (rel) => read(rel).replace(/\n$/, "").split("\n").length;

test("Single-owner de motion: sem continuity.css, sem SDA duplicado e sem __stageDebug", () => {
  const css = read("styles/bundle.min.css");
  for (const token of [
    "rebHeroExit",
    "rebChapterEnter",
    "rebHeadExit",
    "sdaWaveUp",
    "sdaStageDepth",
    "sdaTimelineGlide",
    "sdaStepFocus",
    "sdaColLeft",
    "sdaColRight",
    "--reb-continuity-ease",
    ".reveal-item",
  ]) {
    assert.equal(css.includes(token), false, `bundle.min.css não deve conter ${token}`);
  }

  assert.equal(exists("styles/utilities/continuity.css"), false, "continuity.css deve ser removido");

  for (const rel of [
    "scripts/components/scroll-choreography.js",
    "scripts/components/stage.js",
    "scripts/components/timeline.js",
  ]) {
    assert.equal(read(rel).includes("__stageDebug"), false, `${rel} não deve expor __stageDebug`);
  }

  const scrollJs = read("scripts/components/scroll-choreography.js");
  assert.equal(scrollJs.includes("revealItems"), false, "reveals devem viver apenas em cinemaReveals");
  assert.equal(scrollJs.includes("projectsSticky"), false, "Projetos não deve ser observado pelo scroll-choreography");

  const stageCss = read("styles/utilities/stage.css");
  assert.equal(stageCss.includes("stage-deck"), false, "camadas antigas de Blog devem sumir");
  assert.equal(stageCss.includes("stage-under"), false, "camadas antigas de Contato devem sumir");

  for (const file of ["index.html", "en/index.html"]) {
    assert.equal(read(file).includes("reveal-item"), false, `${file} não deve usar .reveal-item`);
  }
});

test("Compositor-only: sweep sem left, label sem letter-spacing, temperatura por opacity e cursor por scale", () => {
  const bridges = read("styles/utilities/bridges.css");
  const sweep = bridges.slice(bridges.indexOf("@keyframes sdaBridgeSweep"), bridges.indexOf("@keyframes sdaBridgeLabel"));
  assert.equal(sweep.includes("left:"), false, "sdaBridgeSweep não deve animar left");
  assert.match(sweep, /translate:\s*-36vw 0/);
  assert.match(sweep, /translate:\s*36vw 0/);

  const label = bridges.slice(bridges.indexOf("@keyframes sdaBridgeLabel"), bridges.indexOf("@keyframes sdaMediaParallax"));
  assert.equal(label.includes("letter-spacing"), false, "sdaBridgeLabel não deve animar letter-spacing");

  const stageCss = read("styles/utilities/stage.css");
  assert.match(stageCss, /\.stage-temperature-layer\s*\{[^}]*transition:\s*opacity 900ms var\(--reb-ease-motion\)/);
  assert.equal(stageCss.includes("transition: background-color"), false, "temperatura deve usar crossfade de opacity");
  assert.equal(/\.stage-flash\s*\{[^}]*will-change/.test(stageCss), false, "flash não deve reservar will-change");

  const motionCss = read("styles/utilities/motion.css");
  const cursorBlock = motionCss.slice(motionCss.indexOf(".custom-cursor-ring"), motionCss.indexOf(".custom-cursor.is-hover"));
  assert.match(cursorBlock, /--cursor-scale:/);
  assert.equal(/transition:[^;]*(width|height|margin)/.test(cursorBlock), false, "cursor deve animar apenas por transform/scale");
  assert.match(motionCss, /transform: translate3d\(var\(--rx,[^)]*\)[^;]*scale\(calc\(var\(--cursor-scale\) \* var\(--cursor-press\)\)\)/);
});

test("Tokens de motion: curvas, durações, stagger e View Transitions alinhados", () => {
  const tokens = read("styles/base/tokens.css");
  assert.match(tokens, /--reb-ease-motion:\s*cubic-bezier\(0\.16, 1, 0\.3, 1\);/);
  assert.match(tokens, /--reb-ease-ui:\s*cubic-bezier\(0\.4, 0, 0\.2, 1\);/);
  assert.match(tokens, /--reb-dur-3:\s*600ms/);
  assert.match(tokens, /--reb-dur-4:\s*780ms/);
  assert.match(tokens, /--reb-vt-in:\s*520ms/);
  assert.match(tokens, /--reb-vt-out:\s*320ms/);
  assert.match(tokens, /--reb-stagger:\s*75ms/);

  const css = read("styles/bundle.min.css");
  assert.match(css, /--reb-vt-in:520ms/);
  assert.match(css, /--reb-vt-out:320ms/);
  assert.match(css, /--reb-stagger:75ms/);

  const split = read("scripts/core/headline-split.js");
  assert.match(split, /--word-stagger/);
  assert.match(split, /Math\.min\(28,\s*240 \/ \(total - 1\)\)/);

  const tx = read("scripts/components/page-transitions.js");
  assert.match(tx, /FALLBACK_LEAVE_MS = 320/);
  assert.match(tx, /FALLBACK_ENTER_MS = 520/);
});

test("Reveals contidos e Trajetória despinada", () => {
  const scrollJs = read("scripts/components/scroll-choreography.js");
  assert.match(scrollJs, /timelineWrap\.style\.setProperty\("--reb-timeline"/);

  const timelineJs = read("scripts/components/timeline.js");
  assert.equal(timelineJs.includes("--stage-runway"), false, "Trajetória não deve ter runway");
  assert.equal(timelineJs.includes("isPinnedMode"), false, "Trajetória não deve ter modo pinado");
  assert.match(timelineJs, /reborn:scroll-to/);

  const responsive = read("styles/utilities/responsive.css");
  assert.equal(responsive.includes(".section-traj"), false, "responsive não deve pinar Trajetória");
  assert.match(responsive, /\.section-projects\s*\{\s*height: var\(--stage-runway/);
  assert.equal(/\.section-traj\{[^}]*--stage-runway/.test(read("styles/bundle.min.css")), false);

  const timelineCss = read("styles/components/timeline.css");
  assert.match(timelineCss, /\.route-map \{[^}]*position: sticky/);
  assert.equal(timelineCss.includes(".reveal-item"), false);

  const motionCss = read("styles/utilities/motion.css");
  assert.equal(motionCss.includes("@supports not"), false, "reveals devem viver fora de @supports not");
  assert.match(motionCss, /\.reveal-word-mask/);
  assert.match(motionCss, /html\.motion-ready \[data-reveal="up"\]/);
  assert.match(motionCss, /html\.motion-ready \[data-reveal="scale"\]/);

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.equal((html.match(/class="timeline-item/g) || []).length, 12, `${file} deve manter os 12 itens da Trajetória`);
    assert.equal((html.match(/data-reveal=/g) || []).length, 10, `${file} deve manter reveals apenas nas seções-chave`);
    assert.match(html, /class="stats-strip"[^>]*data-reveal="up"/);
    assert.match(html, /class="blog-editorial-split"[^>]*data-reveal="up"/);
    assert.equal(
      /class="[^"]*(stat-cell|support-col|timeline-item|blog-lead-story|blog-index-item|blog-home-footer)[^"]*"[^>]*data-reveal/.test(html),
      false,
      `${file} não deve ter reveal em células, colunas, itens da timeline ou cartões do blog`
    );
    assert.equal(
      /class="[^"]*(projects-rail-bar|team-sys-toolbar|team-subsystem-panel)[^"]*"[^>]*data-reveal/.test(html),
      false,
      `${file} não deve ter reveal em barras/painéis`
    );
  }

  const buildBlog = read("scripts/build-blog.mjs");
  assert.match(buildBlog, /blog-editorial-split[^>]*data-reveal="up"/);
  assert.equal(buildBlog.includes("blog-lead-story magic-card\" data-spotlight data-reveal"), false);
  assert.equal(buildBlog.includes("blog-index-item magic-card\" data-spotlight data-reveal"), false);
  assert.equal(buildBlog.includes("blog-home-footer\" data-reveal"), false);
  assert.equal(buildBlog.includes("blog-empty-home\" data-reveal"), false);
});

test("Seam de cor: fundo da Equipe em camadas mascaradas com fade vertical", () => {
  const stageCss = read("styles/utilities/stage.css");
  const iris = stageCss.slice(stageCss.indexOf("html.stage-ready .iris-stage"), stageCss.indexOf("/* ---------- Clarão de ignição"));
  assert.equal(iris.includes("background"), false, "iris-stage não deve ter fundo opaco: ele corta a atmosfera e o halo da ponte");
  assert.match(iris, /z-index:\s*5/);

  const teamCss = read("styles/components/team.css");
  const baseBlock = teamCss.slice(teamCss.indexOf(".section-team {"), teamCss.indexOf(".section-team::before"));
  assert.match(baseBlock, /background-color:\s*var\(--reb-field\)/);
  assert.equal(baseBlock.includes("background-image"), false, "background-image sai do bloco base para o pseudo-elemento");
  assert.equal(baseBlock.includes("background-size"), false, "background-size sai do bloco base para o pseudo-elemento");

  const before = teamCss.slice(teamCss.indexOf(".section-team::before"), teamCss.indexOf(".section-team > .container"));
  assert.match(before, /position:\s*absolute;\s*inset:\s*0;/);
  assert.match(before, /background-image:/);
  assert.match(before, /radial-gradient\(ellipse 64% 52%/);
  assert.match(before, /linear-gradient\(to right,/);
  assert.match(before, /linear-gradient\(to bottom,/);
  assert.match(before, /-webkit-mask-image:\s*linear-gradient\(180deg,\s*transparent 0%,/);
  assert.match(before, /mask-image:\s*linear-gradient\(180deg,\s*transparent 0%,/);
  assert.match(before, /var\(--reb-mask-opaque\)\s*12%/);
  assert.match(before, /var\(--reb-mask-opaque\)\s*88%,?\s*transparent 100%\)/);

  const css = read("styles/bundle.min.css");
  assert.match(css, /\.section-team::before\{[^}]*mask-image:linear-gradient\(180deg,transparent 0%/);
});

test("Reduced motion desliga animações e mantém conteúdo visível", () => {
  const motionCss = read("styles/utilities/motion.css");
  const rm = motionCss.slice(motionCss.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(rm, /\.custom-cursor \{ display: none !important; \}/);
  assert.match(rm, /\[data-reveal\]/);
  assert.match(rm, /opacity: 1 !important/);
  assert.match(rm, /\.scene-video \{ display: none !important; \}/);

  const bridges = read("styles/utilities/bridges.css");
  const brm = bridges.slice(bridges.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(brm, /\.bridge-beam \{[^}]*animation: none !important/);
  assert.match(brm, /\.bridge-label \{[^}]*animation: none !important/);
  assert.match(brm, /\.footer-wordmark \{ transform: none !important; \}/);

  const stageCss = read("styles/utilities/stage.css");
  assert.match(stageCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.stage-flash \{ display: none !important; \}/);
  assert.match(read("scripts/components/stage.js"), /isReducedMotion\(\)/);
});

test("Módulos de motion permanecem abaixo de 500 linhas e entram no build", () => {
  const modules = [
    "scripts/components/scroll-choreography.js",
    "scripts/components/page-transitions.js",
    "scripts/components/stage.js",
    "scripts/components/timeline.js",
    "scripts/components/navigation.js",
    "scripts/core/headline-split.js",
    "scripts/core/scrollbar.js",
    "scripts/core/anchor-scroll.js",
    "scripts/core/lang-swap.js",
    "scripts/core/atmosphere.js",
    "styles/utilities/motion.css",
    "styles/utilities/bridges.css",
    "styles/utilities/stage.css",
    "styles/utilities/responsive.css",
  ];
  for (const rel of modules) {
    const lines = lineCount(rel);
    assert.ok(lines < 500, `${rel} deve ter menos de 500 linhas (tem ${lines})`);
  }

  const buildCss = read("scripts/build-css.mjs");
  assert.match(buildCss, /styles\/utilities\/bridges\.css/);
  assert.equal(buildCss.includes("continuity.css"), false, "build-css não deve referenciar continuity.css");

  const mainCss = read("styles/main.css");
  assert.match(mainCss, /@import url\("\.\/utilities\/bridges\.css"\) layer\(utilities\);/);

  const css = read("styles/bundle.min.css");
  assert.match(css, /\.section-bridge\{/);
  assert.match(css, /\.stage-temperature-layer\{/);
  assert.match(css, /--word-stagger/);
});
