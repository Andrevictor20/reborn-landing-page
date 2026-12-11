// Reborn — Fênix Viva 2.5D Procedural (WebGL 60fps, matemática aperiódica sem loop)
// + Motor Atmosférico de Cinzas 3D e Faíscas com Curl Noise

const IS_MOBILE_QUERY = () => window.innerWidth < 768;

// ---------- Matemática Aperiódica (frequências irracionais: 1, φ, √3, √5 → nunca repete) ----------
function aperiodic(t, seed = 0) {
  const x = t + seed;
  return (
    Math.sin(x * 1.0) * 0.44 +
    Math.sin(x * 1.61803398875 + 1.31) * 0.27 +
    Math.sin(x * 1.73205080757 + 2.47) * 0.17 +
    Math.sin(x * 2.2360679775 + 3.83) * 0.12
  );
}

// ---------- Value / Curl Noise 2D leve (zero alocação no loop) ----------
const NOISE_SIZE = 256;
const NOISE_MASK = NOISE_SIZE - 1;
const noiseGrid = new Float32Array(NOISE_SIZE * NOISE_SIZE);
{
  let seed = 133791;
  for (let i = 0; i < noiseGrid.length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    noiseGrid[i] = seed / 4294967295;
  }
}

function sampleNoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = xi & NOISE_MASK;
  const y0 = yi & NOISE_MASK;
  const x1 = (x0 + 1) & NOISE_MASK;
  const y1 = (y0 + 1) & NOISE_MASK;

  const r0 = y0 * NOISE_SIZE;
  const r1 = y1 * NOISE_SIZE;
  const a = noiseGrid[r0 + x0];
  const b = noiseGrid[r0 + x1];
  const c = noiseGrid[r1 + x0];
  const d = noiseGrid[r1 + x1];

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function curlField(x, y, t, out) {
  const scale = 0.0032;
  const sx = x * scale + t * 0.14;
  const sy = y * scale - t * 0.18;
  const eps = 0.12;
  const nY1 = sampleNoise(sx, sy + eps);
  const nY0 = sampleNoise(sx, sy - eps);
  const nX1 = sampleNoise(sx + eps, sy);
  const nX0 = sampleNoise(sx - eps, sy);
  out.x = (nY1 - nY0) / (2 * eps);
  out.y = -(nX1 - nX0) / (2 * eps);
}

// ---------- Sprites pré-renderizados de brasas (zero shadowBlur em 60fps) ----------
const EMBER_PALETTE_DARK = [
  { core: "#fff6d6", mid: "#f8c948", outer: "rgba(240, 128, 22, 0)" },
  { core: "#ffe49e", mid: "#f08a24", outer: "rgba(224, 62, 26, 0)" },
  { core: "#ffbe6b", mid: "#e8541e", outer: "rgba(180, 32, 12, 0)" },
  { core: "#ff8c52", mid: "#d93616", outer: "rgba(130, 18, 8, 0)" },
];

const EMBER_PALETTE_LIGHT = [
  { core: "#ffdd78", mid: "#d96b12", outer: "rgba(194, 52, 15, 0)" },
  { core: "#ffaa44", mid: "#c9470e", outer: "rgba(170, 42, 10, 0)" },
  { core: "#f06a26", mid: "#b82e0b", outer: "rgba(140, 28, 8, 0)" },
  { core: "#d94a1c", mid: "#9c2409", outer: "rgba(110, 20, 6, 0)" },
];

const ASH_COLORS_DARK = ["#464d5c", "#636b7d", "#8891a4", "#313744"];
const ASH_COLORS_LIGHT = ["#2a2f3a", "#464d5c", "#646c7c", "#7f8696"];

const ASH_SHAPES = [
  [[-0.55, -0.35], [0.15, -0.52], [0.58, -0.1], [0.35, 0.48], [-0.28, 0.42], [-0.52, 0.08]],
  [[-0.48, -0.42], [0.42, -0.28], [0.52, 0.22], [0.05, 0.5], [-0.46, 0.25]],
  [[-0.6, -0.18], [-0.1, -0.45], [0.55, -0.32], [0.42, 0.35], [-0.22, 0.46]],
  [[-0.4, -0.5], [0.32, -0.4], [0.54, 0.14], [0.18, 0.52], [-0.48, 0.32], [-0.55, -0.12]],
  [[-0.52, -0.25], [0.22, -0.46], [0.58, 0.05], [0.1, 0.44], [-0.44, 0.28]],
];

function buildEmberSpriteBank(palette) {
  const sharp = [];
  const bokeh = [];
  for (let i = 0; i < palette.length; i++) {
    const { core, mid, outer } = palette[i];

    const s = document.createElement("canvas");
    s.width = 40;
    s.height = 40;
    const sctx = s.getContext("2d");
    if (sctx) {
      const g = sctx.createRadialGradient(20, 20, 0.5, 20, 20, 20);
      g.addColorStop(0, core);
      g.addColorStop(0.24, mid);
      g.addColorStop(0.55, mid.replace(")", ", 0.32)").replace("rgb(", "rgba("));
      g.addColorStop(1, outer);
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 40, 40);
    }
    sharp.push(s);

    const b = document.createElement("canvas");
    b.width = 56;
    b.height = 56;
    const bctx = b.getContext("2d");
    if (bctx) {
      const g = bctx.createRadialGradient(28, 28, 2, 28, 28, 28);
      g.addColorStop(0, core);
      g.addColorStop(0.38, mid);
      g.addColorStop(1, outer);
      bctx.globalAlpha = 0.78;
      bctx.fillStyle = g;
      bctx.fillRect(0, 0, 56, 56);
    }
    bokeh.push(b);
  }
  return { sharp, bokeh };
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// ---------- WebGL 2.5D Living Phoenix Mesh Rig (60fps, ZERO loop) ----------
// Pivôs anatômicos calibrados no sprite 1400x1400 centralizado:
//   Ombro Asa Direita (principal): (0.45, 0.50)
//   Ombro Asa Traseira (superior): (0.40, 0.43)
//   Pescoço / Cabeça:              (0.34, 0.43)
//   Olho:                          (0.292, 0.333)
//   Raiz da Cauda:                 (0.49, 0.68)
//   Centro do Tórax:               (0.36, 0.56)

