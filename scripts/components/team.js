// Equipe — Slanted Horizontal Expanding Accordion (desktop) + Carrossel inclinado com swipe (mobile)
import { finePointerQuery } from "../core/env.js";
import { centerHorizontalItem } from "../core/dom.js";

export function initTeam() {
  const viewport = document.getElementById("team-blades-viewport");
  const blades = [...document.querySelectorAll(".team-blade[data-member]")];
  const filterPills = [...document.querySelectorAll(".team-filter-pill")];
  const dirBtns = [...document.querySelectorAll("[data-team-dir]")];
  const statusEl = document.getElementById("team-blades-status");

  if (!viewport || !blades.length) return;

  let activeIdx = 0;
  let lastScrollAt = 0;

  window.addEventListener("scroll", () => { lastScrollAt = performance.now(); }, { passive: true });

  const getVisibleBlades = () => blades.filter((b) => !b.classList.contains("is-filtered-out"));

  const updateStatus = () => {
    const visible = getVisibleBlades();
    const pos = Math.max(0, visible.findIndex((b) => Number(b.dataset.member) === activeIdx));
    if (statusEl) {
      statusEl.textContent = `${String(pos + 1).padStart(2, "0")} / ${String(visible.length || blades.length).padStart(2, "0")}`;
    }
  };

  const selectBlade = (idx, { scrollIntoView = false } = {}) => {
    activeIdx = idx;
    blades.forEach((blade) => {
      const match = Number(blade.dataset.member) === idx;
      blade.classList.toggle("is-active", match);
      blade.setAttribute("aria-pressed", String(match));
      if (match && scrollIntoView && window.innerWidth < 1024) {
        blade.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    });
    updateStatus();
  };

  const stepBy = (delta) => {
    const visible = getVisibleBlades();
    if (!visible.length) return;
    const pos = visible.findIndex((b) => Number(b.dataset.member) === activeIdx);
    const nextPos = (pos + delta + visible.length) % visible.length;
    selectBlade(Number(visible[nextPos].dataset.member), { scrollIntoView: true });
  };

  blades.forEach((blade) => {
    const idx = Number(blade.dataset.member);
    blade.addEventListener("click", () => selectBlade(idx, { scrollIntoView: true }));
    blade.addEventListener("focusin", () => {
      if (window.innerWidth >= 1024) selectBlade(idx);
    });
    if (finePointerQuery.matches) {
      blade.addEventListener("pointermove", (e) => {
        if (window.innerWidth < 1024 || activeIdx === idx) return;
        if (Math.abs(e.movementX) + Math.abs(e.movementY) < 2) return;
        if (performance.now() - lastScrollAt < 250) return;
        selectBlade(idx);
      });
    }
    blade.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepBy(-1);
      }
    });
  });

  dirBtns.forEach((btn) => {
    btn.addEventListener("click", () => stepBy(Number(btn.dataset.teamDir) || 1));
  });

  // Mobile: atualiza o card ativo/contador conforme o usuário arrasta para o lado
  if ("IntersectionObserver" in window) {
    const swipeObserver = new IntersectionObserver(
      (entries) => {
        if (window.innerWidth >= 1024) return;
        let best = null;
        for (const entry of entries) {
          if (entry.isIntersecting && (!best || entry.intersectionRatio > best.intersectionRatio)) {
            best = entry;
          }
        }
        if (best) {
          const idx = Number(best.target.dataset.member);
          if (idx !== activeIdx) selectBlade(idx, { scrollIntoView: false });
        }
      },
      { root: viewport, threshold: 0.6 }
    );
    blades.forEach((b) => swipeObserver.observe(b));
  }

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const area = pill.dataset.teamFilter || "all";
      filterPills.forEach((p) => {
        const selected = p === pill;
        p.classList.toggle("is-active", selected);
        p.setAttribute("aria-selected", String(selected));
      });
      if (window.innerWidth < 1024) {
        centerHorizontalItem(pill.parentElement, pill);
      }

      let firstVisibleIdx = -1;
      let activeStillVisible = false;
      blades.forEach((blade) => {
        const match = area === "all" || blade.dataset.area === area;
        blade.classList.toggle("is-filtered-out", !match);
        const idx = Number(blade.dataset.member);
        if (match) {
          if (firstVisibleIdx === -1) firstVisibleIdx = idx;
          if (idx === activeIdx) activeStillVisible = true;
        }
      });

      if (!activeStillVisible && firstVisibleIdx !== -1) {
        selectBlade(firstVisibleIdx, { scrollIntoView: true });
      } else {
        updateStatus();
      }
      if (window.innerWidth < 1024) {
        viewport.scrollTo({ left: 0, behavior: "smooth" });
      }
    });
  });

  selectBlade(0);
}
