// Reborn — Motor de Voo Real Bidirecional da Fênix (Atlas 6x6 WebGL + Aerodinâmica de Pássaro)
// Substitui o arraste rígido de PNG por voo orgânico ida/volta com batida real de asas,
// curvas Bézier distintas (decolagem em arco -> pouso no logo; mergulho de saída -> flare e pouso na Hero),
// inversão aerodinâmica com giro em 3D e emissão de faíscas pelas pontas das asas.

const ATLAS_COLS = 6;
const ATLAS_ROWS = 6;
const MAX_FRAME = ATLAS_COLS * ATLAS_ROWS - 1;
const ATLAS_URL = new URL("../../assets/images/phoenix-flight-atlas.webp?v=1", import.meta.url).href;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutQuad = (t) => {
  const c = clamp01(t);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
};

// ---------- Matemática pura de trajetória e postura (exportada para testes) ----------

function evalCubicBezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  const uuu = uu * u;
  const ttt = tt * t;
  const x = uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x;
  const y = uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y;
  const dx = 3 * uu * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * tt * (p3.x - p2.x);
  const dy = 3 * uu * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * tt * (p3.y - p2.y);
  return { x, y, dx, dy };
}

/**
 * Calcula posição, tangente, escala e ângulo de arfagem (pitch) ao longo das curvas
 * Bézier distintas de IDA (Hero -> Logo) e VOLTA (Logo -> Hero).
 */
export function evaluateFlightCurve(progress, direction, geom) {
  const p = clamp01(progress);
  const { startX, startY, brandX, brandY, vw, vh, sceneWidth, brandWidth } = geom;
  const isReturn = direction < 0;

  // Curva de ida: saída orgânica caindo levemente para ganhar sustentação no espaço aberto
  // e subindo em arco majestoso até o emblema no header (nunca corta no topo da tela).
  // Curva de volta: mergulho suave saindo do logo, cruzeiro amplo e subida final (flare) até o poleiro.
  const p0 = { x: startX, y: startY };
  const p3 = { x: brandX, y: brandY };

  const outP1 = {
    x: lerp(startX, brandX, 0.26),
    y: Math.min(vh * 0.74, startY + Math.min(vh * 0.15, 125)),
  };
  const outP2 = {
    x: lerp(startX, brandX, 0.76),
    y: Math.max(brandY + 56, Math.min(vh * 0.34, startY - vh * 0.12)),
  };

  const retP1 = {
    x: lerp(startX, brandX, 0.24),
    y: Math.min(vh * 0.72, startY + Math.min(vh * 0.11, 92)),
  };
  const retP2 = {
    x: lerp(startX, brandX, 0.72),
    y: Math.max(brandY + 72, Math.min(vh * 0.44, startY - vh * 0.04)),
  };

  // Curva temporal com aceleração natural na decolagem e frenagem suave no pouso
  const tCurve = isReturn ? 1 - easeInOutQuad(1 - p) : easeInOutQuad(p);
  const sample = isReturn
    ? evalCubicBezier(p0, retP1, retP2, p3, tCurve)
    : evalCubicBezier(p0, outP1, outP2, p3, tCurve);

  // Escala em perspectiva: mantém silhueta nobre no cruzeiro e converge exato ao logo 30-32px
  const targetScale = clamp((brandWidth || 30) / Math.max(sceneWidth || 480, 1) * 1.18, 0.055, 0.25);
  const scaleT = Math.pow(p, 0.88);
  const scale = lerp(1.0, targetScale, scaleT);

  // Tangente real no sentido do deslocamento (ida: +d, volta: -d)
  const dirSign = isReturn ? -1 : 1;
  const vx = sample.dx * dirSign;
  const vy = sample.dy * dirSign;

  // Pitch aerodinâmico suave: o sprite nativo voa para a direita com ~-14° de subida natural.
  // Ajustamos apenas o desvio relativo para manter o corpo alinhado ao vento sem girar de ponta-cabeça.
  const horiz = Math.max(Math.abs(vx), 160);
  const slopeDeg = (Math.atan2(vy, horiz) * 180) / Math.PI;
  const pitchDeg = isReturn
    ? clamp(slopeDeg * 0.42 + 8, -16, 18)
    : clamp(-slopeDeg * 0.42 - 8, -22, 16);

  // Margem de segurança superior: jamais corta o topo da cabeça na borda do navegador
  const safeMinY = Math.max(brandY, 18 + (sceneWidth || 480) * scale * 0.16);

  return {
    x: sample.x,
    y: Math.max(safeMinY, sample.y),
    vx,
    vy,
    scale,
    pitchDeg,
  };
}

