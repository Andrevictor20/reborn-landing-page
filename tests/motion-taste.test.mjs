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

test("F6: Hero recua em profundidade e estatísticas escalonam com o scroll", () => {
  const motionCss = read("styles/utilities/motion.css");
  const heroCopy = motionCss.slice(
    motionCss.indexOf("html.motion-ready .hero .hero-copy"),
    motionCss.indexOf("html.motion-ready .hero .hero-backdrop")
  );
  assert.match(heroCopy, /var\(--hero-p, 0\) \* -56px/);
  assert.match(heroCopy, /scale\(calc\(1 - var\(--hero-p, 0\) \* 0\.045\)\)/);

  const backdrop = motionCss.slice(
    motionCss.indexOf("html.motion-ready .hero .hero-backdrop"),
    motionCss.indexOf(".numbers-section .stats-band")
  );
  assert.match(backdrop, /\* 0\.085/);

  const stats = motionCss.slice(
    motionCss.indexOf(".numbers-section .stat-cell"),
    motionCss.indexOf("Sistema único de reveals")
  );
  assert.match(stats, /--stat-p:\s*clamp\(0,\s*calc\(\(var\(--hero-p, 0\) - var\(--stat-i\) \* 0\.11\) \/ 0\.67\), 1\)/);
  assert.match(stats, /:nth-child\(4\)\s*\{\s*--stat-i:\s*3;/);
  assert.match(stats, /opacity:\s*calc\(0\.28 \+ var\(--stat-p\) \* 0\.72\)/);

  const scrollJs = read("scripts/components/scroll-choreography.js");
  assert.match(scrollJs, /numbersSection\.style\.setProperty\("--hero-p", pStr\)/);
});

test("F6: Projetos dá foco ao card ativo, parallax de mídia e barra com mola", () => {
  const projectsCss = read("styles/components/projects.css");
  const stepBlock = projectsCss.slice(projectsCss.indexOf(".project-step {"), projectsCss.indexOf(".project-step::after"));
  assert.match(stepBlock, /opacity:\s*0\.4;/);
  assert.match(stepBlock, /translate3d\(0,\s*14px,\s*0\)\s*scale\(0\.96\)/);
  assert.match(projectsCss, /\.project-step\.is-active \{[^}]*transform:\s*translate3d\(0, 0, 0\) scale\(1\)/);

  const videoBlock = projectsCss.slice(
    projectsCss.indexOf(".project-stage-video {"),
    projectsCss.indexOf(".project-step[data-project=\"drone\"] .project-stage-video")
  );
  assert.equal(videoBlock.includes("transform:"), false, "parallax deve viver em bloco motion separado");
  assert.match(projectsCss, /translate3d\(calc\(\(var\(--step-progress, 0\.5\) - 0\.5\) \* -36px\), 0, 0\) scale\(1\.1\)/);
  assert.equal(
    /\.project-step:hover \.project-stage-video\s*\{[^}]*transform:/.test(projectsCss),
    false,
    "hover não deve disputar transform com o parallax"
  );
  assert.match(projectsCss, /\.projects-progress-fill\s*\{[^}]*transition:\s*transform 420ms var\(--reb-ease-back\)/);

  const tokens = read("styles/base/tokens.css");
  assert.match(tokens, /--reb-ease-back:\s*cubic-bezier\(0\.34, 1\.56, 0\.64, 1\);/);

  const projectsJs = read("scripts/components/projects.js");
  assert.match(projectsJs, /BAR_SPRING/);
  assert.match(projectsJs, /barVelocity/);
  const body = projectsJs.slice(
    projectsJs.indexOf("const updateStepProgress"),
    projectsJs.indexOf("const requestStepProgress")
  );
  assert.match(body, /--step-progress/);
  assert.equal(body.includes("getBoundingClientRect"), false);
});

test("F6: Trajetória conduz foco pela linha, parallax da mídia e rota sincronizada", () => {
  const timelineJs = read("scripts/components/timeline.js");
  assert.match(timelineJs, /--traj-focus/);
  assert.match(timelineJs, /--traj-photo-py/);
  assert.match(timelineJs, /is-swapping/);
  const syncBody = timelineJs.slice(timelineJs.indexOf("const syncTrajOnScroll"));
  assert.equal(syncBody.includes("getBoundingClientRect"), false);

  const timelineCss = read("styles/components/timeline.css");
  assert.match(timelineCss, /--traj-focus/);
  assert.match(timelineCss, /translate:\s*0 var\(--traj-photo-py, 0px\)/);
  assert.match(timelineCss, /@keyframes trajCodeSwap/);
  assert.match(timelineCss, /\.timeline-item\.is-active\s*\{[^}]*opacity:\s*1/);
  const rm = timelineCss.slice(timelineCss.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(rm, /\.timeline-item/);
  assert.match(rm, /translate:\s*none !important/);
});

test("F6: Micro-interações (lift, retrato com parallax, header suave) e transições suavizadas", () => {
  const buttonsCss = read("styles/components/buttons.css");
  assert.match(
    buttonsCss,
    /\.btn-primary:hover\s*\{[^}]*translate3d\(var\(--mag-x, 0px\), calc\(var\(--mag-y, 0px\) - 2px\), 0\)/
  );
  assert.match(buttonsCss, /\.btn-primary:hover\s*\{[^}]*box-shadow:\s*var\(--reb-shadow-btn-hover\)/);
  assert.match(buttonsCss, /\.btn-ghost:hover\s*\{[^}]*translate3d\(0, -2px, 0\)/);
  assert.match(buttonsCss, /\.btn-quiet:hover\s*\{[^}]*translate3d\(0, -1px, 0\)/);
  assert.match(buttonsCss, /@media \(hover: hover\) and \(pointer: fine\)\s*\{[\s\S]*\.btn-primary:active/);

  const teamCss = read("styles/components/team.css");
  assert.match(teamCss, /translate:\s*var\(--op-rx, 0px\) var\(--op-ry, 0px\)/);
  assert.match(teamCss, /--op-scale:\s*1\.06/);
  const teamJs = read("scripts/components/team.js");
  assert.match(teamJs, /--op-rx/);
  assert.match(teamJs, /--op-ry/);
  assert.match(teamJs, /pointermove/);

  const headerCss = read("styles/components/header.css");
  assert.match(headerCss, /transition:\s*transform 420ms var\(--reb-ease-motion\)/);
  assert.match(headerCss, /animation:\s*menuIn 320ms var\(--reb-ease-motion\)/);
  assert.match(headerCss, /animation:\s*menuOut 200ms var\(--reb-ease-ui\) both/);
  const navJs = read("scripts/components/navigation.js");
  assert.match(navJs, /finishClose\(restoreFocus\), 200\)/);

  const motionCss = read("styles/utilities/motion.css");
  const rm = motionCss.slice(motionCss.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(rm, /\.stat-cell/);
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