const VERT_SRC = `
precision highp float;
attribute vec2 aUv;

uniform float uTime;
uniform float uBreath;
uniform float uWingAngle;
uniform float uBackWingAngle;
uniform float uHeadAngle;
uniform float uTailAngle;
uniform vec2 uLook;
uniform float uSurge;
uniform float uFlight;

varying vec2 vUv;
varying float vEnergyWeight;

vec2 rot2d(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
}

void main() {
  vec2 uv = aUv;
  vec2 p = uv;

  // Âncora firme das patas em repouso; solta e recolhe as garras durante o voo
  float footMask = smoothstep(0.64, 0.76, uv.y) * (1.0 - smoothstep(0.45, 0.56, uv.x));
  float footAnchor = mix(1.0 - footMask, 1.0, uFlight);
  p.x += 0.032 * uFlight * footMask;
  p.y -= 0.042 * uFlight * footMask;

  // 1. Respiração orgânica do tórax e elevação suave do corpo superior
  vec2 chestCenter = vec2(0.36, 0.56);
  vec2 fromChest = uv - chestCenter;
  float chestMask = exp(-dot(fromChest * vec2(4.2, 3.8), fromChest * vec2(4.2, 3.8))) * footAnchor;
  p += fromChest * (uBreath * 0.045 * chestMask);
  // Sobe sutilmente o tronco superior na inspiração
  float upperBody = smoothstep(0.74, 0.48, uv.y);
  p.y -= uBreath * 0.009 * upperBody;
  p.x += uLook.x * 0.008 * upperBody;

  // 2. Asa Principal (Direita) — pivô no ombro (0.45, 0.50)
  // Máscara suave separando a asa direita do corpo e da cauda
  vec2 shoulderR = vec2(0.45, 0.50);
  vec2 relR = p - shoulderR;
  float distR = length(relR);
  float rightSide = smoothstep(0.42, 0.50, uv.x);
  float aboveTail = 1.0 - smoothstep(0.56, 0.67, uv.y);
  float wingRMask = rightSide * aboveTail * smoothstep(0.02, 0.14, distR);

  // Articulação radial + secondary motion progressivo nas pontas das penas
  float tipFactorR = smoothstep(0.08, 0.40, distR);
  float featherWave =
    sin(uTime * 1.85 - distR * 9.5) * 0.022 +
    sin(uTime * 3.01 - distR * 13.0 + 1.7) * 0.011;
  float angleR = (uWingAngle + featherWave * (1.0 + uSurge * 0.9)) * wingRMask * (0.42 + 0.78 * tipFactorR);
  vec2 rotatedR = shoulderR + rot2d(relR, angleR);
  // Leve abertura/estiramento natural na extensão da asa
  rotatedR += normalize(relR + vec2(0.0001)) * (uWingAngle * -0.032 * wingRMask * tipFactorR);
  p = mix(p, rotatedR, wingRMask);

  // 3. Asa Traseira (Esquerda/Superior) — pivô (0.40, 0.43), sem tocar na cabeça/bico
  vec2 shoulderL = vec2(0.40, 0.43);
  vec2 relL = p - shoulderL;
  float distL = length(relL);
  // Região geométrica da asa traseira: acima de y=0.44 e à direita da linha do pescoço/crista
  float backWingX = smoothstep(0.35, 0.41, uv.x) * (1.0 - smoothstep(0.49, 0.55, uv.x));
  float backWingY = 1.0 - smoothstep(0.38, 0.47, uv.y);
  // Exclui o bico e a cabeça (x < 0.39 e y > 0.25)
  float notHead = 1.0 - (1.0 - smoothstep(0.35, 0.40, uv.x)) * smoothstep(0.24, 0.32, uv.y);
  float wingLMask = backWingX * backWingY * notHead * smoothstep(0.02, 0.11, distL);

  float tipFactorL = smoothstep(0.06, 0.28, distL);
  float featherWaveL = sin(uTime * 1.62 - distL * 8.5 + 0.9) * 0.018;
  float angleL = (uBackWingAngle + featherWaveL) * wingLMask * (0.45 + 0.75 * tipFactorL);
  vec2 rotatedL = shoulderL + rot2d(relL, angleL);
  p = mix(p, rotatedL, wingLMask);

  // 4. Cabeça e Pescoço — pivô (0.34, 0.43), olhar vivo acompanhando o mouse
  vec2 neckPivot = vec2(0.34, 0.43);
  vec2 relH = p - neckPivot;
  float headMask = (1.0 - smoothstep(0.37, 0.44, uv.x)) * (1.0 - smoothstep(0.39, 0.48, uv.y));
  float headDist = smoothstep(0.01, 0.12, length(relH));
  float hAngle = (uHeadAngle + uLook.x * 0.075 - uLook.y * 0.055) * headMask * headDist;
  vec2 rotatedH = neckPivot + rot2d(relH, hAngle);
  rotatedH.y += uLook.y * 0.008 * headMask;
  p = mix(p, rotatedH, headMask);

  // 5. Cauda (penas vermelhas) — pivô (0.49, 0.68), balanço no ar quente
  vec2 tailPivot = vec2(0.49, 0.68);
  vec2 relT = p - tailPivot;
  float distT = length(relT);
  float tailMask = smoothstep(0.46, 0.53, uv.x) * smoothstep(0.62, 0.70, uv.y) * smoothstep(0.02, 0.10, distT);
  float tailWave = sin(uTime * 1.48 - distT * 10.0 + 2.1) * 0.024;
  float tAngle = (uTailAngle + tailWave) * tailMask * smoothstep(0.02, 0.24, distT);
  vec2 rotatedT = tailPivot + rot2d(relT, tAngle);
  p = mix(p, rotatedT, tailMask);

  vUv = uv;
  vEnergyWeight = clamp(wingRMask + wingLMask * 0.8 + tailMask * 0.6 + chestMask * 0.8, 0.0, 1.0);

  // Inclinação aerodinâmica do corpo em posição de voo (mergulho suave para frente/cima)
  vec2 flightPivot = vec2(0.40, 0.52);
  p = mix(p, flightPivot + rot2d(p - flightPivot, -0.16 * uFlight), smoothstep(0.0, 0.45, uFlight));

  // Converte [0..1] para clip-space [-1..1] (Y invertido porque UV.y=0 é topo)
  vec2 clip = vec2(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
uniform sampler2D uTex;
uniform float uTime;
uniform float uIsLight;
uniform float uSurge;
uniform float uBreath;

varying vec2 vUv;
varying float vEnergyWeight;

void main() {
  vec4 tex = texture2D(uTex, vUv);
  if (tex.a < 0.008) discard;

  vec3 c = tex.rgb;

  // Detecta exclusivamente as trilhas douradas/laranja dos circuitos PCB
  float warmth = smoothstep(0.16, 0.52, c.r - c.b) * smoothstep(0.24, 0.68, max(c.r, c.g));

  // Ondas aperiódicas de energia percorrendo o circuito a partir do coração da fênix (0.37, 0.55)
  float distCore = length(vUv - vec2(0.37, 0.55));
  float diagCoord = vUv.x * 0.85 - vUv.y * 0.55;

  // Frequências irracionais para que o pulso elétrico nunca pareça mecânico/repetitivo
  float w1 = sin(distCore * 19.0 - uTime * 2.35 + sin(uTime * 0.618) * 1.4);
  float w2 = sin(diagCoord * 14.0 - uTime * 1.453 + cos(uTime * 0.866) * 1.2);
  float pulseBand = smoothstep(0.58, 0.99, w1 * 0.62 + w2 * 0.38);

  // Surto energético suave quando ela abre as asas ou o usuário interage
  float surgeWave = smoothstep(0.35, 1.0, sin(distCore * 14.0 - uTime * 5.2)) * uSurge;
  float energy = (pulseBand * (0.28 + 0.14 * uBreath) + surgeWave * 0.55) * warmth;

  // Olho vivo pulsante em (0.292, 0.333)
  float eyeDist = length((vUv - vec2(0.292, 0.333)) * vec2(1.0, 1.45));
  float eyeGlow = smoothstep(0.028, 0.005, eyeDist) * (0.28 + 0.22 * sin(uTime * 1.9 + sin(uTime * 0.73)) + 0.45 * uSurge);

  if (uIsLight > 0.5) {
    // No tema porcelana, eleva sutilmente o brilho dourado sem estourar para branco lavado
    vec3 goldLight = vec3(1.0, 0.76, 0.22);
    c = mix(c, min(vec3(1.0), c + goldLight * 0.48), energy * 0.68);
    c += vec3(1.0, 0.68, 0.18) * eyeGlow * 0.45;
  } else {
    // No tema escuro, brilho incandescente ouro-branco nas trilhas de circuito e no olho
    vec3 hotGold = vec3(1.0, 0.86, 0.48);
    c = min(vec3(1.0), c + hotGold * energy * 0.62 + vec3(1.0, 0.92, 0.62) * eyeGlow * 0.85);
  }

  gl_FragColor = vec4(c * tex.a, tex.a);
}
`;

