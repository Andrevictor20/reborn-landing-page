// Equipe: Full-Bleed Architectural Portrait Grid
function buildArchitecturalTeamGrid(teamSection) {
  if (!teamSection || teamSection.querySelector(".team-arch-grid-wrap")) return;
  const items = [...teamSection.querySelectorAll(".team-operator-item")];
  if (!items.length) return;

  const wrap = document.createElement("div");
  wrap.className = "team-arch-grid-wrap";
  wrap.setAttribute("aria-label", "Galeria da equipe");

  const grid = document.createElement("div");
  grid.className = "team-arch-grid";

  items.forEach((item) => {
    const img = item.querySelector(".team-op-portrait img, .team-op-avatar img");
    const name = item.querySelector(".team-op-name")?.textContent?.trim() || "";
    const role = item.querySelector(".team-op-role")?.textContent?.trim() || "";
    const code = item.querySelector(".team-op-code")?.textContent?.trim() || "";
    const quote = item.querySelector(".team-op-quote")?.textContent?.trim() || "";
    const sys = item.dataset.sys || "competidores";

    if (!img) return;

    const card = document.createElement("article");
    card.className = "team-arch-cell";
    card.tabIndex = 0;
    card.dataset.sys = sys;

    const media = document.createElement("div");
    media.className = "team-arch-media";
    const portrait = document.createElement("img");
    portrait.src = img.getAttribute("src") || "";
    portrait.alt = name;
    portrait.loading = "lazy";
    portrait.decoding = "async";
    const pos = img.style.getPropertyValue("--op-pos");
    if (pos) portrait.style.setProperty("--op-pos", pos);
    media.appendChild(portrait);

    const overlay = document.createElement("div");
    overlay.className = "team-arch-overlay";

    const codeEl = document.createElement("span");
    codeEl.className = "team-arch-code";
    codeEl.textContent = code || (sys === "coordenadores" ? "COORD" : "MEMBRO");

    const nameEl = document.createElement("h3");
    nameEl.className = "team-arch-name";
    nameEl.textContent = name;

    const roleEl = document.createElement("p");
    roleEl.className = "team-arch-role";
    roleEl.textContent = role;

    const bioEl = document.createElement("p");
    bioEl.className = "team-arch-bio";
    bioEl.textContent = quote;

    overlay.append(codeEl, nameEl, roleEl, bioEl);
    card.append(media, overlay);
    grid.appendChild(card);
  });

  wrap.appendChild(grid);

  const layout = teamSection.querySelector(".team-blueprint-layout");
  if (layout && layout.parentElement) {
    layout.parentElement.insertBefore(wrap, layout);
  } else {
    teamSection.appendChild(wrap);
  }
  teamSection.classList.add("has-arch-grid");

  // Modal de detalhe para mobile (e clique no desktop)
  let modal = document.querySelector(".team-arch-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.className = "team-arch-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <div class="team-arch-modal-card">
        <button type="button" class="team-arch-modal-close" aria-label="Fechar">&times;</button>
        <div class="team-arch-modal-media"><img src="" alt=""></div>
        <div class="team-arch-modal-body">
          <div class="team-arch-modal-head">
            <h3 class="team-arch-modal-name"></h3>
            <p class="team-arch-modal-role"></p>
          </div>
          <p class="team-arch-modal-bio"></p>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => modal.classList.remove("is-open");
    modal.querySelector(".team-arch-modal-close")?.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
    });
  }

  grid.addEventListener("click", (e) => {
    const cell = e.target.closest(".team-arch-cell");
    if (!cell) return;
    const img = cell.querySelector(".team-arch-media img");
    const modalImg = modal.querySelector(".team-arch-modal-media img");
    if (img && modalImg) {
      modalImg.src = img.src;
      modalImg.alt = img.alt;
      const pos = img.style.getPropertyValue("--op-pos");
      if (pos) modalImg.style.setProperty("--op-pos", pos);
      else modalImg.style.removeProperty("--op-pos");
    }
    modal.querySelector(".team-arch-modal-name").textContent =
      cell.querySelector(".team-arch-name")?.textContent || "";
    modal.querySelector(".team-arch-modal-role").textContent =
      cell.querySelector(".team-arch-role")?.textContent || "";
    modal.querySelector(".team-arch-modal-bio").textContent =
      cell.querySelector(".team-arch-bio")?.textContent || "";
    modal.classList.add("is-open");
  });
}

export function initTeamEditorial() {
  const teamSection = document.getElementById("equipe");
  if (!teamSection) return;

  buildArchitecturalTeamGrid(teamSection);
}
