// Equipe — Índice editorial (desktop) + Grade 2-col com Bottom Sheet nativo (mobile)
import { finePointerQuery, isReducedMotion } from "../core/env.js";
import { attachSwipe, centerHorizontalItem } from "../core/dom.js";
import { TEAM_ROSTER } from "../data/team-roster.js";

export function initTeam() {
  const teamDirectory = document.getElementById("team-directory");
  const teamRows = [...document.querySelectorAll(".team-row[data-member]")];
  const filterPills = [...document.querySelectorAll(".team-filter-pill")];
  const teamDirBtns = [...document.querySelectorAll("[data-team-dir]")];
  const teamMobileStatus = document.getElementById("team-mobile-status");
  const teamSheet = document.getElementById("team-preview-sheet");
  const teamSheetBackdrop = document.getElementById("team-sheet-backdrop");
  const teamSheetClose = document.getElementById("team-sheet-close");
  const previewCard = document.getElementById("team-preview-card");
  const previewNum = document.getElementById("team-preview-num");
  const previewArea = document.getElementById("team-preview-area");
  const previewAvatar = document.getElementById("team-preview-avatar");
  const previewName = document.getElementById("team-preview-name");
  const previewRole = document.getElementById("team-preview-role");
  const previewQuote = document.getElementById("team-preview-quote");
  const previewChips = document.getElementById("team-preview-chips");

  if (!teamDirectory || teamRows.length !== TEAM_ROSTER.length) return;

  let activeMemberIdx = 0;
  let swapTimer = 0;
  let sheetOpen = false;
  const teamSheetHome = teamSheet ? teamSheet.parentElement : null;

  const closeTeamSheet = () => {
    if (!sheetOpen || !teamSheet) return;
    sheetOpen = false;
    teamSheet.classList.remove("is-open");
    document.body.style.overflow = "";
  };

  // Portal: move o Bottom Sheet para <body> em mobile (<1024px) para evitar aprisionamento por stacking contexts
  const syncTeamSheetPortal = () => {
    if (!teamSheet || !teamSheetHome) return;
    if (window.innerWidth < 1024) {
      if (teamSheet.parentElement !== document.body) {
        document.body.appendChild(teamSheet);
      }
    } else {
      if (sheetOpen) closeTeamSheet();
      if (teamSheet.parentElement !== teamSheetHome) {
        teamSheetHome.appendChild(teamSheet);
      }
    }
  };

  const getVisibleMemberIndices = () =>
    teamRows
      .filter((row) => !row.classList.contains("is-filtered-out"))
      .map((row) => Number(row.dataset.member));

  const openTeamSheet = () => {
    if (!teamSheet || window.innerWidth >= 1024) return;
    syncTeamSheetPortal();
    sheetOpen = true;
    teamSheet.classList.add("is-open");
    document.body.style.overflow = "hidden";
  };

  const renderPreview = (idx, animate = true) => {
    const person = TEAM_ROSTER[idx];
    if (!person) return;

    const visibleList = getVisibleMemberIndices();
    const posInVisible = Math.max(0, visibleList.indexOf(idx));
    const totalVisible = visibleList.length || TEAM_ROSTER.length;

    const apply = () => {
      if (previewCard) previewCard.style.setProperty("--card-accent", person.accent);
      if (previewNum) previewNum.textContent = `${String(idx + 1).padStart(2, "0")} / ${TEAM_ROSTER.length}`;
      if (teamMobileStatus) {
        teamMobileStatus.textContent = `${String(posInVisible + 1).padStart(2, "0")} / ${String(totalVisible).padStart(2, "0")}`;
      }
      if (previewArea) previewArea.textContent = person.areaLabel;
      if (previewAvatar) previewAvatar.textContent = person.initials;
      if (previewName) previewName.textContent = person.name;
      if (previewRole) previewRole.textContent = person.role;
      if (previewQuote) previewQuote.textContent = person.quote;
      if (previewChips) {
        const nodes = person.chips.map((label) => {
          const li = document.createElement("li");
          li.textContent = label;
          return li;
        });
        previewChips.replaceChildren(...nodes);
      }
    };

    if (!animate || isReducedMotion() || !previewCard) {
      apply();
      return;
    }

    if (swapTimer) window.clearTimeout(swapTimer);
    previewCard.classList.add("is-swapping");
    swapTimer = window.setTimeout(() => {
      apply();
      previewCard.classList.remove("is-swapping");
    }, 115);
  };

  const selectMemberRow = (idx, { animate = true, openSheet = false } = {}) => {
    const changed = idx !== activeMemberIdx;
    activeMemberIdx = idx;
    teamRows.forEach((row) => {
      const isMatch = Number(row.dataset.member) === idx;
      row.classList.toggle("is-active", isMatch);
      row.setAttribute("aria-current", isMatch ? "true" : "false");
    });
    if (changed || !animate) renderPreview(idx, animate);
    if (openSheet && window.innerWidth < 1024) openTeamSheet();
  };

  const stepMemberBy = (delta) => {
    const visibleList = getVisibleMemberIndices();
    if (!visibleList.length) return;
    const pos = visibleList.indexOf(activeMemberIdx);
    const nextPos = (pos + delta + visibleList.length) % visibleList.length;
    selectMemberRow(visibleList[nextPos], { animate: true, openSheet: false });
  };

  teamRows.forEach((row, i) => {
    row.style.setProperty("--row-i", String(i));
    const idx = Number(row.dataset.member);
    row.addEventListener("click", () => selectMemberRow(idx, { animate: true, openSheet: true }));
    row.addEventListener("focusin", () => {
      if (window.innerWidth >= 1024) selectMemberRow(idx, { animate: true });
    });
    if (finePointerQuery.matches) {
      row.addEventListener("pointerenter", () => selectMemberRow(idx, { animate: true }));
    }
  });

  teamDirBtns.forEach((btn) => {
    btn.addEventListener("click", () => stepMemberBy(Number(btn.dataset.teamDir) || 1));
  });

  if (teamSheetBackdrop) teamSheetBackdrop.addEventListener("click", closeTeamSheet);
  if (teamSheetClose) teamSheetClose.addEventListener("click", closeTeamSheet);

  document.addEventListener("keydown", (e) => {
    if (!sheetOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeTeamSheet();
    } else if (e.key === "ArrowRight") {
      stepMemberBy(1);
    } else if (e.key === "ArrowLeft") {
      stepMemberBy(-1);
    }
  });

  window.addEventListener("resize", syncTeamSheetPortal, { passive: true });
  syncTeamSheetPortal();

  attachSwipe(previewCard, {
    onNext: () => stepMemberBy(1),
    onPrev: () => stepMemberBy(-1),
  });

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
      teamRows.forEach((row) => {
        const match = area === "all" || row.dataset.area === area;
        row.classList.toggle("is-filtered-out", !match);
        const idx = Number(row.dataset.member);
        if (match) {
          if (firstVisibleIdx === -1) firstVisibleIdx = idx;
          if (idx === activeMemberIdx) activeStillVisible = true;
        }
      });

      if (!activeStillVisible && firstVisibleIdx !== -1) {
        selectMemberRow(firstVisibleIdx, { animate: true });
      } else {
        renderPreview(activeMemberIdx, false);
      }
    });
  });

  renderPreview(0, false);
}