function buildGridMesh(segs) {
  const verts = [];
  const indices = [];
  for (let y = 0; y <= segs; y++) {
    const v = y / segs;
    for (let x = 0; x <= segs; x++) {
      const u = x / segs;
      verts.push(u, v);
    }
  }
  const stride = segs + 1;
  for (let y = 0; y < segs; y++) {
    for (let x = 0; x < segs; x++) {
      const i0 = y * stride + x;
      const i1 = i0 + 1;
      const i2 = i0 + stride;
      const i3 = i2 + 1;
      indices.push(i0, i2, i1, i1, i2, i3);
    }
  }
  return {
    vertices: new Float32Array(verts),
    indices: new Uint16Array(indices),
  };
}

function createLivingPhoenixWebGL(canvas) {
  const opts = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: true,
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

  const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }

  // Malha densa 56x56 (6.272 triângulos) para deformação orgânica suave sem facetas
  const mesh = buildGridMesh(56);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);

  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

  const aUv = gl.getAttribLocation(prog, "aUv");
  const locs = {
    uTex: gl.getUniformLocation(prog, "uTex"),
    uTime: gl.getUniformLocation(prog, "uTime"),
    uIsLight: gl.getUniformLocation(prog, "uIsLight"),
    uBreath: gl.getUniformLocation(prog, "uBreath"),
    uWingAngle: gl.getUniformLocation(prog, "uWingAngle"),
    uBackWingAngle: gl.getUniformLocation(prog, "uBackWingAngle"),
    uHeadAngle: gl.getUniformLocation(prog, "uHeadAngle"),
    uTailAngle: gl.getUniformLocation(prog, "uTailAngle"),
    uLook: gl.getUniformLocation(prog, "uLook"),
    uSurge: gl.getUniformLocation(prog, "uSurge"),
    uFlight: gl.getUniformLocation(prog, "uFlight"),
  };

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  gl.useProgram(prog);
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(locs.uTex, 0);
  gl.clearColor(0, 0, 0, 0);

  let ready = false;

  return {
    gl,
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
      gl.uniform1f(locs.uTime, u.time);
      gl.uniform1f(locs.uIsLight, u.isLight ? 1.0 : 0.0);
      gl.uniform1f(locs.uBreath, u.breath);
      gl.uniform1f(locs.uWingAngle, u.wingAngle);
      gl.uniform1f(locs.uBackWingAngle, u.backWingAngle);
      gl.uniform1f(locs.uHeadAngle, u.headAngle);
      gl.uniform1f(locs.uTailAngle, u.tailAngle);
      gl.uniform2f(locs.uLook, u.lookX, u.lookY);
      gl.uniform1f(locs.uSurge, u.surge);
      gl.uniform1f(locs.uFlight, u.flight || 0.0);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      try {
        gl.deleteTexture(tex);
        gl.deleteBuffer(vbo);
        gl.deleteBuffer(ibo);
        gl.deleteProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      } catch {}
    },
  };
}

const DEFAULT_ATMOSPHERE = {
  opacity: 1,
  emberWeight: 1,
  streakAllowed: 1,
  windX: 0,
  marginBias: 0,
  heatPulse: 0.2,
};