/**
 * Resolve o quadro contínuo do atlas (0..35), orientação horizontal (flipX),
 * impulso de sustentação da batida de asas e envelope aerodinâmico.
 */
export function sampleBirdFlightPose(progress, direction, beatCycle) {
  const p = clamp01(progress);
  const bc = ((beatCycle % 1) + 1) % 1;

  // Ciclo biomecânico de batida de asas (frames 6..17):
  // - Downstroke rápido e vigoroso (0.00..0.36): gera sustentação (lift) e faíscas
  // - Upstroke dobrando no punho (0.36..0.80): recuperação limpa
  // - Planagem no topo (0.80..1.00): arco majestoso de rapina
  let beatFrame;
  let downstrokeLift = 0;
  if (bc < 0.36) {
    const u = bc / 0.36;
    beatFrame = 15.0 - 9.0 * easeInOutQuad(u);
    downstrokeLift = Math.sin(u * Math.PI);
  } else if (bc < 0.80) {
    const u = (bc - 0.36) / 0.44;
    beatFrame = 6.0 + 9.5 * smoothstep(u);
  } else {
    const u = (bc - 0.80) / 0.20;
    beatFrame = 15.5 + Math.sin(u * Math.PI) * 1.5 - u * 0.5;
  }

  // ---------- IDA: Hero (p=0) -> Logo do header (p=1) ----------
  if (direction >= 0) {
    if (p < 0.13) {
      // Decolagem do poleiro: recolhe garras e abre asas para ganhar ar (34 -> 21, virada p/ esquerda)
      const u = p / 0.13;
      return {
        frame: lerp(34.0, 21.0, easeOutCubic(u)),
        flipX: false,
        flightWeight: u * 0.7,
        downstrokeLift: Math.sin(u * Math.PI) * 0.65,
        phase: "takeoff",
      };
    }
    if (p < 0.22) {
      // Transição suave na abertura simétrica (F108) para cruzeiro aerodinâmico voltado à esquerda
      const u = (p - 0.13) / 0.09;
      return {
        frame: lerp(19.5, beatFrame, smoothstep(u)),
        flipX: true,
        flightWeight: lerp(0.7, 1.0, u),
        downstrokeLift,
        phase: "cruise",
      };
    }
    if (p < 0.78) {
      // Voo livre em cruzeiro rumo ao logo (cabeça voltada para a esquerda)
      return {
        frame: beatFrame,
        flipX: true,
        flightWeight: 1.0,
        downstrokeLift,
        phase: "cruise",
      };
    }
    if (p < 0.90) {
      // Aproximação e abertura para encaixe heráldico
      const u = (p - 0.78) / 0.12;
      return {
        frame: lerp(beatFrame, 4.0, smoothstep(u)),
        flipX: true,
        flightWeight: 1.0 - smoothstep(u),
        downstrokeLift: downstrokeLift * (1 - u),
        phase: "approach",
      };
    }
    // Encaixe final no emblema heráldico (frames 4 -> 0, simétrico -> logo exato)
    const u = (p - 0.90) / 0.10;
    return {
      frame: lerp(4.0, 0.0, smoothstep(u)),
      flipX: u < 0.45,
      flightWeight: 0.0,
      downstrokeLift: 0.0,
      phase: "dock",
    };
  }

  // ---------- VOLTA: Logo do header (p=1, r=0) -> Poleiro da Hero (p=0, r=1) ----------
  const r = 1 - p;
  if (r < 0.15) {
    // Saída direta do logo heráldico em mergulho para a direita (frames 0 -> 6, flipX=false)
    const u = r / 0.15;
    return {
      frame: lerp(0.0, 6.0, easeInOutQuad(u)),
      flipX: false,
      flightWeight: u,
      downstrokeLift: Math.sin(u * Math.PI) * 0.5,
      phase: "launch",
    };
  }
  if (r < 0.23) {
    // Entra no ritmo natural de batida de asas voltada para a direita
    const u = (r - 0.15) / 0.08;
    return {
      frame: lerp(6.0, beatFrame, smoothstep(u)),
      flipX: false,
      flightWeight: 1.0,
      downstrokeLift,
      phase: "cruise",
    };
  }
  if (r < 0.70) {
    // Voo de retorno em cruzeiro (voando de frente para a direita, jamais de ré!)
    return {
      frame: beatFrame,
      flipX: false,
      flightWeight: 1.0,
      downstrokeLift,
      phase: "cruise",
    };
  }
  if (r < 0.85) {
    // Flare de frenagem de ave de rapina: abre asas em leque, gira para a esquerda e baixa garras (17 -> 24)
    const u = (r - 0.70) / 0.15;
    const enter = smoothstep(Math.min(1, u / 0.28));
    const flare = lerp(17.5, 24.0, smoothstep(u));
    return {
      frame: lerp(beatFrame, flare, enter),
      flipX: false,
      flightWeight: 1.0 - smoothstep(u),
      downstrokeLift: downstrokeLift * (1 - u) * 0.5,
      phase: "flare",
    };
  }
  // Toque no poleiro e abertura majestosa para a pose exata da Hero (frames 24 -> 34)
  const u = (r - 0.85) / 0.15;
  return {
    frame: lerp(24.0, 34.0, smoothstep(u)),
    flipX: false,
    flightWeight: 0.0,
    downstrokeLift: 0.0,
    phase: "land",
  };
}

