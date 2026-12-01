// Reborn — Cena da fênix pousada e cinzas/brasas no Hero (Canvas 2D otimizado)
const IDLE_EMBER_COUNT = 44;
const HERO_ASH_COUNT = 100;
const EMBER_COLORS = ["#f5c542", "#e07a16", "#e03e1a"];
const ASH_COLORS = ["#363c48", "#4f5666", "#7a8294"];

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Pré-renderiza sprites de brasa com brilho radial para evitar ctx.shadowBlur a 60fps
function createGlowSprites(colors) {
  const sprites = new Map();
  const size = 32;
  const half = size * 0.5;
  for (const color of colors) {
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const octx = off.getContext("2d");
    if (octx) {
      const grad = octx.createRadialGradient(half, half, 1, half, half, half);
      grad.addColorStop(0, color);
      grad.addColorStop(0.35, color);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      octx.fillStyle = grad;
      octx.fillRect(0, 0, size, size);
    }
    sprites.set(color, off);
  }
  return sprites;
}

function createEmber(width, height) {
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 12,
    vy: -(12 + Math.random() * 22),
    size: 1.2 + Math.random() * 2.4,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.45 + Math.random() * 0.45,
    color: EMBER_COLORS[Math.floor(Math.random() * EMBER_COLORS.length)],
  };
}

function createHeroAsh(width, height) {
  const isEmber = Math.random() < 0.36;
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
      ? EMBER_COLORS[Math.floor(Math.random() * EMBER_COLORS.length)]
      : ASH_COLORS[Math.floor(Math.random() * ASH_COLORS.length)],
  };
}

