"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PropertyCard } from "@/components/property-card";

export type HomePropertyItem = {
  property: Parameters<typeof PropertyCard>[0]["property"];
  favouriteState: Parameters<typeof PropertyCard>[0]["favouriteState"];
};

type CollectionKey = "featured" | "ready" | "budget" | "recent";

const collectionTabs: Array<{ key: CollectionKey; label: string }> = [
  { key: "featured", label: "Featured" },
  { key: "ready", label: "Ready to Move In" },
  { key: "budget", label: "Budget-friendly" },
  { key: "recent", label: "Recently Added" },
];

export function HomePropertyTabs({
  collections,
}: {
  collections: Record<CollectionKey, HomePropertyItem[]>;
}) {
  const [selected, setSelected] = useState<CollectionKey>("featured");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = collectionTabs.findIndex((tab) => tab.key === selected);

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const direction =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!direction) return;

    event.preventDefault();
    const nextIndex =
      (selectedIndex + direction + collectionTabs.length) %
      collectionTabs.length;
    const nextTab = collectionTabs[nextIndex];
    setSelected(nextTab.key);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <>
      <div className="stitch-collection-tabs" role="tablist" aria-label="Property collections">
        {collectionTabs.map((tab, index) => (
          <button
            aria-controls="stitch-popular-stays-panel"
            aria-selected={selected === tab.key}
            className={selected === tab.key ? "is-selected" : ""}
            id={`stitch-collection-tab-${tab.key}`}
            key={tab.key}
            onClick={() => setSelected(tab.key)}
            onKeyDown={handleTabKeyDown}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            role="tab"
            tabIndex={selected === tab.key ? 0 : -1}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        aria-labelledby={`stitch-collection-tab-${selected}`}
        className="stitch-property-grid"
        id="stitch-popular-stays-panel"
        role="tabpanel"
        tabIndex={0}
      >
        {collections[selected].length > 0 ? (
          collections[selected].map((item) => (
            <PropertyCard
              favouriteState={item.favouriteState}
              key={item.property.id}
              property={item.property}
            />
          ))
        ) : (
          <p className="stitch-empty-message">
            No published stays are available in this collection yet.
          </p>
        )}
      </div>
      <div className="stitch-popular-disclosure">
        <p>
          Confirm rent, stay terms and room availability with the property.
        </p>
        <Link href="/pgs?city=Bengaluru">
          View all Bengaluru stays <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </>
  );
}
