"use client";

import Link from "next/link";
import { List, Map, SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ExploreFilterContext } from "@/components/explore-filter-context";
import type { ResolvedDestination } from "@/lib/place-types";

type MapProperty = {
  slug: string;
  name: string;
  locality: string;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
};

type ActiveFilter = {
  label: string;
  removeHref: string;
};

export function ExploreViewSwitcher({
  title,
  activeFilters,
  selectedSort,
  locationQuery,
  destination,
  hasDestination,
  radiusKm,
  properties,
  sidebar,
  children,
}: {
  title: string;
  activeFilters: ActiveFilter[];
  selectedSort: string;
  locationQuery: string;
  destination?: ResolvedDestination;
  hasDestination: boolean;
  radiusKm: number;
  properties: MapProperty[];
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
            {destination && (
              <p className="stitch-destination-summary">
                {destination.category}
                {destination.locality || destination.city
                  ? ` · ${destination.locality ?? destination.city}`
                  : ""}
                {destination.address
                  ? ` · ${destination.address}`
                  : ""}
              </p>
            )}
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
                {hasDestination && (
                  <option value="distance_asc">Nearest first</option>
                )}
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
            ) : destination ? (
              <DestinationMap
                destination={destination}
                properties={properties}
                radiusKm={radiusKm}
              />
            ) : hasDestination ? (
              <div className="service-state empty-state" role="status">
                <h2>Destination map unavailable</h2>
                <p>Resolve the destination before viewing nearby stays.</p>
              </div>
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

function DestinationMap({
  destination,
  properties,
  radiusKm,
}: {
  destination: ResolvedDestination;
  properties: MapProperty[];
  radiusKm: number;
}) {
  const zoom = radiusKm <= 1 ? 15 : radiusKm <= 3 ? 14 : radiusKm <= 5 ? 13 : radiusKm <= 10 ? 12 : 11;
  const mapWidth = 640;
  const mapHeight = 440;
  const center = getWorldPoint(
    destination.latitude,
    destination.longitude,
    zoom,
  );
  const left = center.x - mapWidth / 2;
  const top = center.y - mapHeight / 2;
  const tileCount = 2 ** zoom;
  const tiles = [];
  for (
    let tileY = Math.floor(top / 256);
    tileY <= Math.floor((top + mapHeight) / 256);
    tileY += 1
  ) {
    if (tileY < 0 || tileY >= tileCount) continue;
    for (
      let tileX = Math.floor(left / 256);
      tileX <= Math.floor((left + mapWidth) / 256);
      tileX += 1
    ) {
      const wrappedX = ((tileX % tileCount) + tileCount) % tileCount;
      tiles.push({
        x: tileX * 256 - left,
        y: tileY * 256 - top,
        url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${tileY}.png`,
      });
    }
  }

  const mappedProperties = properties.flatMap((property) => {
    if (property.latitude === null || property.longitude === null) return [];
    const point = getWorldPoint(property.latitude, property.longitude, zoom);
    const x = point.x - left;
    const y = point.y - top;
    return x >= 0 && x <= mapWidth && y >= 0 && y <= mapHeight
      ? [{ ...property, x, y }]
      : [];
  });

  return (
    <div className="explore-map-view">
      <div>
        <span>Stays near {destination.name}</span>
        <span>{mappedProperties.length} nearby properties shown</span>
      </div>
      <svg
        className="destination-map-canvas"
        viewBox={`0 0 ${mapWidth} ${mapHeight}`}
        role="img"
        aria-label={`Map showing ${destination.name} and ${mappedProperties.length} nearby properties`}
      >
        {tiles.map((tile) => (
          <image
            key={`${tile.x}-${tile.y}`}
            href={tile.url}
            x={tile.x}
            y={tile.y}
            width="256"
            height="256"
          />
        ))}
        {mappedProperties.map((property) => (
          <g key={property.slug}>
            <title>
              {property.name} · {property.distanceKm === null
                ? "Nearby"
                : `${property.distanceKm.toFixed(2)} km away`}
            </title>
            <circle
              cx={property.x}
              cy={property.y}
              r="8"
              className="destination-map-property-pin"
            />
            <circle
              cx={property.x}
              cy={property.y}
              r="3"
              className="destination-map-property-pin-center"
            />
          </g>
        ))}
        <g>
          <title>{destination.name} · selected destination</title>
          <circle
            cx={mapWidth / 2}
            cy={mapHeight / 2}
            r="13"
            className="destination-map-place-halo"
          />
          <circle
            cx={mapWidth / 2}
            cy={mapHeight / 2}
            r="7"
            className="destination-map-place-pin"
          />
        </g>
      </svg>
      <div className="destination-map-legend">
        <span><i className="destination-map-legend-place" /> Destination</span>
        <span><i className="destination-map-legend-property" /> Nearby stay</span>
        <a
          href={`https://www.openstreetmap.org/?mlat=${destination.latitude}&mlon=${destination.longitude}#map=${zoom}/${destination.latitude}/${destination.longitude}`}
          target="_blank"
          rel="noreferrer"
        >
          View larger map
        </a>
        <small>Map data © OpenStreetMap contributors</small>
      </div>
      <p>Property pins show coordinate-verified listings in this result page.</p>
    </div>
  );
}

function getWorldPoint(latitude: number, longitude: number, zoom: number) {
  const tileCount = 2 ** zoom;
  const scale = tileCount * 256;
  const clampedLatitude = Math.max(-85.05112878, Math.min(85.05112878, latitude));
  const sin = Math.sin((clampedLatitude * Math.PI) / 180);

  return {
    x: ((longitude + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}
