"use client";

import { createContext, useContext } from "react";

type ExploreFilterContextValue = {
  isMobileOpen: boolean;
  setIsMobileOpen: (isOpen: boolean) => void;
};

export const ExploreFilterContext =
  createContext<ExploreFilterContextValue | null>(null);

export function useExploreFilterContext() {
  const context = useContext(ExploreFilterContext);
  if (!context) {
    throw new Error(
      "Explore filter controls must be rendered inside ExploreViewSwitcher.",
    );
  }
  return context;
}
