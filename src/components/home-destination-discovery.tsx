"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";

const categories = [
  "IT Parks",
  "Universities",
  "Metro Stations",
  "Business Districts",
] as const;

const hubs = [
  { category: "IT Parks", title: "Ecospace & Embassy TechVillage", area: "Bellandur & HSR Layout", localities: ["Bellandur", "HSR Layout"] },
  { category: "IT Parks", title: "ITPL & EPIP Zone", area: "Whitefield", localities: ["Whitefield"] },
  { category: "IT Parks", title: "Manyata Tech Park", area: "Nagawara & Hebbal", localities: ["Hebbal"] },
  { category: "IT Parks", title: "Bagmane Tech Park", area: "C. V. Raman Nagar & Indiranagar", localities: ["Indiranagar"] },
  { category: "Universities", title: "Christ University", area: "Koramangala & Bannerghatta Road", localities: ["Koramangala"] },
  { category: "Universities", title: "IIM Bangalore", area: "Bannerghatta Road & JP Nagar", localities: ["JP Nagar"] },
  { category: "Universities", title: "Jain University", area: "Jayanagar & Basavanagudi", localities: ["Jayanagar"] },
  { category: "Universities", title: "IISc & MS Ramaiah", area: "Mathikere & Yeshwanthpur", localities: ["Yeshwanthpur"] },
  { category: "Metro Stations", title: "Indiranagar Metro", area: "Indiranagar & Domlur", localities: ["Indiranagar"] },
  { category: "Metro Stations", title: "Jayanagar Metro", area: "Jayanagar & BTM Layout", localities: ["Jayanagar", "BTM Layout"] },
  { category: "Metro Stations", title: "Pattandur Agrahara", area: "Whitefield", localities: ["Whitefield"] },
  { category: "Metro Stations", title: "MG Road & Cubbon Park", area: "Central Bengaluru", localities: ["MG Road"] },
  { category: "Business Districts", title: "HSR 27th Main", area: "HSR Layout & Bellandur", localities: ["HSR Layout", "Bellandur"] },
  { category: "Business Districts", title: "MG Road & Lavelle Road", area: "Central Bengaluru", localities: ["MG Road"] },
  { category: "Business Districts", title: "Indiranagar 100 Feet Road", area: "Indiranagar & Domlur", localities: ["Indiranagar"] },
  { category: "Business Districts", title: "Koramangala 4th Block", area: "Koramangala", localities: ["Koramangala"] },
] as const;

const mobileHubs = [
  {
    category: "IT Parks",
    title: "ITPL, Ecospace & Manyata",
    description:
      "Whitefield, Bellandur & Hebbal corridors · Commute distances aren't verified.",
    image: "/images/stitch-current/whitefield.jpg",
    imageAlt: "Illustrative Bengaluru technology district",
    localities: ["Whitefield", "Bellandur", "Hebbal"],
  },
  {
    category: "Universities",
    title: "Christ Univ, IIM-B & Jain",
    description:
      "Koramangala, Jayanagar & Bannerghatta · Commute distances aren't verified.",
    image: "/images/stitch-current/koramangala.jpg",
    imageAlt: "Illustrative Bengaluru campus neighbourhood",
    localities: ["Koramangala", "Jayanagar", "JP Nagar"],
  },
  {
    category: "Metro Stations",
    title: "Purple & Green Line Metro",
    description:
      "Indiranagar, Jayanagar & Whitefield · Station distances aren't verified.",
    image: "/images/stitch-current/indiranagar.jpg",
    imageAlt: "Illustrative Bengaluru metro neighbourhood",
    localities: ["Indiranagar", "Jayanagar", "Whitefield"],
  },
  {
    category: "Business Districts",
    title: "HSR 27th Main & CBD",
    description:
      "HSR Layout, Bellandur & MG Road · Travel times aren't verified.",
    image: "/images/stitch-current/hsr-layout.jpg",
    imageAlt: "Illustrative HSR Layout neighbourhood",
    localities: ["HSR Layout", "Bellandur", "MG Road"],
  },
] as const;

function localityHref(locality: string) {
  return `/pgs?city=Bengaluru&locality=${encodeURIComponent(locality)}`;
}

export function HomeDestinationDiscovery() {
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof categories)[number]>(categories[0]);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = categories.indexOf(selectedCategory);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const direction =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!direction) return;

    event.preventDefault();
    const nextIndex =
      (selectedIndex + direction + categories.length) % categories.length;
    setSelectedCategory(categories[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <>
      <div
        aria-label="Bengaluru destination categories"
        className="stitch-hub-tabs"
        role="tablist"
      >
        {categories.map((category, index) => (
          <button
            aria-controls="stitch-hub-panel"
            aria-selected={selectedCategory === category}
            className={selectedCategory === category ? "is-selected" : ""}
            id={`stitch-hub-tab-${index}`}
            key={category}
            onClick={() => setSelectedCategory(category)}
            onKeyDown={handleKeyDown}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            role="tab"
            tabIndex={selectedCategory === category ? 0 : -1}
            type="button"
          >
            {category}
          </button>
        ))}
      </div>

      <div
        aria-labelledby={`stitch-hub-tab-${selectedIndex}`}
        className="stitch-hub-grid"
        id="stitch-hub-panel"
        role="tabpanel"
        tabIndex={0}
      >
        {hubs
          .filter((hub) => hub.category === selectedCategory)
          .map((hub) => (
            <article className="stitch-hub-card" key={hub.title}>
              <span className="stitch-nearby-category">{hub.category}</span>
              <h3>{hub.title}</h3>
              <p>{hub.area}</p>
              <span className="stitch-hub-disclosure">
                Search these localities. Commute distance is not verified.
              </span>
              <div className="stitch-nearby-links">
                {hub.localities.map((locality) => (
                  <Link href={localityHref(locality)} key={locality}>
                    {locality}
                  </Link>
                ))}
              </div>
            </article>
          ))}
      </div>

      <div className="stitch-mobile-hub-heading">
        <span>All Bengaluru hubs</span>
        <Link href="/locations">
          Browse localities <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <div className="stitch-mobile-hub-grid">
        {mobileHubs.map((hub) => (
          <Link
            aria-label={`View stays near ${hub.category.toLowerCase()}`}
            className="stitch-nearby-card"
            href={localityHref(hub.localities[0])}
            key={hub.category}
          >
            <div
              aria-label={hub.imageAlt}
              className="stitch-nearby-image"
              role="img"
              style={{ backgroundImage: `url("${hub.image}")` }}
            >
              <span className="stitch-nearby-category">{hub.category}</span>
            </div>
            <div className="stitch-nearby-copy">
              <h3>{hub.title}</h3>
              <p>{hub.description}</p>
              <span className="stitch-nearby-card-link">
                View stays near {hub.category.toLowerCase()}
                <ArrowRight size={15} aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