function drawEmbers(ctx, embers, sprites, globalAlpha = 1) {
  if (globalAlpha <= 0.01) return;
  ctx.save();
  for (let i = 0; i < embers.length; i++) {
    const p = embers[i];
    const sprite = sprites.get(p.color);
    ctx.globalAlpha = p.alpha * globalAlpha;
    if (sprite) {
      const r = p.size * 3.2;
      ctx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawHeroAshes(ctx, particles, sprites) {
  ctx.save();
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    ctx.globalAlpha = p.alpha;
    if (p.isEmber) {
      const sprite = sprites.get(p.color);
      if (sprite) {
        const r = p.size * 2.6;
        ctx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      const w = p.size;
      const h = p.size * 0.55;
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, -h * 0.4);
      ctx.lineTo(w * 0.5, -h * 0.2);
      ctx.lineTo(w * 0.3, h * 0.5);
      ctx.lineTo(-w * 0.4, h * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function applyRadialVignette(ctx, width, height, cx, cy, innerR, outerR) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
  grad.addColorStop(0, "rgba(0, 0, 0, 1)");
  grad.addColorStop(0.65, "rgba(0, 0, 0, 0.96)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export async function initPhoenix(
  canvas,
  { reducedMotion, heroAshesCanvas = null, onReady, onError } = {}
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

  const heroAshesCtx = heroAshesCanvas ? heroAshesCanvas.getContext("2d") : null;
  const glowSprites = createGlowSprites(EMBER_COLORS);

  let disposed = false;
  let running = false;
  let visible = true;
  let rafId = 0;
  let lastNow = 0;
  let elapsed = 0;
  let idleEmbers = [];
  let heroAshes = [];
  let intersectionObserver = null;
  let resizeObserver = null;
  const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");

  // Dimensões em cache — atualizadas apenas no boot e no ResizeObserver/resize (zero reflow no rAF)
  const sceneSize = { width: 0, height: 0, dpr: 1 };
  const ashesSize = { width: 0, height: 0, dpr: 1 };

  const [restDark, restLight] = await Promise.all([
    loadImage(new URL("./phoenix-rest-dark.webp", import.meta.url).href),
    loadImage(new URL("./phoenix-rest-light.webp", import.meta.url).href),
  ]);

  if (disposed) return noop;

  const isLightTheme = () => document.documentElement.dataset.theme === "light";
  let restImg = (isLightTheme() ? restLight : restDark) || restDark || restLight;

  if (!restImg) {
    onError?.();
    return noop;
  }

  const clearCanvas = (targetCanvas, targetCtx) => {
    if (!targetCanvas || !targetCtx) return;
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    targetCtx.restore();
  };

  const measureAndResize = (targetCanvas, targetCtx, cache) => {
    if (!targetCanvas || !targetCtx) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const rect = targetCanvas.getBoundingClientRect();
    const width = rect.width || targetCanvas.clientWidth;
    const height = rect.height || targetCanvas.clientHeight;
    if (!width || !height) return;

    cache.width = width;
    cache.height = height;
    cache.dpr = dpr;

    const pw = Math.round(width * dpr);
    const ph = Math.round(height * dpr);
    if (targetCanvas.width !== pw || targetCanvas.height !== ph) {
      targetCanvas.width = pw;
      targetCanvas.height = ph;
    }
    targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const syncAllSizes = () => {
    measureAndResize(canvas, ctx, sceneSize);
    if (heroAshesCanvas && heroAshesCtx) {
      measureAndResize(heroAshesCanvas, heroAshesCtx, ashesSize);
    }
  };

  const initIdleEmbers = (width, height) => {
    idleEmbers = [];
    for (let i = 0; i < IDLE_EMBER_COUNT; i++) {
      idleEmbers.push(createEmber(width || 360, height || 400));
    }
  };

  const renderIdleFrame = (dt, idleTime) => {
    const { width, height } = sceneSize;
    if (!width || !height) return;
    if (!idleEmbers.length) initIdleEmbers(width, height);

    ctx.clearRect(0, 0, width, height);

    // Recorte 1200x1200 focado na fênix pousada
    const sw = 1200;
    const sh = 1200;

    const floatY = Math.sin(idleTime * ((2 * Math.PI) / 5)) * 3;
    const breathScale = 1.0075 + Math.sin(idleTime * ((2 * Math.PI) / 5)) * 0.0075;
    const fitScale = Math.min(width / sw, height / sh) * 0.96 * breathScale;
    const drawW = sw * fitScale;
    const drawH = sh * fitScale;
    const dx = (width - drawW) * 0.5;
    const dy = (height - drawH) * 0.5 + floatY;

    ctx.drawImage(restImg, 0, 0, sw, sh, dx, dy, drawW, drawH);

    const radius = Math.min(drawW, drawH) * 0.52;
    applyRadialVignette(ctx, width, height, width * 0.5, height * 0.5 + floatY, radius * 0.52, radius);

    if (dt > 0) {
      for (let i = 0; i < idleEmbers.length; i++) {
        const p = idleEmbers[i];
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(idleTime * 1.5 + p.phase) * 7) * dt;
        if (p.y < -10) {
          p.y = height + 8;
          p.x = Math.random() * width;
        }
      }
      drawEmbers(ctx, idleEmbers, glowSprites, 0.85);
    }
  };

  const renderHeroAshesFrame = (dt) => {
    if (!heroAshesCanvas || !heroAshesCtx || prefersReduced || reducedMotionQuery.matches) return;
    const { width, height } = ashesSize;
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
    drawHeroAshes(heroAshesCtx, heroAshes, glowSprites);
  };

  const stop = () => {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tick = (now) => {
    if (!running || disposed || document.hidden) return;
    const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0.016;
    lastNow = now;
    elapsed += dt;

    renderHeroAshesFrame(dt);
    renderIdleFrame(dt, elapsed);

    rafId = requestAnimationFrame(tick);
  };

  function start() {
    if (disposed || running || !visible || document.hidden || prefersReduced || reducedMotionQuery.matches) return;
    running = true;
    lastNow = 0;
    rafId = requestAnimationFrame(tick);
  }

  const onThemeChange = () => {
    restImg = (isLightTheme() ? restLight : restDark) || restDark || restLight;
    if (!running) renderIdleFrame(0, elapsed);
  };

  const onVisibilityChange = () => {
    if (document.hidden) stop();
    else start();
  };

  const onResize = () => {
    if (disposed) return;
    syncAllSizes();
    if (!running) renderIdleFrame(0, prefersReduced ? 0 : elapsed);
  };

  const onReducedMotionChange = () => {
    if (reducedMotionQuery.matches) {
      stop();
      clearCanvas(heroAshesCanvas, heroAshesCtx);
      renderIdleFrame(0, 0);
    }
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stop();
    intersectionObserver?.disconnect();
    intersectionObserver = null;
    resizeObserver?.disconnect();
    resizeObserver = null;
    removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    document.removeEventListener("reborn:theme", onThemeChange);
    reducedMotionQuery.removeEventListener("change", onReducedMotionChange);
    idleEmbers = [];
    heroAshes = [];
    clearCanvas(canvas, ctx);
    clearCanvas(heroAshesCanvas, heroAshesCtx);
  };

  syncAllSizes();
  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(canvas);
    if (heroAshesCanvas) resizeObserver.observe(heroAshesCanvas);
  } else {
    addEventListener("resize", onResize, { passive: true });
  }

  document.addEventListener("visibilitychange", onVisibilityChange);
  document.addEventListener("reborn:theme", onThemeChange);
  reducedMotionQuery.addEventListener("change", onReducedMotionChange);

  onReady?.();
  renderIdleFrame(0, 0);

  if (prefersReduced) {
    return { dispose };
  }

  if ("IntersectionObserver" in window) {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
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
