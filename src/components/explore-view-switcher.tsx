"use client";

import { List, Map } from "lucide-react";
import { useState, type ReactNode } from "react";

export function ExploreViewSwitcher({
  locationQuery,
  children,
}: {
  locationQuery: string;
  children: ReactNode;
}) {
  const [view, setView] = useState<"list" | "map">("list");
  const mapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(locationQuery)}&output=embed`;

  return (
    <>
      <div className="explore-view-controls" role="group" aria-label="Results view">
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
      {view === "list" ? (
        children
      ) : (
        <div className="explore-map-view">
          <p>
            This map shows the searched area only. Property-specific locations
            are not available here.
          </p>
          <iframe
            title={`Approximate map of ${locationQuery}`}
            src={mapUrl}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </div>
      )}
    </>
  );
}
