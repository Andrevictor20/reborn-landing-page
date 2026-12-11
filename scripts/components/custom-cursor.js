// Cursor customizado (exclusivo pointer: fine e prefers-reduced-motion: no-preference)
import { finePointerQuery, isEn, isReducedMotion } from "../core/env.js";

export function initCustomCursor() {
  if (!finePointerQuery.matches || isReducedMotion()) return;
  if (document.querySelector(".custom-cursor")) return;

  const en = isEn();
  const root = document.createElement("div");
  root.className = "custom-cursor";
  root.setAttribute("aria-hidden", "true");

  const ring = document.createElement("div");
  ring.className = "custom-cursor-ring";
  const labelEl = document.createElement("span");
  labelEl.className = "custom-cursor-label";
  ring.appendChild(labelEl);

  const dot = document.createElement("div");
  dot.className = "custom-cursor-dot";

  root.append(ring, dot);
  document.body.appendChild(root);

  let cx = -100;
  let cy = -100;
  let rx = -100;
  let ry = -100;
  let rafId = 0;
  let visible = false;

  const resolveContext = (target) => {
    if (!(target instanceof Element)) return { hover: false, label: "", hide: false };
    if (target.closest("input, textarea, select, [contenteditable]")) {
      return { hover: false, label: "", hide: true };
    }
    const videoCard = target.closest(".project-inline-stage, .telemetry-console, .blog-lead-link, .blog-spotlight-link, .blog-grid-entry-link");
    if (videoCard) return { hover: true, label: en ? "View" : "Ver", hide: false };

    const cadSpot = target.closest(".bp-hotspot, .bp-zone");
    if (cadSpot) return { hover: true, label: "CAD", hide: false };

    const interactive = target.closest("a, button, [role='button']");
    if (interactive) return { hover: true, label: "", hide: false };

    return { hover: false, label: "", hide: false };
  };

  const render = () => {
    rafId = 0;
    rx += (cx - rx) * 0.22;
    ry += (cy - ry) * 0.22;
    root.style.setProperty("--cx", `${cx.toFixed(1)}px`);
    root.style.setProperty("--cy", `${cy.toFixed(1)}px`);
    root.style.setProperty("--rx", `${rx.toFixed(1)}px`);
    root.style.setProperty("--ry", `${ry.toFixed(1)}px`);

    if (visible && (Math.abs(cx - rx) > 0.25 || Math.abs(cy - ry) > 0.25)) {
      rafId = window.requestAnimationFrame(render);
    }
  };

  const requestTick = () => {
    if (!rafId && !document.hidden) {
      rafId = window.requestAnimationFrame(render);
    }
  };

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      cx = e.clientX;
      cy = e.clientY;
      const ctx = resolveContext(e.target);
      visible = !ctx.hide;
      root.classList.toggle("is-visible", visible);
      root.classList.toggle("is-hover", ctx.hover);
      root.classList.toggle("has-label", Boolean(ctx.label));
      if (labelEl.textContent !== ctx.label) labelEl.textContent = ctx.label;
      requestTick();
    },
    { passive: true }
  );

  document.addEventListener("pointerleave", () => {
    visible = false;
    root.classList.remove("is-visible", "is-hover", "has-label");
  });

  window.addEventListener("pointerdown", () => root.classList.add("is-pressed"), { passive: true });
  window.addEventListener("pointerup", () => root.classList.remove("is-pressed"), { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  });
}
