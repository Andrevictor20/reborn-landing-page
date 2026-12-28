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
  initHeaderShrink();
  initTrajectoryScrubber();
  if (finePointerQuery.matches && !isReducedMotion()) {
    initSpatialTooltip();
  }
  if (!isReducedMotion()) {
    initStaggeredScrub();
    initPhoenixEmbers();
    initPhoenixSpine();
    initScrollPhotoReveals();
    initKineticEntrances();
  }
}

/* ---------- 1. Header único que anima suavemente ficando ultra-compacto (38px) ---------- */
function initHeaderShrink() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  let raf = 0;
  let last = "";
  const sync = () => {
    raf = 0;
    const sy = window.scrollY || 0;
    const t = Math.min(1, Math.max(0, sy / 220));
    const tStr = t.toFixed(3);
    if (tStr !== last) {
      last = tStr;
      header.style.setProperty("--hdr-t", tStr);
    }
    header.classList.toggle("is-compact", sy > 60);
  };
  const req = () => { if (!raf) raf = window.requestAnimationFrame(sync); };
  sync();
  window.addEventListener("scroll", req, { passive: true });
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
function initStaggeredScrub() {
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

  let raf = 0;
  const paint = () => {
    raf = 0;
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
  const req = () => { if (!raf) raf = window.requestAnimationFrame(paint); };
  measure();
  paint();
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", () => { measure(); req(); }, { passive: true });
  document.fonts?.ready?.then(() => { measure(); req(); });
}

/* ---------- 5. Fio de Fênix: brasas e cinzas contínuas por toda a página ---------- */
function initPhoenixEmbers() {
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

  window.addEventListener("scroll", () => {
    const sy = window.scrollY || 0;
    scrollBoost = Math.min(4.5, scrollBoost + Math.abs(sy - lastY) * 0.035);
    lastY = sy;
  }, { passive: true });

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
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        if (p.isEmber) {
          const boost = scrollBoost > 0.2 ? Math.min(0.28, scrollBoost * 0.08) : 0;
          const a = Math.min(0.95, (p.alpha * twinkle + boost) * (isLight ? 0.78 : 1));
          ctx.fillStyle = isLight
            ? `rgba(210, 86, 26, ${a.toFixed(3)})`
            : `rgba(255, 148, 62, ${a.toFixed(3)})`;
          ctx.shadowBlur = isLight ? 0 : Math.round(8 + boost * 28);
          ctx.shadowColor = "rgba(255, 110, 40, 0.8)";
        } else {
          ctx.fillStyle = isLight
            ? `rgba(60, 52, 44, ${(p.alpha * twinkle * 0.5).toFixed(3)})`
            : `rgba(220, 210, 198, ${(p.alpha * twinkle).toFixed(3)})`;
          ctx.shadowBlur = 0;
        }
        ctx.fill();
      }
    }
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);
}

/* ---------- 6. Fio Condutor SVG da Fênix (linha viva que se desenha com o scroll) ---------- */
function initPhoenixSpine() {
  if (document.getElementById("phoenix-spine") || (window.innerWidth || 0) < 1024) return;
  const wrap = document.createElement("div");
  wrap.id = "phoenix-spine";
  wrap.className = "phoenix-spine";
  wrap.setAttribute("aria-hidden", "true");
  wrap.innerHTML = `
    <svg viewBox="0 0 36 800" fill="none" preserveAspectRatio="none">
      <defs>
        <linearGradient id="phoenix-comet-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(229, 114, 43, 0.06)" />
          <stop offset="52%" stop-color="rgba(242, 169, 59, 0.62)" />
          <stop offset="88%" stop-color="rgba(255, 122, 60, 0.96)" />
          <stop offset="100%" stop-color="#fff4e2" />
        </linearGradient>
      </defs>
      <path class="spine-bg" d="M18 0 C18 90, 6 140, 18 220 C30 300, 8 360, 18 440 C28 520, 6 600, 18 680 C26 735, 18 770, 18 800" />
      <path class="spine-live" id="spine-live" d="M18 0 C18 90, 6 140, 18 220 C30 300, 8 360, 18 440 C28 520, 6 600, 18 680 C26 735, 18 770, 18 800" />
      <circle class="spine-ember" id="spine-ember" cx="18" cy="0" r="4.5" />
    </svg>
  `;
  document.body.appendChild(wrap);

  const path = wrap.querySelector("#spine-live");
  const ember = wrap.querySelector("#spine-ember");
  if (!path || !ember || typeof path.getTotalLength !== "function") return;
  const totalLen = path.getTotalLength();
  path.style.strokeDasharray = String(totalLen);
  path.style.strokeDashoffset = String(totalLen);

  let raf = 0;
  const draw = () => {
    raf = 0;
    const sy = window.scrollY || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - (window.innerHeight || 800));
    const p = Math.min(1, Math.max(0, sy / maxScroll));
    const len = totalLen * p;
    path.style.strokeDashoffset = (totalLen - len).toFixed(1);
    const pt = path.getPointAtLength(len);
    ember.setAttribute("cx", pt.x.toFixed(1));
    ember.setAttribute("cy", pt.y.toFixed(1));
  };
  const req = () => { if (!raf) raf = window.requestAnimationFrame(draw); };
  draw();
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", req, { passive: true });
}

/* ---------- 7. Surgimento cinético real de textos e fotos ao entrar no viewport ---------- */
function initKineticEntrances() {
  const els = [...document.querySelectorAll(".team-sub-head, .team-operators-list, .timeline-item, .blog-lead-story, .blog-index-item")];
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
    { rootMargin: "0px 0px 18% 0px", threshold: 0.01 }
  );
  els.forEach((el) => obs.observe(el));
}

/* ---------- 7. Reveal contínuo real (clip-path shutter + counter-scale) em fotos ---------- */
function initScrollPhotoReveals() {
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

  let raf = 0;
  const update = () => {
    raf = 0;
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
  const req = () => { if (!raf) raf = window.requestAnimationFrame(update); };
  measure();
  update();
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", () => { measure(); req(); }, { passive: true });
  document.fonts?.ready?.then(() => { measure(); req(); });
}
