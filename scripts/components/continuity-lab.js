// Reborn — Continuity Lab: 5 componentes de fluidez e continuidade
// 1) Dock flutuante / Toolbar Morph (Rauno Craft)
// 2) Adaptive Precision Scrubber na Trajetória (Rauno Craft)
// 3) Spatial Tooltip / Preview Card (Rauno Craft)
// 4) Staggered Scrub contínuo ligado ao scroll (Lenis / Apple)
// 5) Sticky Split-Narrative no Blog (CSS em blog.css)
import { finePointerQuery, isEn, isReducedMotion } from "../core/env.js";

const CHAPTERS_PT = [
  { id: "inicio", code: "00", label: "Início" },
  { id: "projetos", code: "01", label: "Projetos" },
  { id: "equipe", code: "02", label: "Equipe" },
  { id: "trajetoria", code: "03", label: "Trajetória" },
  { id: "patrocinio", code: "04", label: "Patrocínio" },
  { id: "blog", code: "05", label: "Blog" },
  { id: "contato", code: "06", label: "Contato" },
];
const CHAPTERS_EN = [
  { id: "inicio", code: "00", label: "Home" },
  { id: "projetos", code: "01", label: "Projects" },
  { id: "equipe", code: "02", label: "Team" },
  { id: "trajetoria", code: "03", label: "Timeline" },
  { id: "patrocinio", code: "04", label: "Sponsors" },
  { id: "blog", code: "05", label: "Blog" },
  { id: "contato", code: "06", label: "Contact" },
];

