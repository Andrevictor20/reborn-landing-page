const SHEET_COLS = 3;
const SHEET_FRAMES = 15;
const FRAME_W = 1280;
const FRAME_H = 720;
const TOTAL_FRAMES = 120;

const STAGE_ENTRY_END = 0.85;
const STAGE_SLOWMO_END = 6.85;
const STAGE_LAND_END = 7.35;

const INTRO_EMBER_COUNT = 72;
const IDLE_EMBER_COUNT = 44;
const HERO_ASH_COUNT = 110;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeOutQuart(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 4);
}

function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function createEmber(width, height, intro = false) {
  const colors = ["#f5c542", "#e07a16", "#e03e1a"];
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * (intro ? 20 : 12),
    vy: -(intro ? 22 + Math.random() * 36 : 12 + Math.random() * 22),
    size: intro ? 1.5 + Math.random() * 2.5 : 1.2 + Math.random() * 2.4,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.45 + Math.random() * 0.45,
    color: colors[Math.floor(Math.random() * colors.length)]
  };
}

function drawEmbers(ctx, embers, globalAlpha = 1) {
  if (globalAlpha <= 0.01) return;
  ctx.save();
  for (let i = 0; i < embers.length; i++) {
    const p = embers[i];
    ctx.globalAlpha = p.alpha * globalAlpha;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function createHeroAsh(width, height) {
  const isEmber = Math.random() < 0.36;
  const ashColors = ["#363c48", "#4f5666", "#7a8294"];
  const emberColors = ["#f5c542", "#e07a16", "#e03e1a"];
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 14,
    vy: -(10 + Math.random() * 20),
    size: isEmber ? 1.2 + Math.random() * 2.2 : 2.2 + Math.random() * 3.8,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 2.4,
    phase: Math.random() * Math.PI * 2,
    alpha: isEmber ? 0.35 + Math.random() * 0.5 : 0.18 + Math.random() * 0.24,
    isEmber,
    color: isEmber
      ? emberColors[Math.floor(Math.random() * emberColors.length)]
      : ashColors[Math.floor(Math.random() * ashColors.length)]
  };
}

function drawHeroAshes(ctx, particles) {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    if (p.isEmber) {
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const w = p.size;
      const h = p.size * 0.55;
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, -h * 0.4);
      ctx.lineTo(w * 0.5, -h * 0.2);
      ctx.lineTo(w * 0.3, h * 0.5);
      ctx.lineTo(-w * 0.4, h * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function applyRadialVignette(ctx, cx, cy, innerR, outerR) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
  grad.addColorStop(0, "rgba(0, 0, 0, 1)");
  grad.addColorStop(0.65, "rgba(0, 0, 0, 0.96)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

function drawSheetFrame(ctx, sheets, idx, cx, cy, drawW, drawH, alpha) {
  if (alpha <= 0.01) return;
  const sheet = sheets[Math.floor(idx / SHEET_FRAMES)];
  if (!sheet) return;
  const local = idx % SHEET_FRAMES;
  const sx = (local % SHEET_COLS) * FRAME_W;
  const sy = Math.floor(local / SHEET_COLS) * FRAME_H;

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.drawImage(sheet, sx, sy, FRAME_W, FRAME_H, cx - drawW * 0.5, cy - drawH * 0.5, drawW, drawH);
  ctx.restore();
}

export async function initPhoenix(
  canvas,
  { reducedMotion, introFlight = false, introCanvas = null, heroAshesCanvas = null, targetEl = null, onReady, onFlightComplete, onError } = {}
) {
  const noop = { dispose: () => {} };
  const prefersReduced =
    typeof reducedMotion === "boolean"
      ? reducedMotion
      : matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!canvas) {
    onError?.();
    return noop;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    onError?.();
    return noop;
  }

  const introCtx = introCanvas ? introCanvas.getContext("2d") : null;
  const heroAshesCtx = heroAshesCanvas ? heroAshesCanvas.getContext("2d") : null;
  const wantIntro = Boolean(introFlight && introCtx && !prefersReduced);

  let disposed = false;
  let running = false;
  let visible = true;
  let rafId = 0;
  let lastNow = 0;
  let elapsed = 0;
  let introEmbers = [];
  let idleEmbers = [];
  let heroAshes = [];
  let intersectionObserver = null;
  const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");

  const sheetUrls = wantIntro
    ? [
        new URL("./phoenix-frames-1.webp", import.meta.url).href,
        new URL("./phoenix-frames-2.webp", import.meta.url).href,
        new URL("./phoenix-frames-3.webp", import.meta.url).href,
        new URL("./phoenix-frames-4.webp", import.meta.url).href,
        new URL("./phoenix-frames-5.webp", import.meta.url).href,
        new URL("./phoenix-frames-6.webp", import.meta.url).href,
        new URL("./phoenix-frames-7.webp", import.meta.url).href,
        new URL("./phoenix-frames-8.webp", import.meta.url).href
      ]
    : [];

  const [restDark, restLight, ...sheets] = await Promise.all([
    loadImage(new URL("./phoenix-rest-dark.webp", import.meta.url).href),
    loadImage(new URL("./phoenix-rest-light.webp", import.meta.url).href),
    ...sheetUrls.map(loadImage)
  ]);

  if (disposed) return noop;

  const isLightTheme = () => document.documentElement.dataset.theme === "light";
  let restImg = (isLightTheme() ? restLight : restDark) || restDark || restLight;

  if (!restImg) {
    onError?.();
    return noop;
  }

  const onThemeChange = () => {
    restImg = (isLightTheme() ? restLight : restDark) || restDark || restLight;
  };
  document.addEventListener("reborn:theme", onThemeChange);

  const runIntro = Boolean(wantIntro && sheets.length === 8 && sheets.every(Boolean));
  let introDone = !runIntro;
  let flightCallbackFired = !runIntro;

  const clearCanvas = (targetCanvas, targetCtx) => {
    if (!targetCanvas || !targetCtx) return;
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    targetCtx.restore();
  };

  const sizeCanvas = (targetCanvas, targetCtx, fullscreen = false) => {
    if (!targetCanvas || !targetCtx) return { width: 0, height: 0, dpr: 1 };
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const width = fullscreen ? innerWidth : targetCanvas.getBoundingClientRect().width || targetCanvas.clientWidth;
    const height = fullscreen ? innerHeight : targetCanvas.getBoundingClientRect().height || targetCanvas.clientHeight;
    if (!width || !height) return { width: 0, height: 0, dpr };

    const pw = Math.round(width * dpr);
    const ph = Math.round(height * dpr);
    if (targetCanvas.width !== pw || targetCanvas.height !== ph) {
      targetCanvas.width = pw;
      targetCanvas.height = ph;
    }
    targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height, dpr };
  };

  const initIdleEmbers = (width, height) => {
    idleEmbers = [];
    for (let i = 0; i < IDLE_EMBER_COUNT; i++) {
      idleEmbers.push(createEmber(width || 360, height || 400, false));
    }
  };

  if (runIntro) {
    const vw = innerWidth || 1280;
    const vh = innerHeight || 800;
    for (let i = 0; i < INTRO_EMBER_COUNT; i++) {
      introEmbers.push(createEmber(vw, vh, true));
    }
  }

  const renderIdleFrame = (dt, idleTime) => {
    const { width, height } = sizeCanvas(canvas, ctx, false);
    if (!width || !height) return;
    if (!idleEmbers.length) initIdleEmbers(width, height);

    ctx.clearRect(0, 0, width, height);

    // Recorte 1200x1200 (quadrado) focado na fênix pousada
    const sx = 0;
    const sy = 0;
    const sw = 1200;
    const sh = 1200;

    const landProgress = runIntro ? clamp(idleTime / (STAGE_LAND_END - STAGE_SLOWMO_END), 0, 1) : 1;
    const landAlpha = easeOutQuart(landProgress);

    const floatY = Math.sin(idleTime * ((2 * Math.PI) / 5)) * 3;
    const breathScale = 1.0075 + Math.sin(idleTime * ((2 * Math.PI) / 5)) * 0.0075;
    const fitScale = Math.min(width / sw, height / sh) * 0.96 * breathScale;
    const drawW = sw * fitScale;
    const drawH = sh * fitScale;
    const dx = (width - drawW) * 0.5;
    const dy = (height - drawH) * 0.5 + floatY;

    ctx.save();
    ctx.globalAlpha = landAlpha;
    ctx.drawImage(restImg, sx, sy, sw, sh, dx, dy, drawW, drawH);
    ctx.restore();

    const radius = Math.min(drawW, drawH) * 0.52;
    applyRadialVignette(ctx, width * 0.5, height * 0.5 + floatY, radius * 0.52, radius);

    for (let i = 0; i < idleEmbers.length; i++) {
      const p = idleEmbers[i];
      p.y += p.vy * dt;
      p.x += (p.vx + Math.sin(idleTime * 1.5 + p.phase) * 7) * dt;
      if (p.y < -10) {
        p.y = height + 8;
        p.x = Math.random() * width;
      }
    }
    drawEmbers(ctx, idleEmbers, 0.85 * Math.max(0.25, landAlpha));
  };

  const renderIntroFrame = dt => {
    const { width: vw, height: vh } = sizeCanvas(introCanvas, introCtx, true);
    if (!vw || !vh) return;
    introCtx.clearRect(0, 0, vw, vh);

    const baseScale = Math.min(vw / FRAME_W, vh / FRAME_H) * 0.92;
    const drawW = FRAME_W * baseScale;
    const drawH = FRAME_H * baseScale;
    const cx = vw * 0.5;
    const cy = vh * 0.5;

    if (elapsed < STAGE_ENTRY_END) {
      // 0.0s – 0.85s: partículas de cinzas/brasas subindo + crossfade de entrada no frame 0
      const entryAlpha = easeInOutCubic(elapsed / STAGE_ENTRY_END);
      drawSheetFrame(introCtx, sheets, 0, cx, cy, drawW, drawH, entryAlpha);
      const radius = Math.max(drawW, drawH) * 0.54;
      applyRadialVignette(introCtx, cx, cy, radius * 0.52, radius);

      for (let i = 0; i < introEmbers.length; i++) {
        const p = introEmbers[i];
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(elapsed * 2.0 + p.phase) * 14) * dt;
        if (p.y < -12) {
          p.y = vh + 10;
          p.x = Math.random() * vw;
        }
      }
      drawEmbers(introCtx, introEmbers, 0.9);
      return;
    }

    if (elapsed < STAGE_SLOWMO_END) {
      // 0.85s – 6.85s (6.0s em slow-motion suave com frame-blending)
      const f = clamp((elapsed - STAGE_ENTRY_END) / (STAGE_SLOWMO_END - STAGE_ENTRY_END), 0, 1) * (TOTAL_FRAMES - 1);
      const i0 = Math.floor(f);
      const i1 = Math.min(TOTAL_FRAMES - 1, i0 + 1);
      const frac = f - i0;

      drawSheetFrame(introCtx, sheets, i0, cx, cy, drawW, drawH, 1);
      if (frac > 0.01) {
        drawSheetFrame(introCtx, sheets, i1, cx, cy, drawW, drawH, frac);
      }

      const radius = Math.max(drawW, drawH) * 0.54;
      applyRadialVignette(introCtx, cx, cy, radius * 0.52, radius);

      if (elapsed < STAGE_ENTRY_END + 1.2) {
        const emberFade = 1 - easeInOutCubic((elapsed - STAGE_ENTRY_END) / 1.2);
        for (let i = 0; i < introEmbers.length; i++) {
          const p = introEmbers[i];
          p.y += p.vy * dt;
          p.x += p.vx * dt;
        }
        drawEmbers(introCtx, introEmbers, 0.9 * emberFade);
      }
      return;
    }

    // 6.85s – 7.35s: dispara onFlightComplete?.() e transição suave (easeOutQuart) para phoenix-hero-rest.webp
    if (!flightCallbackFired) {
      flightCallbackFired = true;
      introEmbers = [];
      clearCanvas(introCanvas, introCtx);
      onFlightComplete?.();
    }

    const idleTime = Math.max(0, elapsed - STAGE_SLOWMO_END);
    renderIdleFrame(dt, idleTime);

    if (elapsed >= STAGE_LAND_END) {
      introDone = true;
    }
  };

  const stop = () => {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const renderHeroAshesFrame = dt => {
    if (!heroAshesCanvas || !heroAshesCtx || prefersReduced || reducedMotionQuery.matches) return;
    const { width, height } = sizeCanvas(heroAshesCanvas, heroAshesCtx, false);
    if (!width || !height) return;

    if (!heroAshes.length) {
      for (let i = 0; i < HERO_ASH_COUNT; i++) {
        heroAshes.push(createHeroAsh(width, height));
      }
    }

    heroAshesCtx.clearRect(0, 0, width, height);
    for (let i = 0; i < heroAshes.length; i++) {
      const p = heroAshes[i];
      p.y += p.vy * dt;
      p.x += (p.vx + Math.sin(elapsed * 1.1 + p.phase) * 9) * dt;
      p.rot += p.vRot * dt;
      if (p.y < -12) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
    }
    drawHeroAshes(heroAshesCtx, heroAshes);
  };

  const tick = now => {
    if (!running || disposed || document.hidden) return;
    const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0.016;
    lastNow = now;
    elapsed += dt;

    renderHeroAshesFrame(dt);

    if (!introDone) {
      renderIntroFrame(dt);
    } else {
      const idleTime = runIntro ? Math.max(0, elapsed - STAGE_SLOWMO_END) : elapsed;
      renderIdleFrame(dt, idleTime);
    }

    rafId = requestAnimationFrame(tick);
  };

  function start() {
    if (disposed || running || !visible || document.hidden || prefersReduced || reducedMotionQuery.matches) return;
    running = true;
    lastNow = 0;
    rafId = requestAnimationFrame(tick);
  }

  function onVisibilityChange() {
    if (document.hidden) stop();
    else start();
  }

  function onResize() {
    if (disposed) return;
    if (prefersReduced || reducedMotionQuery.matches) {
      renderIdleFrame(0, 0);
    } else if (!introDone) {
      sizeCanvas(introCanvas, introCtx, true);
    } else {
      renderIdleFrame(0, runIntro ? Math.max(0, elapsed - STAGE_SLOWMO_END) : elapsed);
    }
  }

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stop();
    intersectionObserver?.disconnect();
    intersectionObserver = null;
    removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    document.removeEventListener("reborn:theme", onThemeChange);
    reducedMotionQuery.removeEventListener("change", onReducedMotionChange);
    introEmbers = [];
    idleEmbers = [];
    heroAshes = [];
    clearCanvas(canvas, ctx);
    clearCanvas(introCanvas, introCtx);
    clearCanvas(heroAshesCanvas, heroAshesCtx);
  };

  function onReducedMotionChange() {
    if (reducedMotionQuery.matches) {
      stop();
      introDone = true;
      clearCanvas(introCanvas, introCtx);
      clearCanvas(heroAshesCanvas, heroAshesCtx);
      renderIdleFrame(0, 0);
    }
  }

  addEventListener("resize", onResize, { passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);
  reducedMotionQuery.addEventListener("change", onReducedMotionChange);

  onReady?.();

  if (prefersReduced) {
    renderIdleFrame(0, 0);
    return { dispose };
  }

  if (!runIntro) {
    renderIdleFrame(0, 0);
  }

  if ("IntersectionObserver" in window) {
    intersectionObserver = new IntersectionObserver(
      entries => {
        visible = entries[0]?.isIntersecting ?? !runIntro;
        if (!introDone) return;
        if (visible) start();
        else stop();
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(heroAshesCanvas || canvas);
  }

  start();

  return { dispose };
}
