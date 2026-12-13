"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, Check, CircleHelp } from "lucide-react";
import Link from "next/link";

const formats = [
  {
    id: "pg",
    title: "Paying Guest (PG)",
    description: "Published PG listings",
    image: "/images/stitch-current/students.jpg",
    available: true,
    href: "/pgs?city=Bengaluru",
    details:
      "Compare published room options, monthly rent, deposits and property details. Confirm current availability and terms with the property.",
  },
  {
    id: "co-living",
    title: "Co-living Spaces",
    description: "Published co-living listings",
    image: "/images/stitch-current/professionals.jpg",
    available: true,
    href: "/pgs?city=Bengaluru&gender=co_living",
    details:
      "Explore published co-living properties and review the room and amenity details supplied by each property.",
  },
  {
    id: "hostels",
    title: "Hostels",
    description: "Not searchable yet",
    image: "/images/stitch-current/hostel.jpg",
    available: false,
    details:
      "Hostel and pod inventory is not currently searchable. We do not show illustrative availability as live listings.",
  },
  {
    id: "serviced-apartments",
    title: "Serviced Apartments",
    description: "Not searchable yet",
    image: "/images/stitch-current/serviced-suite.jpg",
    available: false,
    details:
      "Serviced apartments are not currently searchable. Check back when verified properties are available.",
  },
  {
    id: "guest-houses",
    title: "Guest Houses",
    description: "Not searchable yet",
    image: "/images/stitch-current/relocation.jpg",
    available: false,
    details:
      "Guest houses are not currently searchable. Check back when verified properties are available.",
  },
] as const;

export function HomeStayFormatComparison() {
  const [selectedId, setSelectedId] =
    useState<(typeof formats)[number]["id"]>("pg");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = formats.findIndex((format) => format.id === selectedId);
  const selected = formats[selectedIndex];

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const direction =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!direction) return;

    event.preventDefault();
    const nextIndex =
      (selectedIndex + direction + formats.length) % formats.length;
    setSelectedId(formats[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <>
      <div className="stitch-format-comparison">
        <div
          aria-label="Accommodation formats"
          className="stitch-format-options"
          role="tablist"
        >
          {formats.map((format, index) => (
            <button
              aria-controls="stitch-format-details"
              aria-selected={selectedId === format.id}
              className={`stitch-format-option${selectedId === format.id ? " is-selected" : ""}`}
              id={`stitch-format-tab-${format.id}`}
              key={format.id}
              onClick={() => setSelectedId(format.id)}
              onKeyDown={handleKeyDown}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              role="tab"
              tabIndex={selectedId === format.id ? 0 : -1}
              type="button"
            >
              <span className="stitch-format-index">0{index + 1}</span>
              <span className="stitch-format-option-copy">
                <strong>{format.title}</strong>
                <small>{format.description}</small>
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          ))}
        </div>

        <div
          aria-labelledby={`stitch-format-tab-${selected.id}`}
          className="stitch-format-details"
          id="stitch-format-details"
          role="tabpanel"
          tabIndex={0}
        >
          <p className="stitch-eyebrow">
            {selected.available ? "CURRENTLY SEARCHABLE" : "COMING LATER"}
          </p>
          <h3>{selected.title}</h3>
          <p className="stitch-format-description">{selected.details}</p>
          <div className="stitch-format-facts">
            <div>
              <span>Rent &amp; deposit</span>
              <strong>As listed by the property</strong>
            </div>
            <div>
              <span>Stay duration</span>
              <strong>Confirm with the property</strong>
            </div>
            <div>
              <span>Availability</span>
              <strong>Requires confirmation</strong>
            </div>
          </div>
          {selected.available ? (
            <Link className="stitch-primary-button" href={selected.href}>
              Explore {selected.id === "pg" ? "PG stays" : "co-living stays"}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <p className="stitch-format-unavailable">
              <CircleHelp size={16} aria-hidden="true" />
              This stay type is not searchable yet.
            </p>
          )}
          <ul className="stitch-format-assurances">
            <li><Check size={15} aria-hidden="true" /> Property-supplied listing details</li>
            <li><Check size={15} aria-hidden="true" /> No booking is confirmed until the property approves</li>
          </ul>
        </div>
      </div>

      <div className="stitch-format-mobile-grid">
        {formats.map((format) => {
          const content = (
            <>
              <div
                aria-label={`Illustrative ${format.title.toLowerCase()} photography`}
                className="stitch-type-image"
                role="img"
                style={{ backgroundImage: `url("${format.image}")` }}
              />
              <div className="stitch-type-card-copy">
                <h3>{format.title}</h3>
                <p>{format.description}</p>
                {format.available ? (
                  <span className="stitch-card-link">
                    Explore <ArrowRight size={15} aria-hidden="true" />
                  </span>
                ) : (
                  <span className="stitch-type-status">Not searchable yet</span>
                )}
              </div>
            </>
          );

          return format.available ? (
            <Link
              className="stitch-type-card"
              href={format.href}
              key={format.id}
            >
              {content}
            </Link>
          ) : (
            <article
              className="stitch-type-card is-unavailable"
              key={format.id}
            >
              {content}
            </article>
          );
        })}
      </div>
    </>
  );
}