// ---------- Motor de Cinzas 3D & Faíscas com Curl Noise ----------
function createParticle(width, height, anchor, isLight, opts = {}, atmo = DEFAULT_ATMOSPHERE) {
  const {
    initial = false,
    burst = false,
    burstX = width * 0.5,
    burstY = height * 0.5,
  } = opts;

  const fromPhoenix = !burst && anchor.valid && atmo.marginBias < 0.35 && Math.random() < 0.48 * (1 - atmo.marginBias);
  const depth = burst
    ? 0.5 + Math.random() * 0.5
    : Math.pow(Math.random(), 1.35) * 0.72 + 0.28;

  const roll = Math.random();
  const streakProb = 0.26 * atmo.streakAllowed * atmo.emberWeight;
  const emberProb = 0.34 * atmo.emberWeight + atmo.heatPulse * 0.14;
  const kind = burst
    ? roll < 0.56
      ? "streak"
      : roll < 0.84
      ? "ember"
      : "ash"
    : roll < streakProb
    ? "streak"
    : roll < streakProb + emberProb
    ? "ember"
    : "ash";

  const useMargin = !burst && !fromPhoenix && atmo.marginBias > 0.08 && Math.random() < Math.min(0.92, atmo.marginBias);
  const sideBand = width >= 1280 ? width * 0.19 : width * 0.15;

  let x;
  let y;
  if (burst) {
    const spread = Math.min(width, height) * 0.085;
    x = burstX + (Math.random() - 0.5) * spread;
    y = burstY + (Math.random() - 0.5) * spread;
  } else if (initial) {
    if (fromPhoenix) {
      x = anchor.cx + (Math.random() - 0.5) * anchor.w * 1.1;
      y = anchor.cy + (Math.random() - 0.5) * anchor.h * 1.05;
    } else if (useMargin) {
      x = Math.random() < 0.5 ? Math.random() * sideBand : width - Math.random() * sideBand;
      y = Math.random() * height;
    } else {
      x = Math.random() * width;
      y = Math.random() * height;
    }
  } else if (fromPhoenix) {
    // Emite ao longo das asas e da cauda da fênix
    const zone = Math.random();
    if (zone < 0.65) {
      // Asa principal direita (UV x: 0.45..0.78, y: 0.16..0.58)
      const t = Math.random();
      x = anchor.left + anchor.w * (0.45 + t * 0.34 + (Math.random() - 0.5) * 0.08);
      y = anchor.top + anchor.h * (0.50 - t * 0.34 + (Math.random() - 0.5) * 0.12);
    } else if (zone < 0.85) {
      // Cauda vermelha (UV x: 0.50..0.72, y: 0.66..0.80)
      const t = Math.random();
      x = anchor.left + anchor.w * (0.50 + t * 0.22);
      y = anchor.top + anchor.h * (0.68 + t * 0.12);
    } else {
      // Peito / asa traseira
      x = anchor.left + anchor.w * (0.28 + Math.random() * 0.24);
      y = anchor.top + anchor.h * (0.22 + Math.random() * 0.42);
    }
  } else if (useMargin) {
    x = Math.random() < 0.5 ? Math.random() * sideBand : width - Math.random() * sideBand;
    y = atmo.marginBias > 0.35 && Math.random() < 0.45
      ? Math.random() * height
      : height + 8 + Math.random() * 44;
  } else {
    x = Math.random() * (width + 120) - 60;
    y = height + 8 + Math.random() * 44;
  }

  let vx;
  let vy;
  if (burst) {
    const ang = -Math.PI * (0.14 + Math.random() * 0.76) + (Math.random() - 0.5) * 0.85;
    const spd = (95 + Math.random() * 215) * (0.65 + depth * 0.55);
    vx = Math.cos(ang) * spd - 32;
    vy = Math.sin(ang) * spd - 30;
  } else if (kind === "streak") {
    vx = (Math.random() - 0.56) * 34 * depth;
    vy = -(46 + Math.random() * 76) * (0.55 + depth * 0.65);
  } else if (kind === "ember") {
    vx = (Math.random() - 0.55) * 20 * depth;
    vy = -(22 + Math.random() * 42) * (0.5 + depth * 0.6);
  } else {
    vx = (Math.random() - 0.52) * 18 * depth;
    vy = -(12 + Math.random() * 26) * (0.5 + depth * 0.55);
  }

  const maxLife = burst
    ? 0.95 + Math.random() * 1.15
    : kind === "streak"
    ? 2.2 + Math.random() * 2.4
    : kind === "ember"
    ? 3.8 + Math.random() * 4.2
    : 5.0 + Math.random() * 5.0;

  const baseSize =
    kind === "streak"
      ? (1.1 + Math.random() * 1.7) * (0.65 + depth * 0.65)
      : kind === "ember"
      ? (1.5 + Math.random() * 2.4) * (0.6 + depth * 0.8)
      : (2.6 + Math.random() * 4.2) * (0.65 + depth * 0.75);

  const ashPalette = isLight ? ASH_COLORS_LIGHT : ASH_COLORS_DARK;

  return {
    x,
    y,
    vx,
    vy,
    depth,
    kind,
    size: baseSize,
    life: initial ? Math.random() * maxLife : 0,
    maxLife,
    burst,
    colorIdx: Math.floor(Math.random() * 4),
    ashColor: ashPalette[Math.floor(Math.random() * ashPalette.length)],
    shapeIdx: Math.floor(Math.random() * ASH_SHAPES.length),
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 2.4,
    pitch: Math.random() * Math.PI * 2,
    vPitch: (Math.random() - 0.5) * 3.1,
    roll: Math.random() * Math.PI * 2,
    vRoll: (Math.random() - 0.5) * 2.3,
    flickerFreq: 5.5 + Math.random() * 9.0,
    flickerPhase: Math.random() * Math.PI * 2,
    warmRim: fromPhoenix || Math.random() < 0.28 + atmo.heatPulse * 0.45,
    baseAlpha:
      kind === "ash"
        ? (isLight ? 0.24 : 0.22) + Math.random() * 0.24
        : (isLight ? 0.54 : 0.52) + Math.random() * 0.44,
  };
}

