"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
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
      <Card className="filter-panel-content" id="listing-filter-content">
        {children}
      </Card>
    </aside>
  );
}