export function initContinuityLab() {
  const scrollTasks = [];
  const registerScroll = (fn) => scrollTasks.push(fn);

  initHeaderShrink(registerScroll);
  initTrajectoryScrubber();
  if (finePointerQuery.matches && !isReducedMotion()) {
    initSpatialTooltip();
  }
  if (!isReducedMotion()) {
    initStaggeredScrub(registerScroll);
    initPhoenixEmbers(registerScroll);
    initPhoenixSpine(registerScroll);
    initScrollPhotoReveals(registerScroll);
    initTeamConvergence(registerScroll);
    initKineticEntrances();
  }

  let scrollRaf = 0;
  const flushScroll = () => {
    scrollRaf = 0;
    for (let i = 0; i < scrollTasks.length; i++) scrollTasks[i]();
  };
  const onScroll = () => {
    if (!scrollRaf) scrollRaf = window.requestAnimationFrame(flushScroll);
  };
  flushScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

/* ---------- 1. Header único que encolhe com fluidez real (easeOut + lerping suave) ---------- */
function initHeaderShrink(onScroll) {
  const header = document.querySelector(".site-header");
  if (!header) return;
  let raf = 0;
  let curT = 0;
  let targetT = 0;
  const step = () => {
    raf = 0;
    const sy = window.scrollY || 0;
    const raw = Math.min(1, Math.max(0, sy / 300));
    targetT = 1 - Math.pow(1 - raw, 3);
    curT += (targetT - curT) * 0.22;
    if (Math.abs(targetT - curT) < 0.002) curT = targetT;
    header.style.setProperty("--hdr-t", curT.toFixed(4));
    header.classList.toggle("is-compact", curT > 0.35);
    if (Math.abs(targetT - curT) > 0.002) {
      raf = window.requestAnimationFrame(step);
    }
  };
  onScroll(() => { if (!raf) raf = window.requestAnimationFrame(step); });
}

/* ---------- 2. Adaptive Precision Scrubber na Trajetória ---------- */
function initTrajectoryScrubber() {
  const foot = document.querySelector(".traj-stage-foot");
  const dotsWrap = document.getElementById("traj-dots");
  const dots = [...document.querySelectorAll(".traj-dot[data-slide-target]")];
  if (!foot || dots.length < 2 || foot.querySelector(".traj-scrubber")) return;
  if (dotsWrap) dotsWrap.classList.add("is-scrubber-replaced");

  const en = isEn();
  const total = dots.length;
  const scrub = document.createElement("div");
  scrub.className = "traj-scrubber";
  scrub.setAttribute("role", "slider");
  scrub.setAttribute("tabindex", "0");
  scrub.setAttribute("aria-label", en ? "Timeline precision scrubber" : "Controle deslizante da trajetória");
  scrub.setAttribute("aria-valuemin", "1");
  scrub.setAttribute("aria-valuemax", String(total));
  scrub.setAttribute("aria-valuenow", "1");
  scrub.innerHTML = `
    <div class="traj-scrubber-labels" aria-hidden="true">
      <span>2019</span><span>2022</span><span>2024</span><span>2026</span><span>2027</span>
    </div>
    <div class="traj-scrubber-track">
      <div class="traj-scrubber-fill" id="traj-scrubber-fill"></div>
      <span class="traj-scrubber-thumb" id="traj-scrubber-thumb"></span>
    </div>
  `;
  foot.appendChild(scrub);

  const track = scrub.querySelector(".traj-scrubber-track");
  const fill = scrub.querySelector("#traj-scrubber-fill");
  const thumb = scrub.querySelector("#traj-scrubber-thumb");

  const setRatio = (r) => {
    const clamped = Math.min(1, Math.max(0, r));
    fill.style.transform = `scaleX(${clamped.toFixed(4)})`;
    thumb.style.left = `${(clamped * 100).toFixed(2)}%`;
    const idx = Math.min(total - 1, Math.round(clamped * (total - 1)));
    scrub.setAttribute("aria-valuenow", String(idx + 1));
    return idx;
  };

  let lastIdx = -1;
  let dragging = false;
  const applyClientX = (clientX) => {
    const rect = track.getBoundingClientRect();
    const r = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
    const idx = setRatio(r);
    if (idx !== lastIdx) {
      lastIdx = idx;
      dots[idx]?.click();
    }
  };

  scrub.addEventListener("pointerdown", (e) => {
    dragging = true;
    scrub.classList.add("is-dragging");
    scrub.setPointerCapture?.(e.pointerId);
    applyClientX(e.clientX);
  });
  scrub.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    applyClientX(e.clientX);
  });
  const endDrag = () => {
    dragging = false;
    scrub.classList.remove("is-dragging");
  };
  scrub.addEventListener("pointerup", endDrag);
  scrub.addEventListener("pointercancel", endDrag);
  scrub.addEventListener("keydown", (e) => {
    const cur = Math.max(0, dots.findIndex((d) => d.classList.contains("is-active")));
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.min(total - 1, cur + 1);
      setRatio(next / (total - 1));
      dots[next]?.click();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      const prev = Math.max(0, cur - 1);
      setRatio(prev / (total - 1));
      dots[prev]?.click();
    }
  });

  // Mantém scrubber sincronizado quando o usuário rola a página
  const dotObs = new MutationObserver(() => {
    if (dragging) return;
    const active = dots.findIndex((d) => d.classList.contains("is-active"));
    if (active >= 0) {
      lastIdx = active;
      setRatio(active / (total - 1));
    }
  });
  dots.forEach((d) => dotObs.observe(d, { attributes: true, attributeFilter: ["class"] }));
  setRatio(0);
}