// ---------- Inicialização Principal ----------
export async function initPhoenix(
  canvas,
  {
    reducedMotion,
    heroAshesCanvas = null,
    sceneWrap = null,
    onReady,
    onError,
  } = {}
) {
  const noop = {
    dispose: () => {},
    playFromStart: () => {},
    triggerBurst: () => {},
    triggerGesture: () => {},
    setAtmosphereProfile: () => {},
    setFlightState: () => {},
    emitFlightSparks: () => {},
    setPaused: () => {},
  };

  const prefersReduced =
    typeof reducedMotion === "boolean"
      ? reducedMotion
      : matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!canvas) {
    onError?.();
    return noop;
  }

  const wrap = sceneWrap || canvas.parentElement;
  const heroAshesCtx = heroAshesCanvas ? heroAshesCanvas.getContext("2d") : null;
  const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = matchMedia("(hover: hover) and (pointer: fine)");
  const isLightTheme = () => document.documentElement.dataset.theme === "light";

  const spriteBankDark = buildEmberSpriteBank(EMBER_PALETTE_DARK);
  const spriteBankLight = buildEmberSpriteBank(EMBER_PALETTE_LIGHT);

  let disposed = false;
  let running = false;
  let userPaused = false;
  let sceneVisible = true;
  let rafId = 0;
  let lastNow = 0;
  // Seed aleatória inicial para cada visita começar numa fase orgânica única
  let elapsed = Math.random() * 120;
  let burstParticles = [];
  let particles = [];
  let intersectionObserver = null;
  let resizeObserver = null;

  const atmosphere = { ...DEFAULT_ATMOSPHERE };

  // Física de mola para gestos majestosos orgânicos (abertura de asas em intervalos aleatórios ou interação)
  let gesturePos = 0;
  let gestureVel = 0;
  let gestureTarget = 0;
  let gestureHoldTimer = 0;
  let nextGestureIn = 3.6 + Math.random() * 4.2;
  let surgeEnergy = 0;

  let lookX = 0;
  let lookY = 0;
  let flightAmount = 0;
  let flightTarget = 0;
  let flightVelocity = 0;
  let flightPhase = 0;

  const sceneSize = { width: 0, height: 0, dpr: 1 };
  const ashesSize = { width: 0, height: 0, dpr: 1 };
  const phoenixAnchorBase = { left: 0, top: 0, w: 0, h: 0, valid: false };
  const phoenixAnchor = { left: 0, top: 0, cx: 0, cy: 0, w: 0, h: 0, valid: false };
  const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
  const curlTmp = { x: 0, y: 0 };

  // Cria WebGL 2.5D procedural (com fallback limpo para Canvas 2D)
  let webgl = createLivingPhoenixWebGL(canvas);
  let fallbackCtx = webgl ? null : canvas.getContext("2d");

  const useSmallAsset = !webgl || (IS_MOBILE_QUERY() && (devicePixelRatio || 1) < 1.5);
  const darkAssetUrl = new URL(
    useSmallAsset ? "../../assets/images/phoenix-rest-dark-720.webp" : "../../assets/images/phoenix-rest-dark.webp?v=43",
    import.meta.url
  ).href;
  const lightAssetUrl = new URL(
    useSmallAsset ? "../../assets/images/phoenix-rest-light-720.webp" : "../../assets/images/phoenix-rest-light.webp?v=43",
    import.meta.url
  ).href;

  let imgDark = isLightTheme() ? null : await loadImage(darkAssetUrl);
  let imgLight = isLightTheme() ? await loadImage(lightAssetUrl) : null;

  if (disposed) {
    webgl?.dispose();
    return noop;
  }

  const ensureThemeImage = async () => {
    if (isLightTheme() && !imgLight) {
      imgLight = await loadImage(lightAssetUrl);
    } else if (!isLightTheme() && !imgDark) {
      imgDark = await loadImage(darkAssetUrl);
    }
  };

  const getPhoenixImage = () => (isLightTheme() ? imgLight : imgDark) || imgDark || imgLight;
  if (!getPhoenixImage()) {
    webgl?.dispose();
    onError?.();
    return noop;
  }

  const uploadThemeImage = () => {
    const img = getPhoenixImage();
    if (!img) {
      ensureThemeImage().then(() => {
        if (!disposed) uploadThemeImage();
      });
      return;
    }
    if (webgl && img) {
      if (!webgl.setImage(img)) {
        webgl.dispose();
        webgl = null;
        fallbackCtx = canvas.getContext("2d");
      }
    }
  };
  uploadThemeImage();

  const updateAnchorForScroll = () => {
    if (!phoenixAnchorBase.valid || !sceneVisible) {
      phoenixAnchor.valid = false;
      return;
    }
    const sy = window.scrollY || 0;
    phoenixAnchor.left = phoenixAnchorBase.left;
    phoenixAnchor.top = phoenixAnchorBase.top - sy;
    phoenixAnchor.cx = phoenixAnchor.left + phoenixAnchorBase.w * 0.5;
    phoenixAnchor.cy = phoenixAnchor.top + phoenixAnchorBase.h * 0.5;
    phoenixAnchor.w = phoenixAnchorBase.w;
    phoenixAnchor.h = phoenixAnchorBase.h;
    phoenixAnchor.valid = true;
  };

  const syncAnchor = () => {
    if (!heroAshesCanvas || !wrap) {
      phoenixAnchorBase.valid = false;
      phoenixAnchor.valid = false;
      return;
    }
    const heroRect = heroAshesCanvas.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();
    if (!heroRect.width || !wrapRect.width) {
      phoenixAnchorBase.valid = false;
      phoenixAnchor.valid = false;
      return;
    }
    const sy = window.scrollY || 0;
    phoenixAnchorBase.left = wrapRect.left - heroRect.left;
    phoenixAnchorBase.top = wrapRect.top - heroRect.top + sy;
    phoenixAnchorBase.w = wrapRect.width;
    phoenixAnchorBase.h = wrapRect.height;
    phoenixAnchorBase.valid = true;
    updateAnchorForScroll();
  };

  const syncAllSizes = () => {
    const mobile = IS_MOBILE_QUERY();
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || canvas.clientWidth;
      const h = rect.height || canvas.clientHeight;
      if (w && h) {
        const dpr = Math.min(devicePixelRatio || 1, mobile ? 2 : 2.5);
        sceneSize.width = w;
        sceneSize.height = h;
        sceneSize.dpr = dpr;
        const pw = Math.round(w * dpr);
        const ph = Math.round(h * dpr);
        if (webgl) {
          webgl.resize(pw, ph);
        } else if (fallbackCtx) {
          if (canvas.width !== pw || canvas.height !== ph) {
            canvas.width = pw;
            canvas.height = ph;
          }
          fallbackCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
    }
    if (heroAshesCanvas && heroAshesCtx) {
      const rect = heroAshesCanvas.getBoundingClientRect();
      const w = rect.width || heroAshesCanvas.clientWidth;
      const h = rect.height || heroAshesCanvas.clientHeight;
      if (w && h) {
        const dpr = Math.min(devicePixelRatio || 1, mobile ? 1 : 1.15);
        ashesSize.width = w;
        ashesSize.height = h;
        ashesSize.dpr = dpr;
        const pw = Math.round(w * dpr);
        const ph = Math.round(h * dpr);
        if (heroAshesCanvas.width !== pw || heroAshesCanvas.height !== ph) {
          heroAshesCanvas.width = pw;
          heroAshesCanvas.height = ph;
        }
        heroAshesCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    syncAnchor();
  };

  // Dispara um gesto orgânico de abertura de asa + surto nos circuitos + leve rajada de brasas das penas
  const triggerGesture = (strength = 1, withSparks = false) => {
    gestureTarget = Math.min(1.35, 0.72 + Math.random() * 0.52) * strength;
    gestureHoldTimer = 0.42 + Math.random() * 0.48;
    surgeEnergy = Math.max(surgeEnergy, Math.min(1.0, 0.75 * strength));
    nextGestureIn = 4.6 + Math.random() * 5.8;

    if (withSparks && heroAshesCanvas && !prefersReduced && !reducedMotionQuery.matches) {
      const { width, height } = ashesSize;
      if (width && height && phoenixAnchor.valid) {
        const count = IS_MOBILE_QUERY() ? 10 : 18;
        const light = isLightTheme();
        const bx = phoenixAnchor.left + phoenixAnchor.w * 0.60;
        const by = phoenixAnchor.top + phoenixAnchor.h * 0.36;
        for (let i = 0; i < count; i++) {
          burstParticles.push(
            createParticle(width, height, phoenixAnchor, light, {
              burst: true,
              burstX: bx,
              burstY: by,
            })
          );
        }
      }
    }
  };

  const renderLivingPhoenix = (dt, staticMode = false) => {
    const light = isLightTheme();

    if (staticMode) {
      if (webgl) {
        webgl.render({
          time: 0,
          isLight: light,
          breath: 0,
          wingAngle: 0,
          backWingAngle: 0,
          headAngle: 0,
          tailAngle: 0,
          lookX: 0,
          lookY: 0,
          surge: 0,
          flight: 0,
        });
      } else if (fallbackCtx) {
        const img = getPhoenixImage();
        if (img) {
          fallbackCtx.clearRect(0, 0, sceneSize.width, sceneSize.height);
          fallbackCtx.drawImage(img, 0, 0, sceneSize.width, sceneSize.height);
        }
      }
      return;
    }

    // Agenda gestos espontâneos irregulares (jamais metronômicos!)
    nextGestureIn -= dt;
    if (nextGestureIn <= 0) {
      triggerGesture(0.75 + Math.random() * 0.45, Math.random() < 0.65);
    }

    if (gestureHoldTimer > 0) {
      gestureHoldTimer -= dt;
      if (gestureHoldTimer <= 0) gestureTarget = 0;
    }

    // Física de mola (spring-damper) macia e orgânica para a abertura da asa
    const stiffness = gestureTarget > gesturePos ? 16.0 : 8.5;
    const damping = gestureTarget > gesturePos ? 5.6 : 4.2;
    const acc = (gestureTarget - gesturePos) * stiffness - gestureVel * damping;
    gestureVel += acc * dt;
    gesturePos += gestureVel * dt;

    // Decaimento suave do surto de energia nos circuitos
    surgeEnergy = Math.max(0, surgeEnergy - dt * 0.85);

    // Olhar orgânico seguindo o cursor (desktop)
    let targetLookX = 0;
    let targetLookY = 0;
    if (pointer.active && phoenixAnchor.valid) {
      targetLookX = Math.max(-1, Math.min(1, (pointer.x - phoenixAnchor.cx) / Math.max(ashesSize.width * 0.45, 1)));
      targetLookY = Math.max(-1, Math.min(1, (pointer.y - phoenixAnchor.cy) / Math.max(ashesSize.height * 0.45, 1)));
    }
    lookX += (targetLookX - lookX) * Math.min(1, dt * 3.8);
    lookY += (targetLookY - lookY) * Math.min(1, dt * 3.8);

    // Suaviza transição entre repouso e posição de voo + cadência natural de batida de asas
    flightAmount += (flightTarget - flightAmount) * Math.min(1, dt * 10.0);
    if (flightAmount > 0.008) {
      flightPhase += dt * (15.5 + Math.min(1.8, Math.abs(flightVelocity)) * 8.5);
    }
    const beat = flightAmount > 0.008 ? Math.sin(flightPhase) + 0.28 * Math.sin(flightPhase * 2.0) : 0;

    // Ondas aperiódicas independentes para cada região anatômica
    const breath = aperiodic(elapsed * 0.92, 0.0) + beat * 0.32 * flightAmount;
    const wingIdle = aperiodic(elapsed * 1.08, 13.7) * 0.085 * (1 - flightAmount * 0.5);
    const backWingIdle = aperiodic(elapsed * 0.98, 29.4) * 0.072 * (1 - flightAmount * 0.5);
    const headIdle = aperiodic(elapsed * 0.64, 51.2) * 0.048 * (1 - flightAmount * 0.5);
    const tailIdle = aperiodic(elapsed * 1.24, 77.9) * 0.068;

    // Abertura majestosa + batida de asas realista em voo (downstroke forte, upstroke suave)
    const wingAngle = wingIdle - gesturePos * 0.145 + (-0.32 + beat * 0.44) * flightAmount;
    const backWingAngle = backWingIdle + gesturePos * 0.115 + (0.24 - beat * 0.34) * flightAmount;
    const headAngle = headIdle + gesturePos * 0.032 - 0.06 * flightAmount;
    const tailAngle = tailIdle + gesturePos * 0.065 + (beat * 0.14 + 0.08) * flightAmount;
    const surgeEff = Math.min(1, surgeEnergy + flightAmount * 0.32);

    if (webgl) {
      webgl.render({
        time: elapsed,
        isLight: light,
        breath,
        wingAngle,
        backWingAngle,
        headAngle,
        tailAngle,
        lookX,
        lookY,
        surge: surgeEff,
        flight: flightAmount,
      });
    } else if (fallbackCtx) {
      const img = getPhoenixImage();
      if (img) {
        const w = sceneSize.width;
        const h = sceneSize.height;
        const s = 1 + breath * 0.012;
        const dy = -breath * 3.5;
        fallbackCtx.clearRect(0, 0, w, h);
        fallbackCtx.drawImage(img, (w * (1 - s)) * 0.5, (h * (1 - s)) * 0.5 + dy, w * s, h * s);
      }
    }
  };

  // ---------- Loop de Partículas (Cinzas 3D + Faíscas com Velocity Streaks) ----------
  const targetParticleCount = () => {
    const base = IS_MOBILE_QUERY() ? 66 : 134;
    return Math.max(18, Math.round(base * (0.4 + 0.6 * atmosphere.opacity)));
  };

  const ensureParticles = (width, height) => {
    const desired = targetParticleCount();
    const light = isLightTheme();
    while (particles.length < desired) {
      particles.push(createParticle(width, height, phoenixAnchor, light, { initial: true }, atmosphere));
    }
    if (particles.length > desired) {
      particles.length = desired;
    }
  };

  const updateAndDrawParticles = (dt) => {
    if (!heroAshesCanvas || !heroAshesCtx || prefersReduced || reducedMotionQuery.matches) return;
    const { width, height } = ashesSize;
    if (!width || !height) return;

    heroAshesCtx.clearRect(0, 0, width, height);
    if (atmosphere.opacity <= 0.015) return;

    ensureParticles(width, height);
    const light = isLightTheme();
    const bank = light ? spriteBankLight : spriteBankDark;

    const wingPush = Math.max(0, gesturePos);
    const globalOpacity = atmosphere.opacity;
    const windX = atmosphere.windX;
    const marginBias = atmosphere.marginBias;
    const applyMarginFade = marginBias > 0.25 && width >= 1024;
    const leftBand = width * 0.20;
    const rightBand = width * 0.80;
    const fadeSpan = Math.max(1, width * 0.14);

    const calcMarginFade = (px, isBurst) => {
      if (isBurst || !applyMarginFade || px <= leftBand || px >= rightBand) return 1;
      const distToEdge = Math.min(px - leftBand, rightBand - px) / fadeSpan;
      const centerWeight = distToEdge < 1 ? distToEdge : 1;
      return 1 - marginBias * 0.84 * centerWeight;
    };

    const updateList = (list, isBurstList) => {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += dt;

        if (
          p.life >= p.maxLife ||
          p.y < -36 ||
          p.x < -80 ||
          p.x > width + 80 ||
          p.y > height + 90
        ) {
          if (isBurstList) {
            list.splice(i, 1);
          } else {
            list[i] = createParticle(width, height, phoenixAnchor, light, { initial: false }, atmosphere);
          }
          continue;
        }

        curlField(p.x, p.y, elapsed, curlTmp);
        const turbStrength = p.kind === "ash" ? 42 : p.kind === "ember" ? 54 : 68;
        p.vx += (curlTmp.x * turbStrength + windX) * p.depth * dt;
        p.vy += (curlTmp.y * turbStrength * 0.55 - (p.kind === "ash" ? 7 : 18)) * dt;

        if (phoenixAnchor.valid) {
          const dxA = p.x - phoenixAnchor.cx;
          const dyA = p.y - phoenixAnchor.cy;
          const distSqA = dxA * dxA + dyA * dyA;
          const maxR = phoenixAnchor.w * 0.72;
          if (distSqA < maxR * maxR && distSqA > 1) {
            const falloff = 1 - Math.sqrt(distSqA) / maxR;
            p.vx += (-14 - wingPush * 34) * falloff * dt;
            p.vy -= (12 + wingPush * 32) * falloff * dt;
          }
        }

        if (pointer.active) {
          const dxP = p.x - pointer.x;
          const dyP = p.y - pointer.y;
          const d2 = dxP * dxP + dyP * dyP;
          const rad = 135;
          if (d2 < rad * rad && d2 > 4) {
            const d = Math.sqrt(d2);
            const push = (1 - d / rad) * 185 * dt;
            p.vx += (dxP / d) * push + pointer.vx * 0.04;
            p.vy += (dyP / d) * push + pointer.vy * 0.04;
          }
        }

        const drag = p.burst ? Math.pow(0.955, dt * 60) : Math.pow(0.985, dt * 60);
        p.vx *= drag;
        p.vy *= drag;

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.kind === "ash") {
          p.rot += p.vRot * dt;
          p.pitch += p.vPitch * dt;
          p.roll += p.vRoll * dt;
        }
      }
    };

    updateList(particles, false);
    if (burstParticles.length) updateList(burstParticles, true);

    // 1º Passe: Flocos de cinza com tombamento 3D
    heroAshesCtx.save();
    heroAshesCtx.globalCompositeOperation = "source-over";
    const drawAshList = (list) => {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p.kind !== "ash") continue;

        const prog = p.life / p.maxLife;
        const fadeIn = Math.min(1, prog / 0.14);
        const fadeOut = prog > 0.65 ? Math.max(0, 1 - (prog - 0.65) / 0.35) : 1;
        const alpha =
          p.baseAlpha *
          fadeIn *
          fadeOut *
          (0.55 + p.depth * 0.45) *
          globalOpacity *
          calcMarginFade(p.x, p.burst);
        if (alpha <= 0.01) continue;

        const sx = Math.cos(p.pitch);
        const sy = Math.cos(p.roll);
        const scaleX = (sx >= 0 ? 1 : -1) * Math.max(0.18, Math.abs(sx));
        const scaleY = (sy >= 0 ? 1 : -1) * Math.max(0.22, Math.abs(sy));

        heroAshesCtx.save();
        heroAshesCtx.translate(p.x, p.y);
        heroAshesCtx.rotate(p.rot);
        heroAshesCtx.scale(scaleX, scaleY);
        heroAshesCtx.globalAlpha = alpha;
        heroAshesCtx.fillStyle = p.ashColor;

        const shape = ASH_SHAPES[p.shapeIdx];
        const sz = p.size;
        heroAshesCtx.beginPath();
        heroAshesCtx.moveTo(shape[0][0] * sz, shape[0][1] * sz);
        for (let k = 1; k < shape.length; k++) {
          heroAshesCtx.lineTo(shape[k][0] * sz, shape[k][1] * sz);
        }
        heroAshesCtx.closePath();
        heroAshesCtx.fill();

        if (p.warmRim && Math.abs(sx) > 0.55) {
          heroAshesCtx.strokeStyle = light ? "rgba(194, 52, 15, 0.38)" : "rgba(245, 165, 52, 0.34)";
          heroAshesCtx.lineWidth = 0.7;
          heroAshesCtx.stroke();
        }
        heroAshesCtx.restore();
      }
    };
    drawAshList(particles);
    if (burstParticles.length) drawAshList(burstParticles);
    heroAshesCtx.restore();

    // 2º Passe: Brasas incandescentes e faíscas com rastro de velocidade
    heroAshesCtx.save();
    heroAshesCtx.globalCompositeOperation = light ? "source-over" : "lighter";

    const drawGlowList = (list) => {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p.kind === "ash") continue;

        const prog = p.life / p.maxLife;
        const fadeIn = Math.min(1, prog / (p.burst ? 0.08 : 0.12));
        const fadeOut = Math.pow(Math.max(0, 1 - prog), 1.35);
        const flicker = 0.72 + 0.28 * Math.sin(elapsed * p.flickerFreq + p.flickerPhase);
        const alpha = Math.min(
          1,
          p.baseAlpha * fadeIn * fadeOut * flicker * globalOpacity * calcMarginFade(p.x, p.burst)
        );
        if (alpha <= 0.015) continue;

        const tempIdx = Math.min(3, Math.floor(p.colorIdx * 0.45 + prog * 3.1));
        const useBokeh = p.depth > 0.82 && p.kind === "ember";
        const sprite = useBokeh ? bank.bokeh[tempIdx] : bank.sharp[tempIdx];

        if (p.kind === "streak") {
          const speed = Math.hypot(p.vx, p.vy);
          const angle = Math.atan2(p.vy, p.vx);
          const streakLen = Math.min(26, Math.max(p.size * 2.2, speed * 0.13));

          heroAshesCtx.save();
          heroAshesCtx.translate(p.x, p.y);
          heroAshesCtx.rotate(angle);
          heroAshesCtx.globalAlpha = alpha;

          const rx = streakLen * 1.15;
          const ry = p.size * 2.2;
          heroAshesCtx.drawImage(sprite, -rx * 1.35, -ry, rx * 2.1, ry * 2);

          heroAshesCtx.fillStyle = light ? "#ffb84d" : "#fff5d4";
          heroAshesCtx.globalAlpha = alpha * 0.85;
          heroAshesCtx.beginPath();
          heroAshesCtx.ellipse(0, 0, Math.max(1.2, streakLen * 0.42), Math.max(0.6, p.size * 0.42), 0, 0, Math.PI * 2);
          heroAshesCtx.fill();
          heroAshesCtx.restore();
        } else {
          const bokehMult = light ? 3.8 : 5.0;
          const r = p.size * (useBokeh ? bokehMult : 3.2);
          heroAshesCtx.globalAlpha = useBokeh ? alpha * (light ? 0.42 : 0.62) : alpha;
          heroAshesCtx.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
        }
      }
    };

    drawGlowList(particles);
    if (burstParticles.length) drawGlowList(burstParticles);
    heroAshesCtx.restore();
  };

  // ---------- Loop Principal 60fps ----------
  const isAmbientActive = () =>
    Boolean(heroAshesCanvas && heroAshesCtx && (atmosphere.opacity > 0.015 || burstParticles.length > 0));

  const stop = () => {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  let lastAshesDraw = 0;

  const tick = (now) => {
    if (!running || disposed || document.hidden) return;
    const ambientOn = isAmbientActive();
    if (!sceneVisible && !ambientOn) {
      stop();
      return;
    }

    const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 0.016;
    lastNow = now;
    elapsed += dt;

    updateAnchorForScroll();
    if (sceneVisible) {
      renderLivingPhoenix(dt, false);
      if (ambientOn) {
        updateAndDrawParticles(dt);
        lastAshesDraw = now;
      }
    } else if (ambientOn && now - lastAshesDraw >= 32) {
      // Fora do Hero, limita as cinzas atmosféricas a ~30fps para liberar GPU/compositor ao scroll
      const ashesDt = lastAshesDraw ? Math.min((now - lastAshesDraw) / 1000, 0.064) : dt;
      updateAndDrawParticles(ashesDt);
      lastAshesDraw = now;
    }

    pointer.vx *= 0.85;
    pointer.vy *= 0.85;

    rafId = requestAnimationFrame(tick);
  };

  function start() {
    if (
      disposed ||
      running ||
      userPaused ||
      document.hidden ||
      prefersReduced ||
      reducedMotionQuery.matches ||
      (!sceneVisible && !isAmbientActive())
    ) {
      return;
    }
    running = true;
    lastNow = 0;
    rafId = requestAnimationFrame(tick);
  }

  const setPaused = (paused) => {
    userPaused = Boolean(paused);
    if (userPaused) {
      stop();
    } else if (sceneVisible || isAmbientActive()) {
      start();
    }
  };

  const setAtmosphereProfile = (next = {}) => {
    if (typeof next.opacity === "number") atmosphere.opacity = Math.max(0, Math.min(1, next.opacity));
    if (typeof next.emberWeight === "number") atmosphere.emberWeight = Math.max(0, Math.min(1, next.emberWeight));
    if (typeof next.streakAllowed === "number") atmosphere.streakAllowed = Math.max(0, Math.min(1, next.streakAllowed));
    if (typeof next.windX === "number") atmosphere.windX = Math.max(-60, Math.min(60, next.windX));
    if (typeof next.marginBias === "number") atmosphere.marginBias = Math.max(0, Math.min(1, next.marginBias));
    if (typeof next.heatPulse === "number") atmosphere.heatPulse = Math.max(0, Math.min(1, next.heatPulse));

    if (!isAmbientActive() && heroAshesCtx) {
      heroAshesCtx.clearRect(0, 0, ashesSize.width, ashesSize.height);
    }
    if (sceneVisible || isAmbientActive()) start();
    else stop();
  };

  // ---------- Eventos e Interatividade ----------
  const onPointerMove = (e) => {
    if (!heroAshesCanvas || !finePointerQuery.matches) return;
    const nx = e.clientX;
    const ny = e.clientY;
    if (nx < 0 || ny < 0 || nx > ashesSize.width || ny > ashesSize.height) {
      pointer.active = false;
      return;
    }
    if (pointer.active) {
      pointer.vx = Math.max(-60, Math.min(60, nx - pointer.x));
      pointer.vy = Math.max(-60, Math.min(60, ny - pointer.y));
    }
    pointer.x = nx;
    pointer.y = ny;
    pointer.active = true;
  };

  const onPointerLeave = () => {
    pointer.active = false;
  };

  const onPhoenixInteract = () => {
    if (prefersReduced || reducedMotionQuery.matches) return;
    triggerGesture(1.15, true);
  };

  const onThemeChange = () => {
    const light = isLightTheme();
    const ashPalette = light ? ASH_COLORS_LIGHT : ASH_COLORS_DARK;
    for (let i = 0; i < particles.length; i++) {
      particles[i].ashColor = ashPalette[i % ashPalette.length];
    }
    ensureThemeImage().then(() => {
      if (disposed) return;
      uploadThemeImage();
      if (!running) renderLivingPhoenix(0, true);
    });
  };

  const onVisibilityChange = () => {
    if (document.hidden) stop();
    else start();
  };

  const onResize = () => {
    if (disposed) return;
    syncAllSizes();
    if (!running) renderLivingPhoenix(0, true);
  };

  const onReducedMotionChange = () => {
    if (reducedMotionQuery.matches) {
      stop();
      if (heroAshesCanvas && heroAshesCtx) {
        heroAshesCtx.clearRect(0, 0, ashesSize.width, ashesSize.height);
      }
      renderLivingPhoenix(0, true);
    }
  };

  const onContextLost = (e) => {
    e.preventDefault();
    webgl = null;
    fallbackCtx = canvas.getContext("2d");
    syncAllSizes();
    renderLivingPhoenix(0, true);
  };

  const setFlightState = (amount, velocity = 0) => {
    if (prefersReduced || reducedMotionQuery.matches) return;
    flightTarget = Math.max(0, Math.min(1, Number(amount) || 0));
    flightVelocity = Number(velocity) || 0;
    if (flightTarget > 0.008) start();
  };

  const playFromStart = () => {
    if (prefersReduced || reducedMotionQuery.matches) return;
    // Ao pousar da intro, dispara um leve pulso energético vivo nos circuitos
    triggerGesture(0.85, false);
    start();
  };

  const triggerBurst = (originX, originY) => {
    if (prefersReduced || reducedMotionQuery.matches || !heroAshesCanvas) return;
    syncAnchor();
    const { width, height } = ashesSize;
    if (!width || !height) return;

    const heroRect = heroAshesCanvas.getBoundingClientRect();
    const bx = typeof originX === "number" ? originX - heroRect.left : phoenixAnchor.valid ? phoenixAnchor.cx : width * 0.68;
    const by = typeof originY === "number" ? originY - heroRect.top : phoenixAnchor.valid ? phoenixAnchor.cy : height * 0.48;
    const count = IS_MOBILE_QUERY() ? 30 : 54;
    const light = isLightTheme();

    for (let i = 0; i < count; i++) {
      burstParticles.push(
        createParticle(width, height, phoenixAnchor, light, {
          burst: true,
          burstX: bx,
          burstY: by,
        })
      );
    }
  };

  const emitFlightSparks = ({ x, y, vx = 0, vy = 0, scale = 1, count = 2, downstroke = 0 } = {}) => {
    if (prefersReduced || reducedMotionQuery.matches || !heroAshesCanvas || userPaused) return;
    if (burstParticles.length >= 136) return;
    const { width, height } = ashesSize;
    if (!width || !height) return;

    const light = isLightTheme();
    const speed = Math.hypot(vx, vy) || 1;
    const backX = -vx / speed;
    const backY = -vy / speed;
    const spread = Math.max(12, 86 * scale);
    const n = Math.min(count, 136 - burstParticles.length);

    for (let i = 0; i < n; i++) {
      const p = createParticle(width, height, phoenixAnchor, light, {
        burst: true,
        burstX: x + (Math.random() - 0.5) * spread + backX * spread * 0.25,
        burstY: y + (Math.random() - 0.5) * spread * 0.65 + backY * spread * 0.25,
      });
      const wakeSpd = 38 + Math.random() * 88 + downstroke * 62;
      p.vx = backX * wakeSpd + (Math.random() - 0.5) * 42;
      p.vy = backY * wakeSpd + downstroke * 28 + (Math.random() - 0.5) * 34;
      p.maxLife = 0.55 + Math.random() * 0.65;
      p.size *= 0.68 + Math.min(0.45, scale * 0.45);
      burstParticles.push(p);
    }
    start();
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stop();
    intersectionObserver?.disconnect();
    resizeObserver?.disconnect();
    removeEventListener("resize", onResize);
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerleave", onPointerLeave);
    if (wrap) wrap.removeEventListener("pointerdown", onPhoenixInteract);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    document.removeEventListener("reborn:theme", onThemeChange);
    reducedMotionQuery.removeEventListener("change", onReducedMotionChange);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    webgl?.dispose();
    particles = [];
    burstParticles = [];
    if (heroAshesCanvas && heroAshesCtx) {
      heroAshesCtx.clearRect(0, 0, ashesSize.width, ashesSize.height);
    }
  };

  // Boot inicial
  syncAllSizes();
  canvas.addEventListener("webglcontextlost", onContextLost);
  if (wrap) wrap.addEventListener("pointerdown", onPhoenixInteract, { passive: true });
  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(canvas);
    if (heroAshesCanvas) resizeObserver.observe(heroAshesCanvas);
  } else {
    addEventListener("resize", onResize, { passive: true });
  }

  if (finePointerQuery.matches) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave, { passive: true });
  }
  document.addEventListener("visibilitychange", onVisibilityChange);
  document.addEventListener("reborn:theme", onThemeChange);
  reducedMotionQuery.addEventListener("change", onReducedMotionChange);

  renderLivingPhoenix(0, true);
  onReady?.();

  if (prefersReduced) {
    return { dispose, playFromStart, triggerBurst, triggerGesture, setAtmosphereProfile, setFlightState, emitFlightSparks, setPaused };
  }

  if ("IntersectionObserver" in window) {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        sceneVisible = entries[0]?.isIntersecting ?? true;
        if (sceneVisible || isAmbientActive()) start();
        else stop();
      },
      { rootMargin: "80px 0px", threshold: 0.02 }
    );
    intersectionObserver.observe(wrap || canvas);
  }

  start();

  return { dispose, playFromStart, triggerBurst, triggerGesture, setAtmosphereProfile, setFlightState, emitFlightSparks, setPaused };
}
