const DEFAULT_RADIUS = 1.35;
const SAO_LUIS = { lat: -2.53, lon: -44.31, label: "São Luís, MA" };
const CONDE = { lat: -7.26, lon: -34.91, label: "Conde, PB" };

function latLonToVec3(THREE, lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function createGradientTubeGeometry(THREE, curve, segments, radius, radialSegments, colorStart, colorEnd) {
  const geometry = new THREE.TubeGeometry(curve, segments, radius, radialSegments, false);
  const pos = geometry.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cA = new THREE.Color(colorStart);
  const cB = new THREE.Color(colorEnd);
  const tmp = new THREE.Color();
  const ringVerts = radialSegments + 1;

  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.floor(i / ringVerts) / segments);
    tmp.copy(cA).lerp(cB, t);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function isReducedMotion(reducedMotion) {
  if (typeof reducedMotion === "boolean") return reducedMotion;
  if (reducedMotion && typeof reducedMotion.matches === "boolean") return reducedMotion.matches;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function checkWebGL() {
  try {
    const probe = document.createElement("canvas");
    const ctx = probe.getContext("webgl2") || probe.getContext("webgl");
    const supported = Boolean(ctx);
    ctx?.getExtension("WEBGL_lose_context")?.loseContext();
    return supported;
  } catch {
    return false;
  }
}

export async function initGlobe(canvas, options = {}) {
  const { reducedMotion, onFallback } = options;
  const noopHandle = { dispose() {} };

  if (!canvas || isReducedMotion(reducedMotion) || !checkWebGL()) {
    onFallback?.();
    return noopHandle;
  }

  let THREE;
  let renderer;
  let scene;
  let camera;
  let globeGroup;
  let intersectionObserver;
  let resizeObserver;
  let frameId = 0;
  let visible = true;
  let running = false;
  let disposed = false;

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let userOffsetY = 0;
  let userOffsetX = 0;
  let velY = 0;
  let velX = 0;
  let clock = 0;

  const stop = () => {
    running = false;
    cancelAnimationFrame(frameId);
  };

  const cleanupResources = () => {
    if (!scene) return;
    scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stop();
    intersectionObserver?.disconnect();
    resizeObserver?.disconnect();
    removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    if (reducedMotion && typeof reducedMotion.removeEventListener === "function") {
      reducedMotion.removeEventListener("change", onReducedChange);
    }
    cleanupResources();
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss();
      renderer = null;
    }
  };

  const onReducedChange = () => {
    if (isReducedMotion(reducedMotion)) {
      dispose();
      onFallback?.();
    }
  };

  const onVisibility = () => {
    if (document.hidden) stop();
    else start();
  };

  const onPointerDown = event => {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    velX = 0;
    velY = 0;
    canvas.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = event => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    velY = dx * 0.0065;
    velX = dy * 0.0045;
    userOffsetY += velY;
    userOffsetX = Math.max(-0.55, Math.min(0.55, userOffsetX + velX));
  };

  const onPointerUp = () => {
    dragging = false;
  };

  function resize() {
    if (!renderer || !camera || disposed) return;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || canvas.clientWidth || 320;
    const height = rect.height || canvas.clientHeight || 320;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = width < 420 ? 4.1 : 3.65;
    camera.updateProjectionMatrix();
    if (!running) renderer.render(scene, camera);
  }

  let baseRotY = 0;
  let baseRotX = 0;
  let routeCurve;
  let pulseMesh;
  let pulseGlow;
  let ringA;
  let ringB;

  const render = () => {
    if (!running || disposed || document.hidden) return;
    clock += 0.016;

    if (!dragging) {
      userOffsetY += velY;
      userOffsetX = Math.max(-0.55, Math.min(0.55, userOffsetX + velX));
      velY *= 0.92;
      velX *= 0.92;
    }

    const swayY = Math.sin(clock * 0.42) * 0.14;
    const swayX = Math.sin(clock * 0.31) * 0.035;
    globeGroup.rotation.y = baseRotY + swayY + userOffsetY;
    globeGroup.rotation.x = baseRotX + swayX + userOffsetX;

    // Pulso luminoso percorrendo a rota São Luís -> Conde
    const progress = (clock * 0.32) % 1;
    const pt = routeCurve.getPoint(progress);
    pulseMesh.position.copy(pt);
    pulseGlow.position.copy(pt);
    const pulseScale = 0.85 + Math.sin(clock * 5.2) * 0.2;
    pulseGlow.scale.setScalar(pulseScale);

    // Anéis pulsantes nos marcadores
    const waveA = 1 + ((clock * 0.7) % 1) * 0.9;
    ringA.scale.setScalar(waveA);
    ringA.material.opacity = 0.85 * (1 - ((clock * 0.7) % 1));

    const waveB = 1 + ((clock * 0.7 + 0.5) % 1) * 0.9;
    ringB.scale.setScalar(waveB);
    ringB.material.opacity = 0.85 * (1 - ((clock * 0.7 + 0.5) % 1));

    renderer.render(scene, camera);
    frameId = requestAnimationFrame(render);
  };

  function start() {
    if (!renderer || disposed || running || !visible || document.hidden || isReducedMotion(reducedMotion)) return;
    running = true;
    frameId = requestAnimationFrame(render);
  }

  try {
    THREE = await import("./vendor/three.module.js");
    if (disposed || isReducedMotion(reducedMotion)) {
      onFallback?.();
      return noopHandle;
    }

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    camera.position.set(0, 0, 3.65);

    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Esfera principal dark/obsidiana
    const sphereGeo = new THREE.SphereGeometry(DEFAULT_RADIUS, 48, 48);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0x0a0c10,
      metalness: 0.45,
      roughness: 0.72
    });
    globeGroup.add(new THREE.Mesh(sphereGeo, sphereMat));

    // Grade sutil em wireframe
    const wireGeo = new THREE.SphereGeometry(DEFAULT_RADIUS * 1.003, 24, 16);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x2a3140,
      wireframe: true,
      transparent: true,
      opacity: 0.22
    });
    globeGroup.add(new THREE.Mesh(wireGeo, wireMat));

    // Nuvem de pontos Fibonacci em âmbar/slate com destaque no Nordeste/América do Sul
    const dotCount = 900;
    const dotPos = new Float32Array(dotCount * 3);
    const dotColors = new Float32Array(dotCount * 3);
    const slateCol = new THREE.Color(0x4a5568);
    const amberCol = new THREE.Color(0xedaa3c);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const midTarget = latLonToVec3(THREE, -5.0, -40.0, 1).normalize();
    const tmpVec = new THREE.Vector3();
    const tmpCol = new THREE.Color();

    for (let i = 0; i < dotCount; i++) {
      const y = 1 - (i / (dotCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      tmpVec.set(x, y, z);
      dotPos[i * 3] = x * DEFAULT_RADIUS * 1.007;
      dotPos[i * 3 + 1] = y * DEFAULT_RADIUS * 1.007;
      dotPos[i * 3 + 2] = z * DEFAULT_RADIUS * 1.007;

      const focus = Math.max(0, tmpVec.dot(midTarget));
      const highlight = Math.pow(focus, 5);
      tmpCol.copy(slateCol).lerp(amberCol, highlight * 0.85);
      dotColors[i * 3] = tmpCol.r;
      dotColors[i * 3 + 1] = tmpCol.g;
      dotColors[i * 3 + 2] = tmpCol.b;
    }

    const dotsGeo = new THREE.BufferGeometry();
    dotsGeo.setAttribute("position", new THREE.BufferAttribute(dotPos, 3));
    dotsGeo.setAttribute("color", new THREE.BufferAttribute(dotColors, 3));
    const dotsMat = new THREE.PointsMaterial({
      size: 0.018,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    globeGroup.add(new THREE.Points(dotsGeo, dotsMat));

    // Coordenadas de São Luís (MA) e Conde (PB)
    const ptSlz = latLonToVec3(THREE, SAO_LUIS.lat, SAO_LUIS.lon, DEFAULT_RADIUS * 1.012);
    const ptConde = latLonToVec3(THREE, CONDE.lat, CONDE.lon, DEFAULT_RADIUS * 1.012);

    // Orientar globo para focar na rota Nordeste (MA -> PB)
    const midRoute = ptSlz.clone().add(ptConde).multiplyScalar(0.5).normalize();
    baseRotY = -Math.atan2(midRoute.x, midRoute.z);
    baseRotX = Math.asin(midRoute.y) + 0.06;
    globeGroup.rotation.set(baseRotX, baseRotY, 0);

    // Marcadores luminosos e anéis tangentes
    const addMarker = (pos, coreColor, ringColor) => {
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 14, 14),
        new THREE.MeshBasicMaterial({ color: coreColor })
      );
      marker.position.copy(pos);
      globeGroup.add(marker);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.036, 0.052, 24),
        new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
      );
      ring.position.copy(pos.clone().multiplyScalar(1.004));
      ring.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(ring);
      return ring;
    };

    ringA = addMarker(ptSlz, 0xff4d2e, 0xff4d2e);
    ringB = addMarker(ptConde, 0xf5b041, 0xf5b041);

    // Arco 3D em gradiente #ff4d2e -> #f5b041
    const arcMid = ptSlz.clone().add(ptConde).multiplyScalar(0.5).normalize().multiplyScalar(DEFAULT_RADIUS * 1.24);
    routeCurve = new THREE.QuadraticBezierCurve3(ptSlz, arcMid, ptConde);
    const tubeGeo = createGradientTubeGeometry(THREE, routeCurve, 44, 0.011, 8, 0xff4d2e, 0xf5b041);
    const tubeMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92 });
    globeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

    // Pulso luminoso animado percorrendo a rota
    pulseMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff0c2 })
    );
    globeGroup.add(pulseMesh);

    pulseGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xf5b041, transparent: true, opacity: 0.42 })
    );
    globeGroup.add(pulseGlow);

    // Iluminação sutil
    scene.add(new THREE.AmbientLight(0x9fb0c8, 0.9));
    const keyLight = new THREE.DirectionalLight(0xf5b041, 1.35);
    keyLight.position.set(2.5, 2.2, 3.2);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0xff4d2e, 4.5, 8);
    rimLight.position.set(-2.2, -1.4, 2.2);
    scene.add(rimLight);

    // Eventos de interação e observadores
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });

    const observeTarget = canvas.closest("#trajetoria") || canvas;
    if ("IntersectionObserver" in window) {
      intersectionObserver = new IntersectionObserver(entries => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) start();
        else stop();
      }, { threshold: 0.05 });
      intersectionObserver.observe(observeTarget);
    }

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
    }
    addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      dispose();
      onFallback?.();
    }, { once: true });

    if (reducedMotion && typeof reducedMotion.addEventListener === "function") {
      reducedMotion.addEventListener("change", onReducedChange);
    }

    resize();
    start();
    return { dispose };
  } catch {
    dispose();
    onFallback?.();
    return noopHandle;
  }
}
