// Palco contínuo — transições geométricas entre capítulos controladas por um único
// relógio (scroll), com leitura antes de escrita, lerp por frame e limpeza em t>=1.
// Não toca em conteúdo, tokens ou no design: apenas geometria de entrada das seções.
import { isReducedMotion, motionQuery, root } from "../core/env.js";
import { createPhoenixFlight } from "./phoenix-flight.js?v=1";

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ez = (t) => 1 - Math.pow(1 - t, 3);
const smooth = (t) => t * t * (3 - 2 * t);

function createWriter() {
  const cache = new WeakMap();
  return function write(el, prop, value) {
    if (!el) return;
    let memo = cache.get(el);
    if (!memo) {
      memo = Object.create(null);
      cache.set(el, memo);
    }
    if (memo[prop] === value) return;
    memo[prop] = value;
    if (prop.charCodeAt(0) === 45) el.style.setProperty(prop, value);
    else el.style[prop] = value;
  };
}

function createAttrWriter() {
  const cache = new WeakMap();
  return function setAttr(el, name, value) {
    if (!el) return;
    let memo = cache.get(el);
    if (!memo) {
      memo = Object.create(null);
      cache.set(el, memo);
    }
    const next = String(value);
    if (memo[name] === next) return;
    memo[name] = next;
    el.setAttribute(name, next);
  };
}

function toggleClass(el, cls, on) {
  if (!el) return;
  if (el.classList.contains(cls) !== on) el.classList.toggle(cls, on);
}

