// Equipe — Blueprint CAD Interativo + Progressão por Scroll (zero reflow) → Operadores
import { finePointerQuery, isEn, isReducedMotion } from "../core/env.js";
import { centerHorizontalItem } from "../core/dom.js";
import { SUBSYSTEMS, SUBSYSTEM_ORDER } from "../data/team-data.js";

export function resolveSubsystemByProgress(progress, order = SUBSYSTEM_ORDER) {
  if (!order.length) return "software";
  const clamped = Math.min(1, Math.max(0, Number(progress) || 0));
  const idx = Math.min(order.length - 1, Math.max(0, Math.floor(clamped * order.length)));
  return order[idx];
}

export function initTeam() {
  const teamSection = document.getElementById("equipe");
  const stage = document.getElementById("team-blueprint-stage");
  const panel = document.getElementById("team-subsystem-panel");
  const filterBar = document.querySelector(".team-tracks-bar");
  const filterIndicator = document.getElementById("team-filter-indicator");
  const tabs = [...document.querySelectorAll(".team-sys-tab[data-sys]")];
  const hotspots = [...document.querySelectorAll(".bp-hotspot[data-sys]")];
  const operators = [...document.querySelectorAll(".team-operator-item[data-sys]")];

  const bpLiveEl = document.getElementById("team-bp-live");
  const bpFootEl = document.getElementById("team-bp-foot-label");
  const subCodeEl = document.getElementById("team-sub-code");
  const subCountEl = document.getElementById("team-sub-count");
  const subTitleEl = document.getElementById("team-sub-title");
  const subDescEl = document.getElementById("team-sub-desc");
  const subProjectLink = document.getElementById("team-sub-project-link");
  const subProjectLabel = document.getElementById("team-sub-project-label");

  const dirToggle = document.getElementById("team-directory-toggle");
  const fullDir = document.getElementById("team-full-directory");
  const dirBtns = [...document.querySelectorAll(".team-dir-btn[data-sys]")];
  const operatorsList = panel?.querySelector(".team-operators-list");
  const mobilePrevBtn = document.getElementById("team-mobile-prev");
  const mobileNextBtn = document.getElementById("team-mobile-next");
  const mobileCounterEl = document.getElementById("team-mobile-counter");

  if (!stage || !panel || !tabs.length || !operators.length) return;

  const lang = isEn() ? "en" : "pt";
  let activeSys = SUBSYSTEM_ORDER[0];
  let lastScrollAt = 0;
  let scrollLockUntil = 0;

  const isPinnedMode = () =>
    window.innerWidth >= 1024 && !isReducedMotion() && Boolean(teamSection);

  const moveIndicator = (tab) => {
    if (!filterIndicator || !tab || !filterBar) return;
    filterIndicator.style.transform = `translate3d(${tab.offsetLeft}px, 0, 0)`;
    filterIndicator.style.width = `${tab.offsetWidth}px`;
    filterIndicator.style.opacity = "1";
  };

  const isMobileCarousel = () => window.innerWidth < 768 && Boolean(operatorsList);
  let visibleOps = [];
  let mobileActiveIdx = 0;

  const updateMobilePager = (idx = mobileActiveIdx) => {
    const total = visibleOps.length;
    if (!total) return;
    mobileActiveIdx = Math.min(total - 1, Math.max(0, idx));
    const cur = String(mobileActiveIdx + 1).padStart(2, "0");
    const tot = String(total).padStart(2, "0");
    if (mobileCounterEl) {
      mobileCounterEl.textContent = lang === "en" ? `${cur} / ${tot} · Swipe` : `${cur} / ${tot} · Deslize`;
    }
    if (mobilePrevBtn) mobilePrevBtn.disabled = mobileActiveIdx <= 0;
    if (mobileNextBtn) mobileNextBtn.disabled = mobileActiveIdx >= total - 1;
  };

  const scrollMobileCardTo = (idx, { smooth = true } = {}) => {
    if (!isMobileCarousel() || !visibleOps.length) return;
    const clamped = Math.min(visibleOps.length - 1, Math.max(0, idx));
    const card = visibleOps[clamped];
    if (!card) return;
    updateMobilePager(clamped);
    operatorsList.scrollTo({
      left: Math.max(0, card.offsetLeft - 16),
      behavior: smooth && !isReducedMotion() ? "smooth" : "auto",
    });
  };

  const openOperator = (targetItem, { toggle = false } = {}) => {
    const visible = operators.filter((op) => !op.classList.contains("is-hidden"));
    const wasOpen = targetItem.classList.contains("is-open");
    visible.forEach((op) => {
      const open = toggle ? (op === targetItem && !wasOpen) : op === targetItem;
      op.classList.toggle("is-open", open);
      op.querySelector(".team-operator-trigger")?.setAttribute("aria-expanded", String(open));
    });
  };

  const selectSubsystem = (sysKey, { memberIdx = null, scrollMobileTab = false } = {}) => {
    const def = SUBSYSTEMS[sysKey];
    if (!def) return;
    activeSys = sysKey;
    const copy = def[lang];

    stage.dataset.activeSys = sysKey;
    stage.style.setProperty("--sys-accent", def.accent);
    panel.style.setProperty("--sys-accent", def.accent);

    tabs.forEach((tab) => {
      const match = tab.dataset.sys === sysKey;
      tab.classList.toggle("is-active", match);
      tab.setAttribute("aria-pressed", String(match));
      if (match) {
        moveIndicator(tab);
        if (scrollMobileTab && window.innerWidth < 1024 && tab.parentElement) {
          centerHorizontalItem(tab.parentElement, tab);
        }
      }
    });

    hotspots.forEach((spot) => {
      const match = spot.dataset.sys === sysKey;
      spot.classList.toggle("is-active", match);
      spot.setAttribute("aria-pressed", String(match));
    });

    const matchedOps = [];
    operators.forEach((op) => {
      const match = op.dataset.sys === sysKey;
      op.classList.toggle("is-hidden", !match);
      if (match) matchedOps.push(op);
    });
    visibleOps = matchedOps;

    if (bpLiveEl) bpLiveEl.textContent = `${def.code} · ${copy.name}`;
    if (bpFootEl) bpFootEl.textContent = copy.headline;
    if (subCodeEl) subCodeEl.textContent = `${def.code} · ${copy.name}`;
    if (subCountEl) {
      const n = String(matchedOps.length).padStart(2, "0");
      subCountEl.textContent = lang === "en" ? `${n} members` : `${n} integrantes`;
    }
    if (subTitleEl) subTitleEl.textContent = copy.headline;
    if (subDescEl) subDescEl.textContent = copy.desc;

    if (subProjectLink && subProjectLabel) {
      subProjectLink.dataset.jumpProject = def.project;
      subProjectLabel.textContent = copy.projectLabel;
    }

    const targetIdx =
      memberIdx !== null
        ? Math.max(0, matchedOps.findIndex((op) => Number(op.dataset.member) === memberIdx))
        : 0;
    const toOpen = matchedOps[targetIdx] || matchedOps[0];
    if (toOpen) openOperator(toOpen, { toggle: false });
    updateMobilePager(targetIdx);
    if (isMobileCarousel()) {
      scrollMobileCardTo(targetIdx, { smooth: false });
    }
  };

  // Palco fixo 100svh no desktop: descer a página transiciona pelos 5 subsistemas (zero reflow no scroll)
  let sectionTop = 0;
  let scrollSpan = 0;
  let lastRunwayH = 0;
  let teamScrollRaf = 0;

  const measureTeamRunway = () => {
    if (!isPinnedMode()) {
      if (lastRunwayH !== 0) {
        lastRunwayH = 0;
        scrollSpan = 0;
        teamSection?.style.removeProperty("--stage-runway");
        stage.style.removeProperty("--team-progress");
        window.dispatchEvent(new CustomEvent("reborn:layout-change"));
      }
      return;
    }

    const vh = window.innerHeight || 800;
    scrollSpan = Math.round(vh * 2.2);
    const runwayH = Math.round(vh + scrollSpan);

    if (runwayH !== lastRunwayH) {
      lastRunwayH = runwayH;
      teamSection.style.setProperty("--stage-runway", `${runwayH}px`);
      window.dispatchEvent(new CustomEvent("reborn:layout-change"));
    }

    sectionTop = Math.round(teamSection.getBoundingClientRect().top + (window.scrollY || 0));
  };

  const scrollToSubsystem = (sysKey) => {
    if (!isPinnedMode() || scrollSpan <= 0) return;
    const idx = SUBSYSTEM_ORDER.indexOf(sysKey);
    if (idx === -1) return;
    const total = SUBSYSTEM_ORDER.length;
    const ratio = idx === 0 ? 0.02 : idx === total - 1 ? 0.98 : (idx + 0.5) / total;
    const targetY = Math.round(sectionTop + ratio * scrollSpan);
    scrollLockUntil = performance.now() + 680;
    window.dispatchEvent(new CustomEvent("reborn:scroll-to", { detail: { y: targetY, duration: 580 } }));
  };

  const syncTeamOnScroll = () => {
    teamScrollRaf = 0;
    if (!isPinnedMode() || scrollSpan <= 0) return;
    const raw = (window.scrollY || 0) - sectionTop;
    const progress = Math.min(1, Math.max(0, raw / scrollSpan));
    stage.style.setProperty("--team-progress", progress.toFixed(4));

    if (performance.now() < scrollLockUntil) return;
    if (raw < -80 || raw > scrollSpan + 80) return;

    const nextSys = resolveSubsystemByProgress(progress, SUBSYSTEM_ORDER);
    if (nextSys && nextSys !== activeSys) {
      selectSubsystem(nextSys);
    }
  };

  const requestTeamScrollSync = () => {
    lastScrollAt = performance.now();
    if (!teamScrollRaf) teamScrollRaf = window.requestAnimationFrame(syncTeamOnScroll);
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const sys = tab.dataset.sys;
      selectSubsystem(sys, { scrollMobileTab: true });
      scrollToSubsystem(sys);
    });
  });

  hotspots.forEach((spot) => {
    const sys = spot.dataset.sys;
    spot.addEventListener("click", () => {
      selectSubsystem(sys, { scrollMobileTab: true });
      scrollToSubsystem(sys);
    });
    if (finePointerQuery.matches) {
      spot.addEventListener("pointerenter", () => {
        if (performance.now() - lastScrollAt < 350) return;
        if (sys !== activeSys) selectSubsystem(sys);
      });
    }
  });

  operators.forEach((op) => {
    const trigger = op.querySelector(".team-operator-trigger");
    trigger?.addEventListener("click", () => {
      if (isMobileCarousel()) return;
      openOperator(op, { toggle: true });
    });
  });

  if (mobilePrevBtn) {
    mobilePrevBtn.addEventListener("click", () => scrollMobileCardTo(mobileActiveIdx - 1));
  }
  if (mobileNextBtn) {
    mobileNextBtn.addEventListener("click", () => scrollMobileCardTo(mobileActiveIdx + 1));
  }
  if (operatorsList) {
    let mobileScrollRaf = 0;
    operatorsList.addEventListener(
      "scroll",
      () => {
        if (!isMobileCarousel() || !visibleOps.length || mobileScrollRaf) return;
        mobileScrollRaf = window.requestAnimationFrame(() => {
          mobileScrollRaf = 0;
          const scrollLeft = operatorsList.scrollLeft;
          let closestIdx = 0;
          let closestDist = Infinity;
          for (let i = 0; i < visibleOps.length; i++) {
            const dist = Math.abs(visibleOps[i].offsetLeft - 16 - scrollLeft);
            if (dist < closestDist) {
              closestDist = dist;
              closestIdx = i;
            }
          }
          if (closestIdx !== mobileActiveIdx) updateMobilePager(closestIdx);
        });
      },
      { passive: true }
    );
  }

  const setDirectoryOpen = (open) => {
    if (!dirToggle || !fullDir) return;
    fullDir.hidden = !open;
    dirToggle.setAttribute("aria-expanded", String(open));
    dirToggle.setAttribute("aria-pressed", String(open));
    if (!isPinnedMode()) window.dispatchEvent(new CustomEvent("reborn:layout-change"));
  };

  if (dirToggle && fullDir) {
    dirToggle.addEventListener("click", () => {
      setDirectoryOpen(fullDir.hidden);
    });
  }

  dirBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const sys = btn.dataset.sys;
      const member = Number(btn.dataset.member);
      setDirectoryOpen(false);
      selectSubsystem(sys, { memberIdx: Number.isFinite(member) ? member : null, scrollMobileTab: true });
      scrollToSubsystem(sys);
    });
  });

  measureTeamRunway();
  syncTeamOnScroll();
  window.addEventListener("scroll", requestTeamScrollSync, { passive: true });
  window.addEventListener("resize", () => {
    const curTab = tabs.find((t) => t.classList.contains("is-active"));
    if (curTab) moveIndicator(curTab);
    measureTeamRunway();
    syncTeamOnScroll();
  }, { passive: true });
  window.addEventListener("load", () => {
    measureTeamRunway();
    syncTeamOnScroll();
  }, { once: true });
  document.fonts?.ready?.then(() => {
    measureTeamRunway();
    syncTeamOnScroll();
  });
  window.addEventListener("reborn:layout-change", () => {
    measureTeamRunway();
    syncTeamOnScroll();
  });

  selectSubsystem(SUBSYSTEM_ORDER[0]);
}
