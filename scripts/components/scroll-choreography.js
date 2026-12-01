// Coreografia de transições entre seções: reveals, bridges, âncoras suaves e métricas de scroll
import { isReducedMotion } from "../core/env.js";

export function initScrollChoreography() {
  const revealItems = [...document.querySelectorAll(".reveal-item")];
  const cinemaReveals = [...document.querySelectorAll("[data-reveal]")];
  const sectionBridges = [...document.querySelectorAll(".section-bridge")];
  const heroSection = document.getElementById("inicio");
  const teamSection = document.getElementById("equipe");

  const revealVisibleOrPassed = () => {
    const vh = window.innerHeight || 800;
    revealItems.forEach((el) => {
      if (el.getBoundingClientRect().top <= vh * 0.96) el.classList.add("is-visible");
    });
    cinemaReveals.forEach((el) => {
      if (el.getBoundingClientRect().top <= vh * 0.92) el.classList.add("is-revealed");
    });
    sectionBridges.forEach((el) => {
      if (el.getBoundingClientRect().top <= vh * 0.94) el.classList.add("is-in");
    });
  };

  if (isReducedMotion() || !("IntersectionObserver" in window)) {
    revealItems.forEach((el) => el.classList.add("is-visible"));
    cinemaReveals.forEach((el) => el.classList.add("is-revealed"));
    sectionBridges.forEach((el) => el.classList.add("is-in"));
  } else {
    if (revealItems.length) {
      const revealObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px 80px 0px", threshold: 0.05 }
      );
      revealItems.forEach((el) => revealObserver.observe(el));
    }

    if (cinemaReveals.length) {
      const cinemaObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              obs.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
      );
      cinemaReveals.forEach((el) => cinemaObserver.observe(el));
    }

    if (sectionBridges.length) {
      const bridgeObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              obs.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0 }
      );
      sectionBridges.forEach((el) => bridgeObserver.observe(el));
    }

    revealVisibleOrPassed();
  }

  // Navegação suave com curva easeInOutQuart em links âncora internos
  let smoothScrollRaf = 0;
  const cancelSmoothScroll = () => {
    if (smoothScrollRaf) {
      window.cancelAnimationFrame(smoothScrollRaf);
      smoothScrollRaf = 0;
    }
  };

  const smoothScrollToY = (targetY, duration = 840) => {
    if (isReducedMotion()) {
      window.scrollTo(0, targetY);
      return;
    }
    cancelSmoothScroll();
    const startY = window.scrollY;
    const delta = targetY - startY;
    if (Math.abs(delta) < 2) return;
    const startTime = performance.now();

    const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      window.scrollTo({ top: Math.round(startY + delta * easeInOutQuart(t)), behavior: "instant" });
      if (t < 1) {
        smoothScrollRaf = window.requestAnimationFrame(step);
      } else {
        smoothScrollRaf = 0;
      }
    };
    smoothScrollRaf = window.requestAnimationFrame(step);
  };

  window.addEventListener("wheel", cancelSmoothScroll, { passive: true });
  window.addEventListener("touchstart", cancelSmoothScroll, { passive: true });

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const headerOffset = href === "#inicio" ? 0 : 78;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerOffset);
      smoothScrollToY(top, 840);
      if (history.pushState) history.pushState(null, "", href);
    });
  });

  const timelineWrap = document.querySelector(".timeline-wrap");
  const timelineProgress = document.querySelector(".timeline-progress");
  const footerWordmark = document.getElementById("footer-wordmark");
  const pageScrollBar = document.getElementById("page-scroll-bar");
  const pageScrollPct = document.getElementById("page-scroll-pct");

  // Animação periódica de ignição do wordmark REBORN (inicia do zero ao entrar na tela e pausa fora dela)
  if (footerWordmark && !isReducedMotion()) {
    if ("IntersectionObserver" in window) {
      const wordmarkObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            footerWordmark.classList.toggle("is-animating", entry.isIntersecting);
          });
        },
        { threshold: 0.25 }
      );
      wordmarkObserver.observe(footerWordmark);
    } else {
      footerWordmark.classList.add("is-animating");
    }
  }

  let scrollRaf = 0;
  const updateScrollMetrics = () => {
    scrollRaf = 0;
    const vh = window.innerHeight || 800;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    const pagePct = Math.min(1, Math.max(0, window.scrollY / maxScroll));

    if (pageScrollBar) {
      pageScrollBar.style.transform = `scaleY(${pagePct.toFixed(4)})`;
    }
    if (pageScrollPct) {
      pageScrollPct.textContent = `${String(Math.round(pagePct * 100)).padStart(2, "0")}%`;
    }

    if (heroSection && !isReducedMotion()) {
      const hRect = heroSection.getBoundingClientRect();
      const heroP = Math.min(1, Math.max(0, -hRect.top / Math.max(hRect.height * 0.85, 1)));
      heroSection.style.setProperty("--hero-p", heroP.toFixed(4));
    }

    if (teamSection && !isReducedMotion()) {
      const tRect = teamSection.getBoundingClientRect();
      const p = Math.min(1, Math.max(-1, (vh * 0.5 - tRect.top) / Math.max(vh, 1) - 0.5));
      teamSection.style.setProperty("--sec-parallax", p.toFixed(3));
    }

    if (timelineWrap && timelineProgress) {
      if (isReducedMotion()) {
        timelineWrap.style.setProperty("--reb-timeline", "1");
      } else {
        const rect = timelineWrap.getBoundingClientRect();
        const total = rect.height || 1;
        const ratio = Math.min(1, Math.max(0, (vh * 0.72 - rect.top) / total));
        timelineWrap.style.setProperty("--reb-timeline", ratio.toFixed(3));
      }
    }
  };

  const requestScrollMetrics = () => {
    if (!scrollRaf) scrollRaf = window.requestAnimationFrame(updateScrollMetrics);
  };

  updateScrollMetrics();
  if (!isReducedMotion()) {
    window.addEventListener("scroll", requestScrollMetrics, { passive: true });
    window.addEventListener("resize", requestScrollMetrics, { passive: true });
  }

  return { updateScrollMetrics };
}