export function initStageTransitions() {
  if (isReducedMotion()) return null;

  const layer = document.querySelector(".iris-stage");
  const scene = document.querySelector(".scene-wrap");
  const equipe = document.getElementById("equipe");
  const trajetoria = document.getElementById("trajetoria");
  const patrocinio = document.getElementById("patrocinio");
  const blog = document.getElementById("blog");
  const contato = document.getElementById("contato");
  const hasChapters = Boolean(layer && equipe && trajetoria && patrocinio && blog && contato);
  if (!hasChapters && !scene) return null;

  const W = createWriter();

  // ---- Clarão de ignição ----------------------------------------------------
  let flash = null;
  let temperature = null;
  if (hasChapters) {
    flash = document.createElement("div");
    flash.className = "stage-flash";
    flash.setAttribute("aria-hidden", "true");
    document.body.appendChild(flash);

    // ---- Temperatura da cena --------------------------------------------------
    temperature = document.createElement("div");
    temperature.className = "stage-temperature";
    temperature.setAttribute("aria-hidden", "true");
    temperature.dataset.stage = "warm";
    document.body.appendChild(temperature);

    blog.classList.add("stage-deck");
    contato.classList.add("stage-under");
  }

  // ---- Voo real bidirecional da Fênix da Hero (Hero <-> Logo do header) -----
  const brandEl = document.querySelector(".site-header .brand");
  const brandImg = brandEl ? brandEl.querySelector("img") : null;
  const sceneCanvas = scene ? scene.querySelector("#scene") : null;
  const scenePosters = scene ? [...scene.querySelectorAll(".scene-poster")] : [];
  const statCells = hasChapters ? [...document.querySelectorAll("#numeros .stat-cell")] : [];
  let phoenixHandle = null;
  let phoenixArrived = false;
  let pulseTimer = 0;
  const phoenixFlight = scene
    ? createPhoenixFlight({
        onReady() {
          kick();
        },
        onEmitSparks(info) {
          phoenixHandle?.emitFlightSparks?.(info);
        },
        onTakeoffBurst(x, y) {
          phoenixHandle?.triggerBurst?.(x, y);
        },
        onLandSettle() {
          phoenixHandle?.triggerGesture?.(0.72, false);
        },
      })
    : null;

  const toneBySection = {
    inicio: "warm",
    numeros: "warm",
    projetos: "warm",
    equipe: "blueprint",
    trajetoria: "ember",
    patrocinio: "gold",
    blog: "gold",
    contato: "heat",
  };
  const toneSections = ["inicio", "numeros", "projetos", "equipe", "trajetoria", "patrocinio", "blog", "contato"].map(
    (id) => document.getElementById(id)
  );

  // ---- Geometria cacheada (medida apenas em resize/fontes/layout) ------------
  let vw = 1280;
  let vh = 800;
  const box = {
    layer: { top: 0, left: 0 },
    equipe: { top: 0, height: 1 },
    trajetoria: { top: 0, height: 1 },
    patrocinio: { top: 0, height: 1 },
    blog: { top: 0, height: 1 },
    contato: { top: 0, height: 1 },
    brand: { x: 48, y: 36, width: 32 },
    scene: { left: 760, top: 140, width: 520, height: 520 },
  };
  const toneTops = new Map();

  const readBox = (el, target) => {
    if (!el) return;
    const sy = window.scrollY || 0;
    const r = el.getBoundingClientRect();
    target.top = r.top + sy;
    target.left = r.left;
    target.height = r.height;
  };

  function measure() {
    vw = window.innerWidth || 1280;
    vh = window.innerHeight || 800;
    readBox(layer, box.layer);
    readBox(equipe, box.equipe);
    readBox(trajetoria, box.trajetoria);
    readBox(patrocinio, box.patrocinio);
    readBox(blog, box.blog);
    readBox(contato, box.contato);
    if (brandImg) {
      const br = brandImg.getBoundingClientRect();
      if (br.width > 0) {
        box.brand.x = br.left + br.width * 0.5;
        box.brand.y = br.top + br.height * 0.5;
        box.brand.width = br.width;
      }
    }
    if (scene) {
      const sr = scene.getBoundingClientRect();
      if (sr.width > 0) {
        box.scene.left = sr.left;
        box.scene.top = sr.top + (window.scrollY || 0);
        box.scene.width = sr.width;
        box.scene.height = sr.height;
      }
    }
    toneTops.clear();
    toneSections.forEach((el) => {
      if (!el) return;
      toneTops.set(el.id, el.getBoundingClientRect().top + (window.scrollY || 0));
    });
  }

  // ---- Progresso (lerp por chave) -------------------------------------------
  const progress = { iris: 0, flight: 0, blinds: 0, diagonal: 0, flash: 0, tilt: 0, reveal: 0 };
  const targets = { iris: 0, flight: 0, blinds: 0, diagonal: 0, flash: 0, tilt: 0, reveal: 0 };
  let lastScene = { x: 0, y: 0 };
  let settled = false;
  let raf = 0;
  let lastNow = 0;
  let activeTone = "";

  function readScrollTargets() {
    const sy = window.scrollY || 0;
    targets.flight = clamp01(sy / Math.max(1, 0.82 * vh));
    if (hasChapters) {
      targets.iris = clamp01(1 - (box.layer.top - sy) / vh);
      targets.blinds = clamp01(1 - (box.equipe.top - sy) / vh);
      targets.diagonal = clamp01(1 - (box.trajetoria.top - sy) / vh);
      targets.flash = clamp01(1 - (box.patrocinio.top - sy) / vh);
      targets.tilt = clamp01(1 - (box.blog.top - sy) / vh);
      targets.reveal = clamp01(1 - (box.contato.top - sy) / vh);
    }
    return sy;
  }

  function step(now) {
    raf = 0;
    const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 1 / 60;
    lastNow = now;
    const k = 1 - Math.pow(0.82, dt * 60); // ≈0.18 por frame a 60fps: resposta ágil sem duplo-atraso com Lenis

    // ---------- LEITURA (uma única vez por frame, zero reflow) ----------
    const sy = readScrollTargets();

    // ---------- LERP ----------
    settled = true;
    for (const key of Object.keys(targets)) {
      const diff = targets[key] - progress[key];
      if (Math.abs(diff) < 0.0008) {
        progress[key] = targets[key];
      } else {
        progress[key] += diff * k;
        settled = false;
      }
    }

    // ---------- ESCRITA (somente transform/opacity/clip/mask/filter) ----------
    const p = progress;
    const irisOn = p.iris > 0.001 && p.iris < 0.999;

    // ---------- T1: Montagem / Surgimento escalonado (sem corte circular) -----
    if (irisOn) {
      for (let i = 0; i < statCells.length; i++) {
        const cell = statCells[i];
        const localT = clamp01((p.iris - i * 0.09) / 0.68);
        const e = ez(localT);
        const rise = (1 - e) * 40;
        const sc = 0.96 + 0.04 * e;
        W(cell, "transform", `translate3d(0,${rise.toFixed(1)}px,0) scale(${sc.toFixed(4)})`);
        W(cell, "opacity", e.toFixed(3));
      }
    } else {
      const op = p.iris <= 0.001 ? "0" : "1";
      for (let i = 0; i < statCells.length; i++) {
        W(statCells[i], "transform", "none");
        W(statCells[i], "opacity", p.iris >= 0.999 ? "1" : op);
      }
    }

    // ---------- Voo real bidirecional da Fênix (Hero <-> Logo do header) ----------
    let keepFlightLoop = false;
    if (scene && phoenixFlight) {
      const ambientPaused = root.classList.contains("ambient-paused");
      const startX = box.scene.left + box.scene.width * 0.5;
      // Alinhamento exato (0px de salto) no poleiro ao decolar/pousar, liberando para o arco aéreo em cruzeiro
      const perchedY = box.scene.top + box.scene.height * 0.5 - sy;
      const skyAnchorY = box.scene.top + box.scene.height * 0.5 - Math.min(sy, vh * 0.14);
      const releaseT = smooth(clamp01(p.flight / 0.24));
      const startY = perchedY + (skyAnchorY - perchedY) * releaseT;
      const flightRes = phoenixFlight.update({
        progress: p.flight,
        targetProgress: targets.flight,
        dt,
        paused: ambientPaused,
        geom: {
          startX,
          startY,
          brandX: box.brand.x,
          brandY: box.brand.y,
          vw,
          vh,
          sceneWidth: box.scene.width,
          brandWidth: box.brand.width,
        },
      });
      keepFlightLoop = flightRes.needsMoreFrames;
      const airborne = flightRes.active || p.flight >= 0.99;
      toggleClass(scene, "is-phoenix-airborne", airborne);
      if (airborne) {
        const opStr = flightRes.perchedOpacity.toFixed(3);
        if (sceneCanvas) W(sceneCanvas, "opacity", opStr);
        for (let i = 0; i < scenePosters.length; i++) W(scenePosters[i], "opacity", "0");
      } else {
        if (sceneCanvas) W(sceneCanvas, "opacity", "");
        for (let i = 0; i < scenePosters.length; i++) W(scenePosters[i], "opacity", "");
      }
      phoenixHandle?.setFlightState?.(0, 0);
    }

    if (brandEl) {
      if (p.flight >= 0.93) {
        if (!phoenixArrived) {
          phoenixArrived = true;
          toggleClass(brandEl, "is-phoenix-arrived", true);
          toggleClass(brandEl, "is-phoenix-pulse", true);
          phoenixHandle?.triggerBurst?.(box.brand.x, box.brand.y);
          if (pulseTimer) window.clearTimeout(pulseTimer);
          pulseTimer = window.setTimeout(() => toggleClass(brandEl, "is-phoenix-pulse", false), 900);
        }
      } else if (p.flight < 0.88 && phoenixArrived) {
        phoenixArrived = false;
        toggleClass(brandEl, "is-phoenix-arrived", false);
        toggleClass(brandEl, "is-phoenix-pulse", false);
      }
    }

    if (hasChapters) {
    // ---------- T2: Equipe — Entrada contínua compositor-only (sem máscara serrilhada) ----------
    const blindsOn = p.blinds > 0.001 && p.blinds < 0.999;
    if (blindsOn) {
      const e = ez(p.blinds);
      const rise = (1 - e) * 28;
      const sc = 0.986 + 0.014 * e;
      W(equipe, "transform", `translate3d(0,${rise.toFixed(1)}px,0) scale(${sc.toFixed(4)})`);
      W(equipe, "opacity", (0.32 + 0.68 * e).toFixed(3));
    } else {
      W(equipe, "transform", "none");
      W(equipe, "opacity", "1");
    }

    // ---------- T3: Trajetória — Horizonte diagonal suave e curvo ----------
    const diagonalOn = p.diagonal > 0.001 && p.diagonal < 0.999;
    if (diagonalOn) {
      const e = smooth(p.diagonal);
      const slope = (1 - e) * vh * 0.12;
      const clip = `polygon(0px ${slope.toFixed(1)}px,100% 0px,100% 100%,0px 100%)`;
      W(trajetoria, "clipPath", clip);
      W(trajetoria, "webkitClipPath", clip);
    } else {
      W(trajetoria, "clipPath", "none");
      W(trajetoria, "webkitClipPath", "none");
    }

    // ---------- T4: Patrocínio — Brilho ambiente sutil + entrada GPU contínua ----------
    const flashOn = p.flash > 0.001 && p.flash < 0.999;
    if (flashOn) {
      const e = smooth(p.flash);
      const rise = (1 - e) * 16;
      const sc = 0.992 + 0.008 * e;
      W(flash, "opacity", (Math.pow(Math.sin(Math.PI * p.flash), 2) * 0.1).toFixed(3));
      W(patrocinio, "transform", `translate3d(0,${rise.toFixed(1)}px,0) scale(${sc.toFixed(4)})`);
      W(patrocinio, "opacity", (0.72 + 0.28 * e).toFixed(3));
    } else {
      W(flash, "opacity", "0");
      W(patrocinio, "transform", "none");
      W(patrocinio, "opacity", "1");
    }

    // ---------- T5: Blog — Entrada editorial fluida (compositor-only, sem rotateX/curtain) ----------
    const tiltOn = p.tilt > 0.001 && p.tilt < 0.999;
    if (tiltOn) {
      const e = smooth(p.tilt);
      const rise = (1 - e) * 18;
      const sc = 0.992 + 0.008 * e;
      W(blog, "transform", `translate3d(0,${rise.toFixed(1)}px,0) scale(${sc.toFixed(4)})`);
      W(blog, "opacity", (0.72 + 0.28 * e).toFixed(3));
    } else {
      W(blog, "transform", "none");
      W(blog, "opacity", "1");
    }

    // ---------- T6: Contato — Entrada contínua e simétrica (sem puxão em vh nem repaint) ----------
    const revealOn = p.reveal > 0.001 && p.reveal < 0.999;
    if (revealOn) {
      const e = smooth(p.reveal);
      const rise = (1 - e) * 18;
      const sc = 0.992 + 0.008 * e;
      W(contato, "transform", `translate3d(0,${rise.toFixed(1)}px,0) scale(${sc.toFixed(4)})`);
      W(contato, "opacity", (0.72 + 0.28 * e).toFixed(3));
    } else {
      W(contato, "transform", "none");
      W(contato, "opacity", "1");
    }

    // ---------- Temperatura da cena ----------
    const focusY = sy + vh * 0.48;
    let tone = "warm";
    for (const id of toneSections.map((el) => el && el.id)) {
      if (!id) continue;
      const top = toneTops.get(id);
      if (typeof top === "number" && focusY >= top) tone = toneBySection[id] || tone;
    }
    if (tone !== activeTone) {
      activeTone = tone;
      temperature.dataset.stage = tone;
    }
    } // end if (hasChapters)

    window.__stageDebug = { p: { ...p }, t: { ...targets } };

    if (!settled || keepFlightLoop) {
      raf = window.requestAnimationFrame(step);
    } else {
      lastNow = 0;
    }
  }

  function kick() {
    if (!raf) raf = window.requestAnimationFrame(step);
  }

  function resetProgressToTargets() {
    readScrollTargets();
    for (const key of Object.keys(targets)) progress[key] = targets[key];
  }

  measure();
  resetProgressToTargets();
  window.__stageDebug = { p: { ...progress }, t: { ...targets } };
  // primeira pintura coerente com a posição de scroll (reload no meio da página)
  raf = window.requestAnimationFrame(step);

  const onResize = () => {
    measure();
    resetProgressToTargets();
    kick();
  };

  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("reborn:layout-change", onResize);
  window.addEventListener("load", onResize, { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize).catch(() => {});

  // reduced-motion ligado em tempo de execução: desfaz tudo
  const onMotionChange = () => {
    if (!motionQuery.matches) return;
    window.removeEventListener("scroll", kick);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("reborn:layout-change", onResize);
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    for (const el of [layer, equipe, trajetoria, patrocinio, blog, contato]) {
      if (!el) continue;
      el.style.clipPath = "";
      el.style.webkitClipPath = "";
      el.style.maskImage = "";
      el.style.webkitMaskImage = "";
      el.style.filter = "";
      el.style.transform = "";
      el.style.opacity = "";
    }
    if (flash) W(flash, "opacity", "0");
    if (scene) {
      toggleClass(scene, "is-phoenix-airborne", false);
      if (sceneCanvas) W(sceneCanvas, "opacity", "");
      for (let i = 0; i < scenePosters.length; i++) W(scenePosters[i], "opacity", "");
    }
    phoenixFlight?.dispose?.();
    phoenixHandle?.setFlightState?.(0, 0);
    toggleClass(layer, "is-iris-active", false);
    toggleClass(blog, "is-curtain", false);
    toggleClass(brandEl, "is-phoenix-arrived", false);
    toggleClass(brandEl, "is-phoenix-pulse", false);
    root.classList.remove("stage-ready");
  };
  if (typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", onMotionChange);
  }

  return {
    kick,
    setPhoenixHandle(handle) {
      phoenixHandle = handle || null;
    },
  };
}
