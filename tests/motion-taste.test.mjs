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
    assert.equal((html.match(/data-reveal=/g) || []).length, 13, `${file} deve manter reveals apenas nas seções-chave e nos 3 containers de vídeo`);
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
    "scripts/components/scroll-motion.js",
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

test("Coreografia completa: split mascarado, scrub, bento, contato e sticky stacking com progressive enhancement", () => {
  const tokens = read("styles/base/tokens.css");
  for (const token of [
    "--ease-out-expo:",
    "--ease-out-quart:",
    "--ease-out-cubic:",
    "--ease-in-out-cubic:",
    "--ease-in-out-quart:",
  ]) {
    assert.ok(tokens.includes(token), `tokens devem definir ${token}`);
  }

  const split = read("scripts/core/headline-split.js");
  assert.match(split, /MASKED_CHAR_LIMIT = 35/);
  assert.match(split, /setAttribute\("aria-hidden", "true"\)/);
  assert.match(split, /setAttribute\("aria-label", rawText\)/);
  assert.match(split, /:not\(\[data-split-text\]\)/);
  assert.match(split, /data-split-source|splitSource/);
  assert.match(split, /MASKED_CHAR_STAGGER = "20ms"/);
  assert.match(split, /MASKED_WORD_STAGGER = "40ms"/);

  const scrollMotion = read("scripts/components/scroll-motion.js");
  assert.match(scrollMotion, /threshold: 0\.12/);
  assert.match(scrollMotion, /vh \* 0\.78/);
  assert.match(scrollMotion, /vh \* 0\.42/);
  assert.match(scrollMotion, /is-bento-pending/);
  assert.match(scrollMotion, /is-contact-pending/);
  assert.match(scrollMotion, /is-scrub-ready/);
  assert.match(scrollMotion, /is-stack-held/);
  assert.match(scrollMotion, /min-height: 681px/);
  assert.doesNotMatch(scrollMotion, /min-width: 901px.*pointer: fine/);
  assert.match(scrollMotion, /ambient-paused/);
  assert.match(scrollMotion, /isReducedMotion\(\)/);
  assert.equal(scrollMotion.includes("filter"), false, "motion nunca deve animar filter");

  const motionCss = read("styles/utilities/motion.css");
  assert.match(motionCss, /opacity: calc\(0\.22 \+ 0\.78 \* var\(--scrub-p, 0\)\)/);
  assert.match(motionCss, /\[data-split-text\]\.is-split-ready \.split-mask/);
  assert.match(motionCss, /\[data-bento\]\.is-bento-pending/);
  assert.match(motionCss, /html\.ambient-paused \[data-scrub-words\] \.scrub-word/);
  assert.equal(/html\.motion-ready \[data-reveal\]\[data-contact-reveal\]\s*\{[^}]*opacity:\s*0;/.test(motionCss), false, "contato só esconde com classe JS");

  const bridges = read("styles/utilities/bridges.css");
  assert.match(bridges, /html\.motion-ready #numeros\.is-stack-held/);
  assert.match(bridges, /html\.motion-ready #trajetoria\.is-stack-held/);
  assert.match(bridges, /@media \(min-height: 681px\) and \(prefers-reduced-motion: no-preference\)/);
  assert.equal(bridges.includes(".hero-stage.is-stack-held"), false, "hero deve fluir contínuo com os números");
  assert.match(scrollMotion, /held: "#numeros", front: "#projetos"/);
  const stackBlock = bridges.slice(bridges.indexOf("Sticky Stacking"), bridges.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.equal(stackBlock.includes(".project-step"), false, "sticky stacking só em Números→Projetos e Trajetória→Patrocínio");
  assert.equal(stackBlock.includes(".iris-stage"), false, "sticky stacking não deve depender de .iris-stage");

  const timelineCss = read("styles/components/timeline.css");
  assert.match(timelineCss, /@media \(max-width: 1023px\)\s*\{\s*#trajetoria \.section-head\s*\{[\s\S]*?position: sticky/);
  assert.match(timelineCss, /transform: scaleY\(var\(--traj-track-scale, 1\)\); transform-origin: bottom/);

  // Grade da Equipe com reveal suave (referência Wallnut: fade + 15% de subida, 1s, delay 0.4s)
  const gridJs = read("scripts/components/scroll-motion.js");
  assert.match(gridJs, /function setupTeamGridReveal/);
  assert.match(gridJs, /is-grid-pending/);
  assert.match(gridJs, /rootMargin: "0px 0px -5% 0px"/);
  assert.match(motionCss, /\.team-arch-cell\.is-grid-pending/);
  assert.match(motionCss, /\.team-arch-cell\.is-grid-in/);
  assert.match(motionCss, /reb-grid-rise 1000ms var\(--ease-out-cubic\) 400ms both/);
  assert.match(motionCss, /@keyframes reb-grid-rise/);
  assert.match(motionCss, /html\.ambient-paused #equipe \.team-arch-cell\.is-grid-pending/);

  const langJs = read("scripts/core/lang-swap.js");
  assert.match(langJs, /syncScrubWords/);
  assert.match(langJs, /syncMaskedSplit/);
  assert.match(langJs, /reborn:layout-change/);
  assert.match(scrollMotion, /reborn:layout-change/);
  assert.match(scrollMotion, /reborn:lang/);
  assert.match(scrollMotion, /offsetHeight/);
  assert.match(motionCss, /:where\(html\.motion-ready\) :where\(:is\(button, a, input, select, textarea, summary\)\)/);

  const themes = read("styles/utilities/themes.css");
  assert.match(themes, /h2\.is-split-ready \.split-unit/);
  assert.match(themes, /\.section-support h2\.is-split-ready \.split-unit/);

  const continuity = read("scripts/components/continuity-lab.js");
  assert.match(continuity, /!el\.hasAttribute\("data-bento"\)/, "bento não deve disputar com kinetic-enter");
  assert.match(motionCss, /html\.ambient-paused \.kinetic-enter/);
  assert.match(motionCss, /html\.ambient-paused \.project-step-body/);
  assert.match(motionCss, /\.split-group\s*\{[^}]*white-space:\s*nowrap/);

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.equal((html.match(/data-split-text/g) || []).length, 5, `${file}: 5 títulos mascarados`);
    assert.equal((html.match(/data-scrub-words/g) || []).length, 1, `${file}: 1 manifesto scrub`);
    assert.equal((html.match(/data-contact-reveal/g) || []).length, 1, `${file}: 1 contato`);
    assert.equal((html.match(/ data-bento(?=[ >])/g) || []).length, 11, `${file}: 11 itens bento`);
  }
});

test("Layout mobile: footer em duas colunas, canais compactos e Trajetória contida sob a topbar", () => {
  const responsive = read("styles/utilities/responsive.css");
  assert.match(responsive, /\.footer-grid\s*\{\s*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);\s*gap: 24px 18px/);
  assert.match(responsive, /\.footer-col-brand,\s*\.footer-col-contact\s*\{\s*grid-column: 1 \/ -1/);

  const contact = read("styles/components/contact.css");
  const compactContact = contact.slice(contact.indexOf("@media (max-width: 639px)"));
  assert.match(compactContact, /\.contact-channels\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*row/);
  assert.match(compactContact, /\.contact-channel-item\s*\{[^}]*width:\s*56px;[^}]*border:\s*0;[^}]*border-radius:\s*var\(--reb-radius-pill\)/);
  assert.match(compactContact, /\.contact-channel-text\s*\{\s*display:\s*none/);
  assert.match(compactContact, /\.contact-channel-arrow\s*\{\s*display:\s*none/);
  assert.match(compactContact, /\.contact-topic-pills\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);

  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    assert.match(html, /class="contact-channel-item"[^>]*aria-label="[^"]+"/);
  }

  const timeline = read("styles/components/timeline.css");
  const mobileHead = timeline.slice(timeline.indexOf("/* No mobile, o título permanece"));
  assert.match(mobileHead, /top:\s*calc\(var\(--reb-header-h\) \+ 8px\)/);
  assert.match(mobileHead, /background:\s*color-mix\(in oklab, var\(--reb-chapter-warm\) 84%, var\(--reb-field\)\)/);
  assert.match(mobileHead, /@media \(max-width: 1023px\) and \(prefers-reduced-motion: no-preference\)\s*\{\s*#trajetoria \.timeline-item\s*\{\s*opacity: var\(--traj-exit-clearance, 1\)/);
  const timelineJs = read("scripts/components/timeline.js");
  assert.match(timelineJs, /const itemBottomInView = itemTopInView \+ item\.height/);
  assert.match(timelineJs, /\(itemBottomInView - fadeEnd\) \/ \(fadeStart - fadeEnd\)/);
  assert.match(timelineJs, /item\.el\.style\.setProperty\("--traj-exit-clearance", exitClearanceStr\)/);
  assert.match(responsive, /#trajetoria\s*\{\s*padding-top: calc\(var\(--reb-header-h\) \+ 24px\);\s*padding-bottom: clamp\(140px, 24svh, 220px\)/);
  assert.match(contact, /\.join-section\s*\{\s*padding-top: calc\(var\(--reb-header-h\) \+ 24px\)/);
  const bridges = read("styles/utilities/bridges.css");
  assert.match(bridges, /top:\s*min\(0px,\s*calc\(100svh - var\(--stack-h, 100svh\)\)\)/);
});