/* ---------- 3. Spatial Tooltip / Preview Card (Rauno Craft) ---------- */
function initSpatialTooltip() {
  if (document.getElementById("spatial-tooltip")) return;
  const tip = document.createElement("aside");
  tip.id = "spatial-tooltip";
  tip.className = "spatial-tooltip";
  tip.setAttribute("aria-hidden", "true");
  tip.innerHTML = `<img alt="" hidden /><div class="spatial-tooltip-copy"><strong id="st-title"></strong><span id="st-sub"></span></div>`;
  document.body.appendChild(tip);

  const imgEl = tip.querySelector("img");
  const titleEl = tip.querySelector("#st-title");
  const subEl = tip.querySelector("#st-sub");

  const targets = document.querySelectorAll(".stat-cell, .blog-index-item");
  let active = false;
  let tx = 0;
  let ty = 0;
  let cx = 0;
  let cy = 0;
  let raf = 0;

  const tick = () => {
    raf = 0;
    cx += (tx - cx) * 0.22;
    cy += (ty - cy) * 0.22;
    tip.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    if (active && (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4)) {
      raf = window.requestAnimationFrame(tick);
    }
  };

  const show = (el, e) => {
    const title = el.querySelector(".stat-label, .team-op-name, h3, h4")?.textContent?.trim() || "";
    const sub = el.querySelector(".stat-sub, .team-op-role, p")?.textContent?.trim() || "";
    if (!title) return;
    titleEl.textContent = title;
    subEl.textContent = sub.length > 96 ? `${sub.slice(0, 93)}…` : sub;
    const srcImg = el.querySelector("img");
    const src = srcImg?.currentSrc || srcImg?.getAttribute("src") || "";
    if (src) {
      imgEl.src = src;
      imgEl.hidden = false;
    } else {
      imgEl.hidden = true;
    }
    tx = Math.min(window.innerWidth - 290, e.clientX + 18);
    ty = Math.max(16, Math.min(window.innerHeight - 110, e.clientY - 22));
    if (!active) {
      cx = tx;
      cy = ty;
    }
    active = true;
    tip.classList.add("is-visible");
    if (!raf) raf = window.requestAnimationFrame(tick);
  };

  const hide = () => {
    active = false;
    tip.classList.remove("is-visible");
  };

  targets.forEach((el) => {
    el.addEventListener("pointerenter", (e) => show(el, e));
    el.addEventListener("pointermove", (e) => {
      if (!active) return;
      tx = Math.min(window.innerWidth - 290, e.clientX + 18);
      ty = Math.max(16, Math.min(window.innerHeight - 110, e.clientY - 22));
      if (!raf) raf = window.requestAnimationFrame(tick);
    });
    el.addEventListener("pointerleave", hide);
  });
}

/* ---------- 4. Staggered Scrub contínuo ligado ao scroll ---------- */
function initStaggeredScrub(onScroll) {
  const els = [...document.querySelectorAll(".support-col, .stat-cell")];
  if (!els.length) return;
  els.forEach((el) => el.classList.add("is-scrub-ready"));

  let metrics = [];
  const measure = () => {
    const sy = window.scrollY || 0;
    metrics = els.map((el) => ({
      el,
      top: el.getBoundingClientRect().top + sy,
      last: "",
    }));
  };

  const paint = () => {
    const sy = window.scrollY || 0;
    const vh = window.innerHeight || 800;
    for (let i = 0; i < metrics.length; i++) {
      const m = metrics[i];
      const offset = (i % 4) * 34;
      const p = Math.min(1, Math.max(0, (sy + vh * 0.96 - m.top - offset) / (vh * 0.32)));
      const pStr = p.toFixed(3);
      if (m.last !== pStr) {
        m.last = pStr;
        m.el.style.setProperty("--scrub-p", pStr);
      }
    }
  };
  measure();
  onScroll(paint);
  window.addEventListener("resize", () => { measure(); paint(); }, { passive: true });
  document.fonts?.ready?.then(() => { measure(); paint(); });
}

