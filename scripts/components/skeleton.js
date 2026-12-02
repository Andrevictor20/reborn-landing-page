// Skeleton loaders — shimmer progressivo para imagens lazy e vídeos sob demanda
const IMAGE_CONTAINER_SELECTOR = [
  ".blog-frame",
  ".traj-photo-canvas",
  ".timeline-inline-media",
  ".scene-wrap",
].join(", ");

const VIDEO_CONTAINER_SELECTOR = ".project-art-panel.has-video, .project-inline-stage.has-video";

function bindImageSkeleton(container) {
  const imgs = [...container.querySelectorAll("img")];
  if (!imgs.length) return;

  // Considera apenas imagens visíveis/relevantes (ex.: no hero há 2 posters, dark/light)
  const pending = imgs.filter((img) => {
    if (img.complete && img.naturalWidth > 0) return false;
    const style = window.getComputedStyle(img);
    return style.display !== "none";
  });

  if (!pending.length) return;

  container.classList.add("skeleton-host", "is-skeleton-loading");
  let remaining = pending.length;

  const done = () => {
    remaining -= 1;
    if (remaining <= 0) {
      container.classList.remove("is-skeleton-loading");
    }
  };

  pending.forEach((img) => {
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
  });

  // Fallback de segurança para nunca manter mídia oculta em conexões instáveis
  window.setTimeout(() => {
    container.classList.remove("is-skeleton-loading");
  }, 4500);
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
