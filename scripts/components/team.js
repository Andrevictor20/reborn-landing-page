// Equipe — Spotlight Lado a Lado Desktop (Competidores + Coordenadores) + Carrossel Mobile
import { finePointerQuery, isEn, isReducedMotion } from "../core/env.js";
import { centerHorizontalItem } from "../core/dom.js";
import { SUBSYSTEM_ORDER } from "../data/team-data.js";

export function resolveSubsystemByProgress(progress, order = SUBSYSTEM_ORDER) {
  if (!order.length) return "competidores";
  const clamped = Math.min(1, Math.max(0, Number(progress) || 0));
  const idx = Math.min(order.length - 1, Math.max(0, Math.floor(clamped * order.length)));
  return order[idx];
}

export function initTeam() {
  const panels = [...document.querySelectorAll(".team-subsystem-panel[data-group]")];
  const filterBar = document.querySelector(".team-tracks-bar");
  const filterIndicator = document.getElementById("team-filter-indicator");
  const tabs = [...document.querySelectorAll(".team-sys-tab[data-sys]")];

  if (!panels.length) return;

  const lang = isEn() ? "en" : "pt";
  const isMobileCarousel = () => window.innerWidth < 768;

  const moveIndicator = (tab) => {
    if (!filterIndicator || !tab || !filterBar) return;
    filterIndicator.style.transform = `translate3d(${tab.offsetLeft}px, 0, 0)`;
    filterIndicator.style.width = `${tab.offsetWidth}px`;
    filterIndicator.style.opacity = "1";
  };

  const controllers = panels.map((panel) => {
    const ops = [...panel.querySelectorAll(".team-operator-item")];
    const operatorsList = panel.querySelector(".team-operators-list");
    const prevBtn = panel.querySelector("[data-team-prev], #team-mobile-prev");
    const nextBtn = panel.querySelector("[data-team-next], #team-mobile-next");
    const counterEl = panel.querySelector("[data-team-counter], #team-mobile-counter");
    let activeIdx = 0;

    const updatePager = (idx = activeIdx) => {
      const total = ops.length;
      if (!total) return;
      activeIdx = Math.min(total - 1, Math.max(0, idx));
      const cur = String(activeIdx + 1).padStart(2, "0");
      const tot = String(total).padStart(2, "0");
      if (counterEl) {
        if (isMobileCarousel()) {
          counterEl.textContent = lang === "en" ? `${cur} / ${tot} · Swipe` : `${cur} / ${tot} · Deslize`;
        } else {
          const name = ops[activeIdx]?.querySelector(".team-op-name")?.textContent?.trim() || "";
          counterEl.textContent = name ? `${cur} / ${tot} · ${name}` : `${cur} / ${tot}`;
        }
      }
      if (prevBtn) prevBtn.disabled = total <= 1;
      if (nextBtn) nextBtn.disabled = total <= 1;
    };

    const scrollMobileCardTo = (idx, { smooth = true } = {}) => {
      if (!isMobileCarousel() || !operatorsList || !ops.length) return;
      const clamped = Math.min(ops.length - 1, Math.max(0, idx));
      const card = ops[clamped];
      if (!card) return;
      updatePager(clamped);
      const gutter = Number.parseFloat(window.getComputedStyle(operatorsList).paddingLeft) || 16;
      operatorsList.scrollTo({
        left: Math.max(0, card.offsetLeft - gutter),
        behavior: smooth && !isReducedMotion() ? "smooth" : "auto",
      });
    };

    const selectMemberByIndex = (idx, { smooth = true } = {}) => {
      const total = ops.length;
      if (!total) return;
      const wrapped = ((idx % total) + total) % total;
      panel.dataset.memberDir = wrapped < activeIdx ? "prev" : "next";
      const prevIdx = (wrapped - 1 + total) % total;
      const nextIdx = (wrapped + 1) % total;

      ops.forEach((op, i) => {
        const open = i === wrapped;
        op.classList.toggle("is-open", open);
        if (open) op.dataset.wave = "center";
        else if (total > 1 && i === prevIdx) op.dataset.wave = "prev";
        else if (total > 2 && i === nextIdx) op.dataset.wave = "next";
        else op.dataset.wave = "hidden";
        op.querySelector(".team-operator-trigger")?.setAttribute("aria-expanded", String(open));
      });

      updatePager(wrapped);
      avatarButtons.forEach((btn, i) => {
        btn.classList.toggle("is-active", i === wrapped);
        btn.setAttribute("aria-current", i === wrapped ? "true" : "false");
      });
      if (isMobileCarousel()) {
        scrollMobileCardTo(wrapped, { smooth });
      }
    };

    // Clique direto nos cards vizinhos (prev/next) do Wave Carousel traz o integrante para o centro
    ops.forEach((op, i) => {
      op.addEventListener("click", (e) => {
        if (isMobileCarousel() || op.classList.contains("is-open")) return;
        if (op.dataset.wave === "prev" || op.dataset.wave === "next") {
          e.preventDefault();
          selectMemberByIndex(i);
        }
      });
    });

    // Barra de avatares clicáveis para navegação rápida (desktop >= 768px)
    const avatarStrip = document.createElement("div");
    avatarStrip.className = "team-wave-avatars";
    avatarStrip.setAttribute("role", "group");
    avatarStrip.setAttribute("aria-label", lang === "en" ? "Select team member" : "Selecionar integrante");
    const avatarButtons = ops.map((op, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `team-wave-avatar${i === 0 ? " is-active" : ""}`;
      const name = op.querySelector(".team-op-name")?.textContent?.trim() || `#${i + 1}`;
      btn.setAttribute("aria-label", name);
      btn.title = name;
      const srcImg = op.querySelector("img");
      const src = srcImg?.getAttribute("src") || "";
      if (src) {
        const im = document.createElement("img");
        im.src = src;
        im.alt = "";
        im.loading = "eager";
        im.decoding = "async";
        btn.appendChild(im);
      }
      btn.addEventListener("click", () => selectMemberByIndex(i));
      btn.addEventListener("pointerenter", () => {
        if (finePointerQuery.matches && activeIdx !== i) selectMemberByIndex(i);
      });
      avatarStrip.appendChild(btn);
      return btn;
    });
    if (ops.length > 1 && operatorsList) {
      operatorsList.insertAdjacentElement("afterend", avatarStrip);
    }
    selectMemberByIndex(0, { smooth: false });

    if (prevBtn) prevBtn.addEventListener("click", () => selectMemberByIndex(activeIdx - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => selectMemberByIndex(activeIdx + 1));

    panel.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        selectMemberByIndex(activeIdx + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        selectMemberByIndex(activeIdx - 1);
      }
    });

    if (operatorsList) {
      let mobileScrollRaf = 0;
      operatorsList.addEventListener(
        "scroll",
        () => {
          if (!isMobileCarousel() || !ops.length || mobileScrollRaf) return;
          mobileScrollRaf = window.requestAnimationFrame(() => {
            mobileScrollRaf = 0;
            const scrollLeft = operatorsList.scrollLeft;
            const gutter = Number.parseFloat(window.getComputedStyle(operatorsList).paddingLeft) || 16;
            let closestIdx = 0;
            let closestDist = Infinity;
            for (let i = 0; i < ops.length; i++) {
              const dist = Math.abs(ops[i].offsetLeft - gutter - scrollLeft);
              if (dist < closestDist) {
                closestDist = dist;
                closestIdx = i;
              }
            }
            if (closestIdx !== activeIdx) updatePager(closestIdx);
            if (!isReducedMotion()) {
              const viewCenter = scrollLeft + operatorsList.clientWidth * 0.5;
              for (let i = 0; i < ops.length; i++) {
                const card = ops[i];
                const center = card.offsetLeft + card.offsetWidth * 0.5;
                const d = Math.min(1, Math.abs(center - viewCenter) / Math.max(180, operatorsList.clientWidth * 0.72));
                card.style.setProperty("--swipe-t", d.toFixed(3));
              }
            }
          });
        },
        { passive: true }
      );
    }

    selectMemberByIndex(0, { smooth: false });
    return { panel, updatePager: () => updatePager(activeIdx) };
  });

  // Retrato ativo: parallax suave seguindo o ponteiro (apenas desktop com ponteiro fino)
  if (finePointerQuery.matches && !isReducedMotion()) {
    panels.forEach((panel) => {
      let rect = null;
      let moveRaf = 0;
      let lastEvent = null;
      const applyPortraitParallax = () => {
        moveRaf = 0;
        if (!rect || !lastEvent) return;
        const nx = (lastEvent.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ny = (lastEvent.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        panel.style.setProperty("--op-rx", `${(nx * -18).toFixed(1)}px`);
        panel.style.setProperty("--op-ry", `${(ny * -12).toFixed(1)}px`);
      };
      panel.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse" || isReducedMotion() || window.innerWidth < 1024) {
          rect = null;
          return;
        }
        rect = panel.getBoundingClientRect();
      });
      panel.addEventListener(
        "pointermove",
        (e) => {
          if (!rect || e.pointerType !== "mouse" || isReducedMotion() || window.innerWidth < 1024) return;
          lastEvent = e;
          if (!moveRaf) moveRaf = window.requestAnimationFrame(applyPortraitParallax);
        },
        { passive: true }
      );
      panel.addEventListener("pointerleave", () => {
        lastEvent = null;
        rect = null;
        panel.style.setProperty("--op-rx", "0px");
        panel.style.setProperty("--op-ry", "0px");
      });
    });
  }

  const selectSubsystem = (sysKey, { scrollMobileTab = false } = {}) => {
    panels.forEach((panel) => {
      panel.classList.toggle("is-active-group", panel.dataset.group === sysKey);
    });
    tabs.forEach((tab) => {
      const match = tab.dataset.sys === sysKey;
      tab.classList.toggle("is-active", match);
      tab.setAttribute("aria-selected", String(match));
      if (match) {
        moveIndicator(tab);
        if (scrollMobileTab && window.innerWidth < 1024 && tab.parentElement) {
          centerHorizontalItem(tab.parentElement, tab);
        }
      }
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => selectSubsystem(tab.dataset.sys, { scrollMobileTab: true }));
  });

  window.addEventListener("resize", () => {
    const curTab = tabs.find((t) => t.classList.contains("is-active"));
    if (curTab) moveIndicator(curTab);
    controllers.forEach((ctrl) => ctrl.updatePager());
  }, { passive: true });
  window.addEventListener("load", () => {
    const curTab = tabs.find((t) => t.classList.contains("is-active"));
    if (curTab) moveIndicator(curTab);
  }, { once: true });
  document.fonts?.ready?.then(() => {
    const curTab = tabs.find((t) => t.classList.contains("is-active"));
    if (curTab) moveIndicator(curTab);
  });

  selectSubsystem(SUBSYSTEM_ORDER[0]);
}
