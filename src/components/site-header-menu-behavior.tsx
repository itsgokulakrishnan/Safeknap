"use client";

import { useEffect } from "react";

export function SiteHeaderMenuBehavior() {
  useEffect(() => {
    const header = document.querySelector(".site-header.stitch-site-header");
    if (!header) return;

    const mobileMenu =
      header.querySelector<HTMLDetailsElement>(".site-mobile-menu");
    if (!mobileMenu) return;

    const closeOpenMenus = () => {
      header.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((menu) => {
        menu.open = false;
      });
    };

    const closeMobileMenu = () => {
      closeOpenMenus();
      mobileMenu.querySelector<HTMLElement>(":scope > summary")?.focus();
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".mobile-menu-backdrop, .mobile-menu-dismiss-button")) {
        closeMobileMenu();
        return;
      }
      if (target.closest(".site-mobile-menu a")) {
        closeOpenMenus();
        return;
      }
      if (target.closest(".nav-dropdown, .site-mobile-menu")) return;

      closeOpenMenus();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!mobileMenu.open) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileMenu();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableItems = Array.from(
        mobileMenu.querySelectorAll<HTMLElement>(
          ".mobile-menu-panel a[href], .mobile-menu-panel button:not([disabled]), .mobile-menu-panel summary",
        ),
      ).filter((item) => item.getClientRects().length > 0);
      if (focusableItems.length === 0) return;

      const firstItem = focusableItems[0];
      const lastItem = focusableItems[focusableItems.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };

    const focusMenuOnOpen = () => {
      if (!mobileMenu.open) return;
      mobileMenu
        .querySelector<HTMLButtonElement>(".mobile-menu-dismiss-button")
        ?.focus();
    };

    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKeyDown);
    mobileMenu.addEventListener("toggle", focusMenuOnOpen);
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleKeyDown);
      mobileMenu.removeEventListener("toggle", focusMenuOnOpen);
    };
  }, []);

  return null;
}