/* ---------- 5. Fio de Fênix: brasas e cinzas contínuas por toda a página ---------- */
function initPhoenixEmbers(onScroll) {
  if (document.getElementById("phoenix-embers")) return;
  const canvas = document.createElement("canvas");
  canvas.id = "phoenix-embers";
  canvas.className = "phoenix-embers";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isMobile = (window.innerWidth || 0) < 768;
  const count = isMobile ? 16 : 30;
  let w = 1;
  let h = 1;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth || 1280;
    h = window.innerHeight || 800;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize, { passive: true });

  const makeParticle = (randomY = true) => {
    const isEmber = Math.random() < 0.58;
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : h + 10 + Math.random() * 40,
      r: isEmber ? 1.1 + Math.random() * 1.9 : 0.9 + Math.random() * 1.4,
      vy: 0.22 + Math.random() * 0.55,
      drift: (Math.random() - 0.5) * 0.35,
      phase: Math.random() * Math.PI * 2,
      alpha: isEmber ? 0.28 + Math.random() * 0.42 : 0.14 + Math.random() * 0.22,
      isEmber,
    };
  };

  const particles = Array.from({ length: count }, () => makeParticle(true));
  let lastY = window.scrollY || 0;
  let scrollBoost = 0;

  onScroll(() => {
    const sy = window.scrollY || 0;
    scrollBoost = Math.min(4.5, scrollBoost + Math.abs(sy - lastY) * 0.035);
    lastY = sy;
  });

  const frame = (t) => {
    if (!document.documentElement.classList.contains("ambient-paused") && !document.hidden) {
      ctx.clearRect(0, 0, w, h);
      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      scrollBoost *= 0.92;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y -= p.vy + scrollBoost * (0.45 + p.r * 0.2);
        p.x += Math.sin(t * 0.0008 + p.phase) * 0.28 + p.drift;
        if (p.y < -16 || p.x < -20 || p.x > w + 20) {
          particles[i] = makeParticle(false);
          continue;
        }
        const twinkle = 0.72 + Math.sin(t * 0.0024 + p.phase) * 0.28;
        if (p.isEmber) {
          const boost = scrollBoost > 0.2 ? Math.min(0.28, scrollBoost * 0.08) : 0;
          const a = Math.min(0.95, (p.alpha * twinkle + boost) * (isLight ? 0.78 : 1));
          if (!isLight) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 118, 40, ${(a * 0.24).toFixed(3)})`;
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(210, 86, 26, ${a.toFixed(3)})`
            : `rgba(255, 168, 86, ${a.toFixed(3)})`;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(60, 52, 44, ${(p.alpha * twinkle * 0.5).toFixed(3)})`
            : `rgba(220, 210, 198, ${(p.alpha * twinkle).toFixed(3)})`;
          ctx.fill();
        }
      }
    }
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);
}

/* ---------- 6. Trilha ampla de fundo (estilo Mindmark — voo da Fênix por trás do conteúdo) ---------- */
function initPhoenixSpine(onScroll) {
  if (document.getElementById("phoenix-spine") || (window.innerWidth || 0) < 1024) return;
  const wrap = document.createElement("div");
  wrap.id = "phoenix-spine";
  wrap.className = "phoenix-spine";
  wrap.setAttribute("aria-hidden", "true");
  const d = "M 180 0 C 180 180, 1260 220, 1180 430 C 1100 640, 220 560, 260 820 C 300 1000, 1140 940, 960 1120";
  wrap.innerHTML = `
    <svg viewBox="0 0 1440 1120" fill="none" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="phoenix-comet-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="rgba(229, 114, 43, 0.05)" />
          <stop offset="48%" stop-color="rgba(242, 169, 59, 0.34)" />
          <stop offset="86%" stop-color="rgba(255, 122, 60, 0.68)" />
          <stop offset="100%" stop-color="#fff4e2" />
        </linearGradient>
      </defs>
      <path class="spine-bg" d="${d}" />
      <path class="spine-live" id="spine-live" d="${d}" />
      <circle class="spine-ember" id="spine-ember" cx="180" cy="0" r="5" />
    </svg>
  `;
  document.body.appendChild(wrap);

  const path = wrap.querySelector("#spine-live");
  const ember = wrap.querySelector("#spine-ember");
  if (!path || !ember || typeof path.getTotalLength !== "function") return;
  const totalLen = path.getTotalLength();
  path.style.strokeDasharray = String(totalLen);
  path.style.strokeDashoffset = String(totalLen);

  const draw = () => {
    const sy = window.scrollY || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - (window.innerHeight || 800));
    const p = Math.min(1, Math.max(0, sy / maxScroll));
    const len = totalLen * p;
    path.style.strokeDashoffset = (totalLen - len).toFixed(1);
    const pt = path.getPointAtLength(len);
    ember.setAttribute("cx", pt.x.toFixed(1));
    ember.setAttribute("cy", pt.y.toFixed(1));
  };
  onScroll(draw);
  window.addEventListener("resize", draw, { passive: true });
}

/* ---------- 8. Convergência cinética de Equipe ligada ao scroll (esq + dir + onda de avatares) ---------- */
function initTeamConvergence(onScroll) {
  const section = document.getElementById("equipe");
  const layout = document.querySelector("#equipe .team-blueprint-layout");
  const panels = [...document.querySelectorAll("#equipe .team-subsystem-panel")];
  if (!section || !layout || panels.length < 2) return;
  section.classList.add("has-team-converge");

  let top = 0;
  const measure = () => {
    top = layout.getBoundingClientRect().top + (window.scrollY || 0);
  };
  let last = "";
  const update = () => {
    const sy = window.scrollY || 0;
    const vh = window.innerHeight || 800;
    const raw = (sy + vh * 0.92 - top) / (vh * 0.62);
    const clamped = Math.min(1, Math.max(0, raw));
    const eased = clamped * (2 - clamped);
    const pStr = eased.toFixed(3);
    if (pStr !== last) {
      last = pStr;
      section.style.setProperty("--eq-p", pStr);
      section.classList.toggle("is-eq-settled", eased >= 0.88);
    }
  };
  measure();
  onScroll(update);
  window.addEventListener("resize", () => { measure(); update(); }, { passive: true });
  document.fonts?.ready?.then(() => { measure(); update(); });
}

/* ---------- 9. Surgimento cinético de textos e fotos ao entrar no viewport ---------- */
function initKineticEntrances() {
  const els = [...document.querySelectorAll(".timeline-item, .blog-lead-story, .blog-index-item")];
  if (!els.length || !("IntersectionObserver" in window)) return;
  els.forEach((el, i) => {
    el.classList.add("kinetic-enter");
    el.style.setProperty("--ke-delay", `${(i % 4) * 55}ms`);
  });
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("is-entered");
        else if (entry.boundingClientRect.top > 0) entry.target.classList.remove("is-entered");
      });
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
  );
  els.forEach((el) => obs.observe(el));
}

/* ---------- 7. Reveal contínuo real (clip-path shutter + counter-scale) em fotos ---------- */
function initScrollPhotoReveals(onScroll) {
  const frames = [...document.querySelectorAll(".team-op-portrait, .traj-photo-canvas, .blog-frame")];
  if (!frames.length) return;
  frames.forEach((f) => f.classList.add("is-photo-scrub"));

  let metrics = [];
  const measure = () => {
    const sy = window.scrollY || 0;
    metrics = frames.map((el) => ({
      el,
      img: el.querySelector("img"),
      top: el.getBoundingClientRect().top + sy,
      height: Math.max(120, el.getBoundingClientRect().height),
      last: "",
    }));
  };

  const update = () => {
    const sy = window.scrollY || 0;
    const vh = window.innerHeight || 800;
    for (let i = 0; i < metrics.length; i++) {
      const m = metrics[i];
      const enter = sy + vh * 0.98;
      const done = vh * 0.48;
      const p = Math.min(1, Math.max(0, (enter - m.top) / done));
      const pStr = p.toFixed(3);
      if (m.last !== pStr) {
        m.last = pStr;
        const inset = ((1 - p) * 14).toFixed(2);
        const side = ((1 - p) * 6).toFixed(2);
        m.el.style.clipPath = `inset(${inset}% ${side}% ${inset}% ${side}% round 10px)`;
        if (m.img && !m.img.classList.contains("is-contain")) {
          const sc = (1.14 - p * 0.14).toFixed(3);
          m.img.style.setProperty("--photo-scrub-scale", sc);
        }
      }
    }
  };
  measure();
  onScroll(update);
  window.addEventListener("resize", () => { measure(); update(); }, { passive: true });
  document.fonts?.ready?.then(() => { measure(); update(); });
}
