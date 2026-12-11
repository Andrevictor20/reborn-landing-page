// Controle acessível de pausa/retomada da esteira de patrocinadores e parceiros (WCAG 2.2.2)
export function initSupporters() {
  const card = document.querySelector(".supporters-card");
  const toggle = card?.querySelector("[data-supporters-toggle]");
  if (!card || !toggle) return;

  const textEl = toggle.querySelector("[data-supporters-toggle-text]");
  const pauseLabel = toggle.dataset.labelPause || "Pausar esteira";
  const playLabel = toggle.dataset.labelPlay || "Retomar esteira";

  toggle.addEventListener("click", () => {
    const paused = card.dataset.supportersPaused === "true";
    const nextPaused = !paused;
    card.dataset.supportersPaused = String(nextPaused);
    const label = nextPaused ? playLabel : pauseLabel;
    if (textEl) textEl.textContent = label;
    toggle.setAttribute("aria-label", label);
  });
}
