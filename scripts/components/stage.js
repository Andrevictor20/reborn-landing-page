// Palco contínuo — temperatura da cena em camadas (crossfade de opacity) + clarão de ignição.
// Sem transforms de seção e sem disputa de propriedade com reveals: apenas ambiente.
import { isReducedMotion, motionQuery, root } from "../core/env.js";

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

const TONE_BY_SECTION = {
  inicio: "warm",
  numeros: "warm",
  projetos: "warm",
  equipe: "blueprint",
  trajetoria: "ember",
  patrocinio: "gold",
  blog: "gold",
  contato: "heat",
};
const TONE_SECTIONS = ["inicio", "numeros", "projetos", "equipe", "trajetoria", "patrocinio", "blog", "contato"];
const TONES = ["warm", "blueprint", "ember", "gold", "heat"];

export function initStageTransitions() {
  if (isReducedMotion() || (typeof window !== "undefined" && (window.innerWidth || 0) < 768)) return null;

  const patrocinio = document.getElementById("patrocinio");
  const sections = TONE_SECTIONS.map((id) => ({ id, el: document.getElementById(id) })).filter((s) => s.el);
  if (!sections.length) return null;

  // ---- Temperatura da cena (camadas com crossfade de opacity) ---------------
  const temperature = document.createElement("div");
  temperature.className = "stage-temperature";
  temperature.setAttribute("aria-hidden", "true");
  const layers = new Map();
  for (const tone of TONES) {
    const layer = document.createElement("div");
    layer.className = "stage-temperature-layer";
    layer.dataset.tone = tone;
    temperature.appendChild(layer);
    layers.set(tone, layer);
  }
  document.body.appendChild(temperature);

  // ---- Clarão de ignição ----------------------------------------------------
  const flash = document.createElement("div");
  flash.className = "stage-flash";
  flash.setAttribute("aria-hidden", "true");
  document.body.appendChild(flash);

  let vh = 800;
  const toneTops = new Map();
  let patrocinioTop = 0;
  let activeTone = "";
  let lastFlash = "";

  const measure = () => {
    vh = window.innerHeight || 800;
    const sy = window.scrollY || 0;
    for (const { id, el } of sections) {
      toneTops.set(id, el.getBoundingClientRect().top + sy);
    }
    if (patrocinio) patrocinioTop = patrocinio.getBoundingClientRect().top + sy;
  };

  const readTone = (sy) => {
    const focusY = sy + vh * 0.48;
    let tone = "warm";
    for (const { id } of sections) {
      const top = toneTops.get(id);
      if (typeof top === "number" && focusY >= top) tone = TONE_BY_SECTION[id] || tone;
    }
    return tone;
  };

  const apply = () => {
    raf = 0;
    const sy = window.scrollY || 0;

    const tone = readTone(sy);
    if (tone !== activeTone) {
      activeTone = tone;
      layers.forEach((layer, key) => layer.classList.toggle("is-active", key === tone));
    }

    let flashOpacity = 0;
    if (patrocinio) {
      const p = clamp01(1 - (patrocinioTop - sy) / vh);
      if (p > 0.001 && p < 0.999) flashOpacity = Math.pow(Math.sin(Math.PI * p), 2) * 0.1;
    }
    const flashStr = flashOpacity.toFixed(3);
    if (flashStr !== lastFlash) {
      lastFlash = flashStr;
      flash.style.opacity = flashStr;
    }
  };

  let raf = 0;
  const kick = () => {
    if (!raf) raf = window.requestAnimationFrame(apply);
  };

  const onResize = () => {
    measure();
    apply();
  };

  measure();
  apply();

  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("reborn:layout-change", onResize);
  window.addEventListener("load", onResize, { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize).catch(() => {});

  // reduced-motion ligado em tempo de execução: desfaz camadas
  const onMotionChange = () => {
    if (!motionQuery.matches) return;
    window.removeEventListener("scroll", kick);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("reborn:layout-change", onResize);
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    flash.style.opacity = "0";
    layers.forEach((layer) => layer.classList.remove("is-active"));
    root.classList.remove("stage-ready");
  };
  if (typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", onMotionChange);
  }

  return { kick };
}
