// Skeleton loaders estilo YouTube — shimmer progressivo para imagens (Home + Blog) e vídeos sob demanda
const IMAGE_CONTAINER_SELECTOR = [
  ".blog-frame",
  ".article-cover",
  ".prose-figure-trigger",
  ".prose-gallery-item",
  ".instagram-card-media",
  ".traj-photo-canvas",
  ".timeline-inline-media",
  ".scene-wrap",
].join(", ");

const VIDEO_CONTAINER_SELECTOR = ".project-art-panel.has-video, .project-inline-stage.has-video";

function bindImageSkeleton(container) {
  const imgs = [...container.querySelectorAll("img")];
  if (!imgs.length) {
    container.classList.add("is-skeleton-ready");
    return;
  }

  // Considera apenas imagens visíveis/relevantes (ex.: no hero há 2 posters, dark/light)
  const visibleImgs = imgs.filter((img) => window.getComputedStyle(img).display !== "none");
  const targets = visibleImgs.length ? visibleImgs : imgs;
  const pending = targets.filter((img) => !(img.complete && img.naturalWidth > 0));

  if (!pending.length) {
    container.classList.add("is-skeleton-ready");
    return;
  }

  container.classList.add("skeleton-host", "is-skeleton-loading");
  let remaining = pending.length;
  let hadError = false;

  const markDone = (failed = false) => {
    if (failed) hadError = true;
    remaining -= 1;
    if (remaining <= 0) {
      container.classList.remove("is-skeleton-loading");
      container.classList.add(hadError ? "is-skeleton-error" : "is-skeleton-ready");
    }
  };

  pending.forEach((img) => {
    if (img.complete && img.naturalWidth > 0) {
      markDone(false);
      return;
    }
    img.addEventListener("load", () => markDone(false), { once: true });
    img.addEventListener("error", () => markDone(true), { once: true });
  });
}

function bindVideoSkeleton(container) {
  const video = container.querySelector("video");
  if (!video) return;

  const startBuffering = () => {
    if (video.readyState >= 3) return;
    container.classList.add("is-video-buffering");
  };

  const stopBuffering = () => {
    container.classList.remove("is-video-buffering");
  };

  video.addEventListener("loadstart", startBuffering);
  video.addEventListener("waiting", startBuffering);
  video.addEventListener("loadeddata", stopBuffering);
  video.addEventListener("canplay", stopBuffering);
  video.addEventListener("playing", stopBuffering);
  video.addEventListener("error", stopBuffering);
  video.addEventListener("pause", stopBuffering);
}

export function initSkeletons() {
  document.querySelectorAll(IMAGE_CONTAINER_SELECTOR).forEach(bindImageSkeleton);
  document.querySelectorAll(VIDEO_CONTAINER_SELECTOR).forEach(bindVideoSkeleton);
}