// ---------- Renderizador WebGL do Atlas 6x6 (blend temporal 60fps + energia PCB) ----------

const FLIGHT_VERT = `
precision highp float;
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FLIGHT_FRAG = `
precision highp float;
uniform sampler2D uAtlas;
uniform float uFrameA;
uniform float uFrameB;
uniform float uBlend;
uniform float uFlipX;
uniform float uTime;
uniform float uIsLight;
uniform float uEnergy;
varying vec2 vUv;

vec4 sampleCell(float idx, vec2 uv) {
  float col = mod(idx, 6.0);
  float row = floor(idx / 6.0);
  // Inset de meio texel para zero vazamento entre células do atlas
  vec2 clamped = clamp(uv, vec2(0.004), vec2(0.996));
  vec2 cellUv = (vec2(col, row) + clamped) / 6.0;
  return texture2D(uAtlas, cellUv);
}

void main() {
  vec2 uv = vec2(uFlipX > 0.5 ? 1.0 - vUv.x : vUv.x, vUv.y);
  vec4 a = sampleCell(uFrameA, uv);
  vec4 b = sampleCell(uFrameB, uv);

  // Blend em espaço premultiplied para evitar halos escuros entre quadros
  vec3 pm = mix(a.rgb * a.a, b.rgb * b.a, uBlend);
  float alpha = mix(a.a, b.a, uBlend);
  if (alpha < 0.012) discard;
  vec3 c = pm / max(alpha, 0.012);

  // Detecta trilhas douradas/laranja dos circuitos PCB
  float warmth = smoothstep(0.14, 0.48, c.r - c.b) * smoothstep(0.22, 0.65, max(c.r, c.g));
  float bodyDark = (1.0 - warmth) * (1.0 - smoothstep(0.18, 0.42, max(c.r, max(c.g, c.b))));

  float distCore = length(vUv - vec2(0.48, 0.50));
  float pulse = smoothstep(0.42, 0.98, sin(distCore * 16.0 - uTime * 4.4)) * (0.32 + uEnergy * 0.55);

  if (uIsLight > 0.5) {
    c = mix(c, min(vec3(1.0), c + vec3(1.0, 0.74, 0.20) * 0.42), warmth * pulse * 0.65);
  } else {
    // No tema escuro, levanta sutilmente o grafite metálico (igual phoenix-rest-dark.webp)
    // para a silhueta destacar no fundo #050505 com trilhas incandescentes vivas.
    c += vec3(0.11, 0.125, 0.145) * bodyDark;
    c = min(vec3(1.0), c + vec3(1.0, 0.84, 0.44) * warmth * pulse * 0.68);
  }

  gl_FragColor = vec4(c * alpha, alpha);
}
`;

function createAtlasWebGL(canvas) {
  const opts = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
  };
  const gl = canvas.getContext("webgl2", opts) || canvas.getContext("webgl", opts);
  if (!gl) return null;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };

  const vs = compile(gl.VERTEX_SHADER, FLIGHT_VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FLIGHT_FRAG);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(prog, "aPos");
  const locs = {
    uAtlas: gl.getUniformLocation(prog, "uAtlas"),
    uFrameA: gl.getUniformLocation(prog, "uFrameA"),
    uFrameB: gl.getUniformLocation(prog, "uFrameB"),
    uBlend: gl.getUniformLocation(prog, "uBlend"),
    uFlipX: gl.getUniformLocation(prog, "uFlipX"),
    uTime: gl.getUniformLocation(prog, "uTime"),
    uIsLight: gl.getUniformLocation(prog, "uIsLight"),
    uEnergy: gl.getUniformLocation(prog, "uEnergy"),
  };

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  gl.useProgram(prog);
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(locs.uAtlas, 0);
  gl.clearColor(0, 0, 0, 0);

  let ready = false;
  return {
    resize(pw, ph) {
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      gl.viewport(0, 0, pw, ph);
    },
    setImage(img) {
      if (!img || gl.isContextLost()) return false;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        ready = true;
        return true;
      } catch {
        return false;
      }
    },
    render(u) {
      if (!ready || gl.isContextLost()) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniform1f(locs.uFrameA, u.frameA);
      gl.uniform1f(locs.uFrameB, u.frameB);
      gl.uniform1f(locs.uBlend, u.blend);
      gl.uniform1f(locs.uFlipX, u.flipX ? 1.0 : 0.0);
      gl.uniform1f(locs.uTime, u.time);
      gl.uniform1f(locs.uIsLight, u.isLight ? 1.0 : 0.0);
      gl.uniform1f(locs.uEnergy, u.energy);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      try {
        gl.deleteTexture(tex);
        gl.deleteBuffer(vbo);
        gl.deleteProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      } catch {}
    },
  };
}

// ---------- Controlador Vivo de Voo (Ida e Volta) ----------

export function createPhoenixFlight({ onReady, onEmitSparks, onTakeoffBurst, onLandSettle } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "phoenix-flight-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.opacity = "0";
  document.body.appendChild(canvas);

  let webgl = createAtlasWebGL(canvas);
  let ctx2d = webgl ? null : canvas.getContext("2d");
  let atlasImg = null;
  let atlasReady = false;
  let disposed = false;

  let displaySize = 480;
  let beatCycle = 0.12;
  let elapsed = 0;
  let direction = 1; // +1: Hero -> Logo, -1: Logo -> Hero
  let lastProgress = 0;
  let visualFlip = false;
  let turnTimer = 0;
  let sparkAccum = 0;
  let wasAirborne = false;
  let lastRenderedDir = 1;

  const syncSize = (sceneWidth) => {
    const target = clamp(Math.round(sceneWidth || 480), 220, 620);
    if (Math.abs(target - displaySize) < 4 && canvas.width > 0) return;
    displaySize = target;
    canvas.style.width = `${displaySize}px`;
    canvas.style.height = `${displaySize}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(displaySize * dpr);
    const ph = Math.round(displaySize * dpr);
    if (webgl) {
      webgl.resize(pw, ph);
    } else if (ctx2d) {
      canvas.width = pw;
      canvas.height = ph;
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };

  // Carrega o atlas de forma assíncrona sem bloquear LCP da Hero
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    if (disposed) return;
    atlasImg = img;
    if (webgl && !webgl.setImage(img)) {
      webgl.dispose();
      webgl = null;
      ctx2d = canvas.getContext("2d");
    }
    atlasReady = true;
    onReady?.();
  };
  img.src = ATLAS_URL;

  const draw2DFallback = (frameA, frameB, blend, flipX) => {
    if (!ctx2d || !atlasImg) return;
    const cellW = atlasImg.naturalWidth / ATLAS_COLS;
    const cellH = atlasImg.naturalHeight / ATLAS_ROWS;
    const drawCell = (idx, alpha) => {
      if (alpha <= 0.01) return;
      const col = idx % ATLAS_COLS;
      const row = Math.floor(idx / ATLAS_COLS);
      ctx2d.save();
      ctx2d.globalAlpha = alpha;
      if (flipX) {
        ctx2d.translate(displaySize, 0);
        ctx2d.scale(-1, 1);
      }
      ctx2d.drawImage(atlasImg, col * cellW, row * cellH, cellW, cellH, 0, 0, displaySize, displaySize);
      ctx2d.restore();
    };
    ctx2d.clearRect(0, 0, displaySize, displaySize);
    drawCell(frameA, 1 - blend);
    drawCell(frameB, blend);
  };

  /**
   * Atualiza um frame da fênix em voo.
   * Retorna `{ active, perchedOpacity, arrived }` para coordenar a Hero e o logo do header.
   */
  function update({ progress, targetProgress, dt, geom, paused = false }) {
    const p = clamp01(progress);
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);

    if (!atlasReady || p <= 0.003 || p >= 0.997) {
      if (wasAirborne && p <= 0.003 && direction < 0) {
        onLandSettle?.();
      }
      wasAirborne = false;
      canvas.style.opacity = "0";
      canvas.classList.remove("is-active");
      lastProgress = p;
      return { active: false, perchedOpacity: p >= 0.997 ? 0 : 1, needsMoreFrames: false };
    }

    syncSize(geom.sceneWidth);
    const isLight = document.documentElement.dataset.theme === "light";

    // Histerese de direção: evita troca nervosa em micro-tremor de scroll
    const vel = (targetProgress - p) + (p - lastProgress) * 4.5;
    if (p < 0.04 && vel > 0.002) direction = 1;
    else if (p > 0.96 && vel < -0.002) direction = -1;
    else if (vel > 0.012) direction = 1;
    else if (vel < -0.012) direction = -1;
    lastProgress = p;

    if (!wasAirborne) {
      wasAirborne = true;
      if (direction > 0 && p < 0.16) {
        onTakeoffBurst?.(geom.startX, geom.startY);
      } else if (direction < 0 && p > 0.84) {
        onTakeoffBurst?.(geom.brandX, geom.brandY);
      }
    }

    // Relógio vivo de batida de asas: continua batendo organicamente mesmo se o usuário pausar o scroll no meio
    const speedMag = Math.min(2.2, Math.abs(vel) * 14);
    const beatRate = 1.38 + speedMag * 0.58;
    if (!paused) {
      elapsed += safeDt;
      beatCycle = (beatCycle + safeDt * beatRate) % 1;
    }

    const pose = sampleBirdFlightPose(p, direction, beatCycle);
    const curve = evaluateFlightCurve(p, direction, geom);

    // Giro aerodinâmico suave caso o usuário inverta o scroll no meio do céu
    if (pose.flipX !== visualFlip) {
      if (pose.phase === "cruise" && lastRenderedDir !== direction) {
        turnTimer = 0.22;
      } else {
        visualFlip = pose.flipX;
      }
    }
    lastRenderedDir = direction;

    let bankScaleX = 1;
    if (turnTimer > 0) {
      turnTimer = Math.max(0, turnTimer - safeDt);
      const uTurn = 1 - turnTimer / 0.22;
      if (uTurn >= 0.5) visualFlip = pose.flipX;
      bankScaleX = 0.22 + 0.78 * Math.abs(Math.cos(uTurn * Math.PI));
    } else {
      visualFlip = pose.flipX;
    }

    // Sustentação vertical da batida (downstroke ergue o corpo) + flutuação viva ao pairar
    const hoverBob = Math.sin(elapsed * 4.2) * 3.5 * pose.flightWeight;
    const wingHeave = -pose.downstrokeLift * 13.0 * pose.flightWeight * Math.max(0.32, curve.scale);
    const finalX = curve.x;
    const finalY = curve.y + wingHeave + hoverBob;

    // Arfagem suave alinhada ao vetor de voo, zerando limpo na decolagem e no pouso
    const rotDeg = curve.pitchDeg * pose.flightWeight + pose.downstrokeLift * (visualFlip ? 3.5 : -3.5) * pose.flightWeight;

    // Crossfade invisível nas extremidades (poleiro da Hero e logo do header)
    const takeoffAlpha = clamp01(p / 0.032);
    const dockAlpha = p > 0.905 ? clamp01((0.992 - p) / 0.087) : 1;
    const flightOpacity = Math.min(takeoffAlpha, dockAlpha);
    const perchedOpacity = 1 - clamp01((p - 0.004) / 0.032);

    // Renderiza quadro interpolado no WebGL (ou fallback 2D)
    const clampedFrame = clamp(pose.frame, 0, MAX_FRAME);
    const frameA = Math.floor(clampedFrame);
    const frameB = Math.min(MAX_FRAME, frameA + 1);
    const blend = clampedFrame - frameA;

    if (webgl) {
      webgl.render({
        frameA,
        frameB,
        blend,
        flipX: visualFlip,
        time: elapsed,
        isLight,
        energy: clamp01(0.35 + pose.downstrokeLift * 0.65 + speedMag * 0.25),
      });
    } else {
      draw2DFallback(frameA, frameB, blend, visualFlip);
    }

    // Posiciona na GPU (0 reflow)
    const tx = finalX - displaySize * 0.5;
    const ty = finalY - displaySize * 0.5;
    const sx = curve.scale * bankScaleX;
    const sy = curve.scale;
    canvas.classList.add("is-active");
    canvas.style.opacity = flightOpacity.toFixed(3);
    canvas.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) rotate(${rotDeg.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;

    // Rastro vivo de brasas e faíscas soltas das pontas das asas durante o voo
    if (!paused && onEmitSparks && pose.flightWeight > 0.25 && flightOpacity > 0.2) {
      sparkAccum += safeDt * (16 + pose.downstrokeLift * 28 + speedMag * 12);
      if (sparkAccum >= 1) {
        const count = Math.min(4, Math.floor(sparkAccum));
        sparkAccum -= count;
        onEmitSparks({
          x: finalX,
          y: finalY,
          vx: curve.vx,
          vy: curve.vy,
          scale: curve.scale,
          count,
          downstroke: pose.downstrokeLift,
        });
      }
    }

    // Mantém rAF vivo enquanto estiver no ar (bater de asas orgânico mesmo com scroll parado!)
    return {
      active: true,
      perchedOpacity,
      needsMoreFrames: !paused && p > 0.008 && p < 0.985,
    };
  }

  function hide() {
    wasAirborne = false;
    canvas.style.opacity = "0";
    canvas.classList.remove("is-active");
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    webgl?.dispose();
    canvas.remove();
  }

  return { update, hide, dispose, isReady: () => atlasReady };
}
