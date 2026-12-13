"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function ResponsiveFilterPanel({
  activeFilterCount,
  children,
}: {
  activeFilterCount: number;
  children: ReactNode;
}) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <aside className="filter-panel" data-mobile-open={isMobileOpen}>
      <Button
        className="filter-mobile-toggle"
        type="button"
        variant="outline"
        size="lg"
        aria-expanded={isMobileOpen}
        aria-controls="listing-filter-content"
        onClick={() => setIsMobileOpen((open) => !open)}
      >
        <SlidersHorizontal size={17} aria-hidden="true" />
        <span>Filters</span>
        {activeFilterCount > 0 && (
          <span className="filter-mobile-count">{activeFilterCount} active</span>
        )}
        <ChevronDown size={17} aria-hidden="true" />
      </Button>
      {isMobileOpen && (
        <button
          className="filter-drawer-backdrop"
          type="button"
          aria-label="Close filters"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
      <Card className="filter-panel-content" id="listing-filter-content">
        <div className="filter-drawer-header">
          <h2>Filter Stays</h2>
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setIsMobileOpen(false)}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {children}
      </Card>
    </aside>
  );
}
