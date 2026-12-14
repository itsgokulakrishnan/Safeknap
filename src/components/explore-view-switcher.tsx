"use client";

import Link from "next/link";
import { List, Map, SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ExploreFilterContext } from "@/components/explore-filter-context";

type ActiveFilter = {
  label: string;
  removeHref: string;
};

export function ExploreViewSwitcher({
  title,
  activeFilters,
  selectedSort,
  locationQuery,
  sidebar,
  children,
}: {
  title: string;
  activeFilters: ActiveFilter[];
  selectedSort: string;
  locationQuery: string;
  sidebar: ReactNode;
  children: ReactNode;
}) {
  const [view, setView] = useState<"list" | "map">("list");
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const mapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(locationQuery)}&output=embed`;

  return (
    <ExploreFilterContext.Provider
      value={{
        isMobileOpen: isMobileFilterOpen,
        setIsMobileOpen: setIsMobileFilterOpen,
      }}
    >
      <section className="stitch-explore-workspace">
        <div className="stitch-explore-toolbar">
          <div className="stitch-explore-toolbar-summary">
            <h1>{title}</h1>
            {activeFilters.length > 0 && (
              <div className="stitch-active-filters" aria-label="Applied filters">
                {activeFilters.map((filter) => (
                  <Link
                    href={filter.removeHref}
                    key={`${filter.label}-${filter.removeHref}`}
                    aria-label={`Remove ${filter.label} filter`}
                  >
                    <span>{filter.label}</span>
                    <span aria-hidden="true">&times;</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="stitch-explore-toolbar-actions">
            <button
              type="button"
              className="stitch-filter-trigger"
              aria-expanded={isMobileFilterOpen}
              aria-controls="listing-filter-content"
              onClick={() => setIsMobileFilterOpen(true)}
            >
              <SlidersHorizontal size={17} aria-hidden="true" />
              <span>Filters</span>
            </button>
            <label className="stitch-sort-control" htmlFor="results-sort">
              <span className="sr-only">Sort results</span>
              <select
                id="results-sort"
                form="listing-filter-form"
                name="sort"
                defaultValue={selectedSort}
                onChange={(event) => event.currentTarget.form?.requestSubmit()}
              >
                <option value="relevance">Sort: Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Recently Added</option>
              </select>
            </label>
            <div className="stitch-view-control" role="group" aria-label="View mode">
              <button
                type="button"
                className={view === "list" ? "is-active" : ""}
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
              >
                <List size={17} aria-hidden="true" />
                <span>List</span>
              </button>
              <button
                type="button"
                className={view === "map" ? "is-active" : ""}
                aria-pressed={view === "map"}
                onClick={() => setView("map")}
              >
                <Map size={17} aria-hidden="true" />
                <span>Map</span>
              </button>
            </div>
          </div>
        </div>
        <div className="listing-results-layout stitch-explore-results-layout">
          {sidebar}
          <section className="results-panel" aria-live="polite">
            {view === "list" ? (
              children
            ) : (
              <div className="explore-map-view">
                <div>
                  <span>{locationQuery} Map</span>
                  <span>Approximate area only</span>
                </div>
                <iframe
                  title={`Approximate map of ${locationQuery}`}
                  src={mapUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
                <p>
                  This map shows the searched area. Individual property pins
                  aren&apos;t available.
                </p>
              </div>
            )}
          </section>
        </div>
      </section>
    </ExploreFilterContext.Provider>
  );
}
