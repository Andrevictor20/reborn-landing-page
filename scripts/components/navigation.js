// Navegação: header rolado, scroll-spy (header + trilho lateral) e menu mobile acessível
import { isEn, isReducedMotion } from "../core/env.js";

export function initNavigation() {
  const header = document.getElementById("site-header");
  const navLinks = [...document.querySelectorAll(".header-nav a[href^='#']")];
  const railItems = [...document.querySelectorAll(".rail-nav li[data-rail]")];

  const syncHeader = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY >= 8);
  };
  syncHeader();

  // Auto-hide estilo Zapia: esconde ao descer após a Hero e reaparece ao subir
  const heroEl = document.getElementById("inicio");
  const mobileMenuEl = document.getElementById("mobile-menu");
  let lastScrollY = window.scrollY || 0;
  let scrollRaf = 0;

  const updateHeaderVisibility = () => {
    scrollRaf = 0;
    if (!header) return;
    const currentY = Math.max(0, window.scrollY || 0);
    header.classList.toggle("is-scrolled", currentY >= 8);

    const hideAfter = heroEl ? Math.max(120, heroEl.offsetHeight * 0.55) : 100;
    const menuOpen = Boolean(mobileMenuEl && !mobileMenuEl.hidden);

    if (currentY <= hideAfter || menuOpen) {
      header.classList.remove("is-hidden");
      lastScrollY = currentY;
      return;
    }

    const delta = currentY - lastScrollY;
    if (delta >= 6) {
      header.classList.add("is-hidden");
      lastScrollY = currentY;
    } else if (delta <= -6) {
      header.classList.remove("is-hidden");
      lastScrollY = currentY;
    }
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollRaf) scrollRaf = window.requestAnimationFrame(updateHeaderVisibility);
    },
    { passive: true }
  );
  if (header) {
    header.addEventListener("focusin", () => header.classList.remove("is-hidden"));
  }

  const setActiveSection = (sectionId) => {
    navLinks.forEach((link) => {
      link.classList.toggle("is-current", link.getAttribute("href") === `#${sectionId}`);
    });
    railItems.forEach((item) => {
      item.classList.toggle("is-active", item.dataset.rail === sectionId);
    });
  };

  if ("IntersectionObserver" in window) {
    const trackedSections = ["inicio", "projetos", "equipe", "trajetoria", "patrocinio", "blog", "contato"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (trackedSections.length) {
      const sectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setActiveSection(entry.target.id);
            }
          }
        },
        { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
      );
      trackedSections.forEach((sec) => sectionObserver.observe(sec));
    }
  }

  // Menu mobile com foco preso e Esc
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  if (!menuToggle || !mobileMenu) return;

  const getFocusables = () =>
    [...mobileMenu.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')];

  let menuCloseTimer = 0;
  const finishClose = (restoreFocus) => {
    mobileMenu.hidden = true;
    mobileMenu.classList.remove("is-closing");
    if (restoreFocus) menuToggle.focus();
  };

  const closeMenu = (restoreFocus = false) => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", isEn() ? "Open menu" : "Abrir menu");
    document.body.style.overflow = "";
    window.dispatchEvent(new CustomEvent("reborn:scroll-lock", { detail: { locked: false } }));
    if (mobileMenu.hidden) {
      finishClose(restoreFocus);
      return;
    }
    if (isReducedMotion()) {
      window.clearTimeout(menuCloseTimer);
      finishClose(restoreFocus);
      return;
    }
    mobileMenu.classList.add("is-closing");
    window.clearTimeout(menuCloseTimer);
    menuCloseTimer = window.setTimeout(() => finishClose(restoreFocus), 200);
  };

  const openMenu = () => {
    window.clearTimeout(menuCloseTimer);
    mobileMenu.classList.remove("is-closing");
    mobileMenu.hidden = false;
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", isEn() ? "Close menu" : "Fechar menu");
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("reborn:scroll-lock", { detail: { locked: true } }));
    const first = getFocusables()[0];
    if (first) first.focus();
  };

  menuToggle.addEventListener("click", () => {
    if (mobileMenu.hidden) openMenu();
    else closeMenu(false);
  });

  mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMenu(false));
  });

  document.addEventListener("keydown", (e) => {
    if (mobileMenu.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeMenu(true);
      return;
    }
    if (e.key === "Tab") {
      const items = getFocusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  document.addEventListener("click", (e) => {
    if (mobileMenu.hidden) return;
    if (!mobileMenu.contains(e.target) && !menuToggle.contains(e.target)) {
      closeMenu(false);
    }
  });
}
