"use client";

import { useEffect } from "react";

export function SiteHeaderMenuBehavior() {
  useEffect(() => {
    const header = document.querySelector(".site-header.stitch-site-header");
    if (!header) return;

    const closeOutsideMenus = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".site-mobile-menu a")) {
        header.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((menu) => {
          menu.open = false;
        });
        return;
      }
      if (target.closest(".nav-dropdown, .site-mobile-menu")) return;

      header.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((menu) => {
        menu.open = false;
      });
    };

    document.addEventListener("click", closeOutsideMenus);
    return () => document.removeEventListener("click", closeOutsideMenus);
  }, []);

  return null;
}
