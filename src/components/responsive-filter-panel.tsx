"use client";

import { type ReactNode } from "react";
import { X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useExploreFilterContext } from "@/components/explore-filter-context";

export function ResponsiveFilterPanel({
  children,
}: {
  children: ReactNode;
}) {
  const { isMobileOpen, setIsMobileOpen } = useExploreFilterContext();

  return (
    <aside className="filter-panel" data-mobile-open={isMobileOpen}>
      {isMobileOpen && (
        <button
          className="filter-drawer-backdrop"
          type="button"
          aria-label="Close filters"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
      <Card
        className="filter-panel-content"
        id="listing-filter-content"
        role={isMobileOpen ? "dialog" : undefined}
        aria-modal={isMobileOpen ? true : undefined}
        aria-labelledby={isMobileOpen ? "mobile-filter-title" : undefined}
      >
        <div className="filter-drawer-header">
          <h2 id="mobile-filter-title">Filter Stays</h2>
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setIsMobileOpen(false)}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {children}
        <div className="stitch-mobile-filter-footer">
          <button
            type="submit"
            form="listing-filter-form"
            className="stitch-mobile-filter-apply"
          >
            Apply Filters
          </button>
        </div>
      </Card>
    </aside>
  );
}
