// Scrollbar overlay com auto-hide, arraste e clique no trilho (pointer: fine)
export function createOverlayScrollbar({ onDragTo, onTrackClick }) {
  let track = document.querySelector(".reb-scrollbar");
  let thumb = track ? track.querySelector(".reb-scrollbar-thumb") : null;
  let hideTimer = 0;
  let dragging = false;
  let dragStartY = 0;
  let dragStartScroll = 0;
  let trackHeight = 1;
  let thumbHeight = 40;
  let maxThumbY = 0;
  let scrollable = false;
  let maxScroll = 1;

  const show = () => {
    if (!track || !scrollable) return;
    track.classList.add("is-visible");
    if (hideTimer) window.clearTimeout(hideTimer);
    if (!dragging) {
      hideTimer = window.setTimeout(() => {
        hideTimer = 0;
        if (track && !dragging && !track.classList.contains("is-hovering")) {
          track.classList.remove("is-visible");
        }
      }, 900);
    }
  };

  const syncMetrics = (vh, docHeight) => {
    maxScroll = Math.max(0, docHeight - vh);
    if (!track || !thumb) return;
    scrollable = maxScroll > 4;
    track.classList.toggle("is-scrollable", scrollable);
    if (!scrollable) {
      track.classList.remove("is-visible");
      return;
    }
    trackHeight = Math.max(1, vh - 16);
    const ratio = Math.min(1, Math.max(0.06, vh / Math.max(1, docHeight)));
    thumbHeight = Math.max(36, Math.round(trackHeight * ratio));
    maxThumbY = Math.max(0, trackHeight - thumbHeight);
    thumb.style.height = `${thumbHeight}px`;
  };

  const updatePosition = (y, layoutMaxScroll) => {
    if (!thumb || !scrollable) return;
    const span = Math.max(1, typeof layoutMaxScroll === "number" ? layoutMaxScroll : maxScroll);
    const pct = Math.min(1, Math.max(0, y / span));
    const thumbY = pct * maxThumbY;
    thumb.style.transform = `translate3d(0, ${thumbY.toFixed(1)}px, 0)`;
  };

  if (!track && document.body) {
    track = document.createElement("div");
    track.className = "reb-scrollbar";
    track.setAttribute("aria-hidden", "true");
    thumb = document.createElement("div");
    thumb.className = "reb-scrollbar-thumb";
    track.appendChild(thumb);
    document.body.appendChild(track);

    const hasFinePointer = Boolean(
      window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches
    );
    if (hasFinePointer) {
      track.addEventListener("pointerenter", () => {
        if (!scrollable) return;
        track.classList.add("is-hovering");
        if (hideTimer) {
          window.clearTimeout(hideTimer);
          hideTimer = 0;
        }
      });
      track.addEventListener("pointerleave", () => {
        track.classList.remove("is-hovering");
        if (!dragging) show();
      });

      thumb.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !scrollable) return;
        e.preventDefault();
        e.stopPropagation();
        dragging = true;
        dragStartY = e.clientY;
        dragStartScroll = window.scrollY || 0;
        track.classList.add("is-dragging", "is-visible");
        thumb.setPointerCapture?.(e.pointerId);
      });

      thumb.addEventListener("pointermove", (e) => {
        if (!dragging || maxThumbY <= 0) return;
        const deltaY = e.clientY - dragStartY;
        const targetY = Math.max(
          0,
          Math.min(maxScroll, dragStartScroll + (deltaY / maxThumbY) * maxScroll)
        );
        onDragTo(targetY);
      });

      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        track.classList.remove("is-dragging");
        show();
      };
      thumb.addEventListener("pointerup", endDrag);
      thumb.addEventListener("pointercancel", endDrag);

      track.addEventListener("click", (e) => {
        if (e.target === thumb || !scrollable) return;
        const rect = track.getBoundingClientRect();
        const rel = Math.max(0, Math.min(1, (e.clientY - rect.top - thumbHeight / 2) / Math.max(1, maxThumbY)));
        onTrackClick(rel * maxScroll);
      });
    }
  }

  return { show, syncMetrics, updatePosition };
}
