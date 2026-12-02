// Contato — Formulário acessível via /api/contact (Resend) + Mapa estilizado do IEMA São Luís Centro
import { currentTheme, root } from "../core/env.js";

const IEMA_LAT = -2.531562;
const IEMA_LNG = -44.295188;
const TILE_SIZE = 256;
const MIN_ZOOM = 10;
const MAX_ZOOM = 16;
const DEFAULT_ZOOM = 14;

function latLngToWorld(lat, lng, zoom) {
  const scale = TILE_SIZE * 2 ** zoom;
  const x = ((lng + 180) / 360) * scale;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function tileUrl(x, y, z) {
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`;
}

function initStyledMap() {
  const container = document.getElementById("reborn-map");
  const tilesLayer = document.getElementById("reborn-map-tiles");
  const pinEl = document.getElementById("reborn-map-pin");
  const zoomInBtn = document.querySelector("[data-map-zoom='in']");
  const zoomOutBtn = document.querySelector("[data-map-zoom='out']");
  const recenterBtn = document.querySelector("[data-map-recenter]");

  if (!container || !tilesLayer || !pinEl) return;

  let zoom = DEFAULT_ZOOM;
  let center = latLngToWorld(IEMA_LAT, IEMA_LNG, zoom);
  let loaded = false;
  let dragging = false;
  let pointerId = null;
  let dragStart = null;
  let centerStart = null;

  const updateZoomButtons = () => {
    if (zoomInBtn) zoomInBtn.disabled = zoom >= MAX_ZOOM;
    if (zoomOutBtn) zoomOutBtn.disabled = zoom <= MIN_ZOOM;
  };

  const render = () => {
    if (!loaded) return;
    const width = container.clientWidth || 480;
    const height = container.clientHeight || 320;
    const theme = currentTheme();
    const maxTile = 2 ** zoom;

    const left = center.x - width / 2;
    const top = center.y - height / 2;

    const minTx = Math.floor(left / TILE_SIZE) - 1;
    const maxTx = Math.floor((left + width) / TILE_SIZE) + 1;
    const minTy = Math.floor(top / TILE_SIZE) - 1;
    const maxTy = Math.floor((top + height) / TILE_SIZE) + 1;

    const needed = new Set();

    for (let ty = minTy; ty <= maxTy; ty++) {
      if (ty < 0 || ty >= maxTile) continue;
      for (let tx = minTx; tx <= maxTx; tx++) {
        const wrappedX = ((tx % maxTile) + maxTile) % maxTile;
        const px = Math.round(tx * TILE_SIZE - left);
        const py = Math.round(ty * TILE_SIZE - top);
        const key = `${zoom}:${tx}:${ty}`;
        needed.add(key);

        let img = tilesLayer.querySelector(`img[data-tile="${key}"]`);
        if (!img) {
          img = document.createElement("img");
          img.dataset.tile = key;
          img.alt = "";
          img.decoding = "async";
          img.draggable = false;
          img.className = "reborn-map-tile";
          img.src = tileUrl(wrappedX, ty, zoom);
          tilesLayer.appendChild(img);
        }
        img.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      }
    }

    tilesLayer.querySelectorAll("img[data-tile]").forEach((img) => {
      if (!needed.has(img.dataset.tile)) img.remove();
    });

    const markerWorld = latLngToWorld(IEMA_LAT, IEMA_LNG, zoom);
    const pinX = Math.round(markerWorld.x - left);
    const pinY = Math.round(markerWorld.y - top);
    pinEl.style.transform = `translate3d(${pinX}px, ${pinY}px, 0)`;
    pinEl.hidden = false;
    updateZoomButtons();
  };

  const setZoom = (nextZoom) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
    if (clamped === zoom) return;
    const ratio = 2 ** (clamped - zoom);
    zoom = clamped;
    center = { x: center.x * ratio, y: center.y * ratio };
    render();
  };

  const recenter = () => {
    zoom = DEFAULT_ZOOM;
    center = latLngToWorld(IEMA_LAT, IEMA_LNG, zoom);
    render();
  };

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    pointerId = null;
    dragStart = null;
    centerStart = null;
    container.classList.remove("is-dragging");
  };

  container.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a")) return;
    dragging = true;
    pointerId = e.pointerId;
    dragStart = { x: e.clientX, y: e.clientY };
    centerStart = { ...center };
    container.classList.add("is-dragging");
    container.setPointerCapture?.(e.pointerId);
  });

  container.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pointerId || !dragStart || !centerStart) return;
    center = {
      x: centerStart.x - (e.clientX - dragStart.x),
      y: centerStart.y - (e.clientY - dragStart.y),
    };
    render();
  });

  container.addEventListener("pointerup", endDrag);
  container.addEventListener("pointercancel", endDrag);
  container.addEventListener("lostpointercapture", endDrag);
  window.addEventListener("blur", endDrag);

  zoomInBtn?.addEventListener("click", () => setZoom(zoom + 1));
  zoomOutBtn?.addEventListener("click", () => setZoom(zoom - 1));
  recenterBtn?.addEventListener("click", recenter);

  const themeObserver = new MutationObserver(() => {
    if (loaded) render();
  });
  themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  if ("ResizeObserver" in window) {
    new ResizeObserver(() => {
      if (loaded) render();
    }).observe(container);
  }

  const bootMap = () => {
    if (loaded) return;
    loaded = true;
    container.classList.add("is-ready");
    render();
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          io.disconnect();
          bootMap();
        }
      },
      { rootMargin: "260px 0px" }
    );
    io.observe(container);
  } else {
    bootMap();
  }
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const COOLDOWN_KEY = "reborn_contact_last_sent";
  const COOLDOWN_MS = 30_000;
  const formLoadedAt = Date.now();

  const topicInput = form.querySelector('input[name="topic"]');
  const topicPills = [...form.querySelectorAll("[data-contact-topic]")];
  const statusEl = document.getElementById("contact-form-status");
  const submitBtn = form.querySelector('button[type="submit"]');
  const submitLabel = submitBtn?.querySelector("span");

  const setStatus = (msg, type = "info") => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.dataset.state = type;
  };

  topicPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const value = pill.dataset.contactTopic || "patrocinio";
      if (topicInput) topicInput.value = value;
      topicPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle("is-active", active);
        p.setAttribute("aria-pressed", String(active));
      });
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    try {
      const lastSent = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
      const remaining = Math.ceil((COOLDOWN_MS - (Date.now() - lastSent)) / 1000);
      if (remaining > 0) {
        setStatus(`Aguarde ${remaining}s antes de enviar outra mensagem.`, "error");
        return;
      }
    } catch {}

    const formData = new FormData(form);
    const payload = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      topic: String(formData.get("topic") || "patrocinio").trim(),
      message: String(formData.get("message") || "").trim(),
      website: String(formData.get("website") || "").trim(),
      loadedAt: formLoadedAt,
    };

    if (payload.name.length < 2) {
      setStatus("Informe seu nome para continuarmos.", "error");
      form.querySelector('input[name="name"]')?.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) {
      setStatus("Informe um endereço de email válido.", "error");
      form.querySelector('input[name="email"]')?.focus();
      return;
    }
    if (payload.message.length < 10) {
      setStatus("Escreva uma mensagem com pelo menos 10 caracteres.", "error");
      form.querySelector('textarea[name="message"]')?.focus();
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (submitLabel) submitLabel.textContent = "Enviando...";
    setStatus("Enviando sua mensagem para a equipe...", "pending");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        try {
          localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
        } catch {}
        form.reset();
        topicPills.forEach((p, idx) => {
          const active = idx === 0;
          p.classList.toggle("is-active", active);
          p.setAttribute("aria-pressed", String(active));
        });
        if (topicInput) topicInput.value = "patrocinio";
        setStatus("Mensagem enviada com sucesso. Responderemos em breve no seu email.", "success");
      } else if (res.status === 429) {
        setStatus(data.error || "Limite de envios atingido. Aguarde alguns minutos.", "error");
      } else if (res.status === 404 || res.status === 405 || res.status === 501) {
        setStatus("O envio de email funciona no ambiente publicado na Vercel. No preview local, use o Instagram @reborn.iemaslz.", "error");
      } else {
        setStatus(data.error || "Não foi possível enviar agora. Tente novamente em instantes.", "error");
      }
    } catch {
      setStatus("Sem conexão com o servidor de email. Tente novamente ou fale pelo Instagram @reborn.iemaslz.", "error");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitLabel) submitLabel.textContent = "Enviar mensagem";
    }
  });
}

export function initContact() {
  initStyledMap();
  initContactForm();
}
