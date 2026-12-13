import {
  ArrowRight,
  CalendarRange,
  Check,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { PropertyCard } from "@/components/property-card";
import { getFavouriteState } from "@/lib/favourites";
import { PgSearchForm } from "@/components/pg-search-form";
import type { ListingFilters } from "@/lib/listing-filters";
import { searchPublishedProperties } from "@/lib/properties";
import {
  getLifestyleSearchHref,
  lifestylePages,
  neighbourhoods,
} from "@/lib/discovery-content";

const faqs = [
  {
    question: "Does sending an enquiry confirm my booking?",
    answer:
      "No. An enquiry is a request to hear from the property representative. Your stay is only confirmed after the property reviews and approves it.",
  },
  {
    question: "Will I see live room availability here?",
    answer:
      "We will only describe availability when it has been confirmed by the property. A room type or photograph by itself is not a promise that a bed is available.",
  },
  {
    question: "Can I compare different room-sharing options?",
    answer:
      "Yes. As homes are added, room types, occupancy, rent and deposit will be shown separately so you can compare what matters to you.",
  },
  {
    question: "Are online payments available?",
    answer:
      "Not in this first release. The initial experience is for discovery and booking requests; never pay a property based on an unapproved enquiry.",
  },
];

const budgetShortcuts = [
  {
    label: "Under ₹10,000",
    note: "Set a lower monthly ceiling",
    minRent: undefined,
    maxRent: 10_000,
    level: 25,
  },
  {
    label: "₹10,000–₹15,000",
    note: "Explore a mid-range budget",
    minRent: 10_000,
    maxRent: 15_000,
    level: 50,
  },
  {
    label: "₹15,000–₹20,000",
    note: "See more room options",
    minRent: 15_000,
    maxRent: 20_000,
    level: 75,
  },
  {
    label: "₹20,000 and above",
    note: "Explore higher monthly budgets",
    minRent: 20_000,
    maxRent: undefined,
    level: 100,
  },
];

const popularCities = [
  {
    name: "Bengaluru",
    region: "Karnataka",
    image:
      "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=480&q=80",
  },
  {
    name: "Mumbai",
    region: "Maharashtra",
    image:
      "https://images.unsplash.com/photo-1595658658481-d53d3f999875?auto=format&fit=crop&w=480&q=80",
  },
  {
    name: "Hyderabad",
    region: "Telangana",
    image:
      "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=480&q=80",
  },
  {
    name: "Pune",
    region: "Maharashtra",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=480&q=80",
  },
  {
    name: "Chennai",
    region: "Tamil Nadu",
    image:
      "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=480&q=80",
  },
  {
    name: "Delhi",
    region: "Delhi NCR",
    image:
      "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=480&q=80",
  },
];

const roomShortcuts = [
  { label: "Private room", occupancy: "single", note: "Your own room" },
  { label: "Two sharing", occupancy: "double", note: "A room for two" },
  { label: "Three sharing", occupancy: "triple", note: "More room-mates" },
  { label: "Four sharing", occupancy: "four_sharing", note: "Shared, budget-first" },
];

const homeSearchShortcuts = [
  {
    label: "Co-living",
    href: getLifestyleSearchHref(lifestylePages["co-living"].searchFilters),
  },
  {
    label: "Men's PGs",
    href: getLifestyleSearchHref(lifestylePages.men.searchFilters),
  },
  {
    label: "Women's PGs",
    href: getLifestyleSearchHref(lifestylePages.women.searchFilters),
  },
  {
    label: "Students",
    href: getLifestyleSearchHref(lifestylePages.students.searchFilters),
  },
  {
    label: "Working professionals",
    href: getLifestyleSearchHref(
      lifestylePages["working-professionals"].searchFilters,
    ),
  },
  { label: "Under ₹10,000", href: "/pgs?city=Bengaluru&maxRent=10000" },
  { label: "Recently added", href: "/pgs?city=Bengaluru&sort=newest" },
];

export default function Home() {
  return (
    <main>
      <SiteHeader />

      <section className="booking-home-hero stitch-home-hero" id="top">
        <div className="booking-home-copy">
          <p className="eyebrow">
            <MapPin size={15} aria-hidden="true" />
            Bengaluru · Daily, weekly, monthly &amp; long-term stays
          </p>
          <h1>Flexible stays across Bengaluru, built for how you live.</h1>
          <p>
            Find PGs and co-living homes by area, room sharing and move-in
            dates. Compare the details before you send a request.
          </p>
          <div className="booking-home-proof">
            <span><CalendarRange size={17} /> Choose your stay dates</span>
            <span><Check size={17} /> Compare rent and deposits</span>
            <span><ShieldCheck size={17} /> Enquiries are not bookings</span>
          </div>
        </div>
        <div
          className="booking-home-visual"
          role="img"
          aria-label="Illustrative accommodation interior, not a listed property"
        >
          <div className="booking-home-visual-overlay" />
          <div className="booking-home-location">
            <span>ROOM TO SETTLE IN</span>
            <strong>Find a place for what comes next.</strong>
          </div>
          <span className="booking-home-photo-note">
            Illustrative photo · Not a property listing
          </span>
        </div>
      </section>

      <section className="booking-home-search-wrap" aria-label="Search PGs">
        <div className="booking-home-search">
          <PgSearchForm variant="hero" />
        </div>
      </section>

      <nav className="home-search-categories" aria-label="Popular PG searches">
        <span className="home-search-categories-label">Popular searches</span>
        <div>
          {homeSearchShortcuts.map((shortcut) => (
            <Link href={shortcut.href} key={shortcut.label}>
              {shortcut.label}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </nav>

      <section
        className="lifestyle-section section-wrap"
        aria-labelledby="lifestyle-heading"
      >
        <div className="lifestyle-section-heading">
          <div>
            <p className="eyebrow">FIND YOUR KIND OF STAY</p>
            <h2 id="lifestyle-heading">
              A place that fits<br /><em>your next chapter.</em>
            </h2>
          </div>
          <p>
            Start with what brings you to Bengaluru. Browse published homes
            marked for students or working professionals.
          </p>
        </div>
        <div className="lifestyle-grid">
          <Link
            className="lifestyle-card lifestyle-card-professionals"
            href={getLifestyleSearchHref(
              lifestylePages["working-professionals"].searchFilters,
            )}
          >
            <span
              className="lifestyle-card-image"
              role="img"
              aria-label="Illustrative shared workspace"
              style={{
                backgroundImage:
                  "url(\"https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85\")",
              }}
            />
            <span className="lifestyle-card-copy">
              <span>WORK &amp; LIVE</span>
              <strong>For working professionals</strong>
              <span>
                Explore homes tagged for your next work chapter
                <ArrowRight size={16} />
              </span>
            </span>
            <span className="lifestyle-photo-note">Illustrative photo</span>
          </Link>
          <Link
            className="lifestyle-card lifestyle-card-students"
            href={getLifestyleSearchHref(lifestylePages.students.searchFilters)}
          >
            <span
              className="lifestyle-card-image"
              role="img"
              aria-label="Illustrative university campus"
              style={{
                backgroundImage:
                  "url(\"https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=85\")",
              }}
            />
            <span className="lifestyle-card-copy">
              <span>STUDY &amp; STAY</span>
              <strong>For students</strong>
              <span>
                See homes tagged for student stays
                <ArrowRight size={16} />
              </span>
            </span>
            <span className="lifestyle-photo-note">Illustrative photo</span>
          </Link>
        </div>
      </section>

      <section className="home-listings section-wrap">
        <Suspense fallback={<HomeListingsLoading />}>
          <HomePropertyCollections />
        </Suspense>
      </section>

      <section className="city-section section-wrap" aria-labelledby="city-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SEARCH BY CITY</p>
            <h2 id="city-heading">Where are you<br /><em>headed next?</em></h2>
          </div>
          <p className="section-aside">
            Bengaluru is our first collection. City photos are illustrative;
            PG results appear as properties are published in each location.
          </p>
        </div>
        <div className="city-links">
          {popularCities.map((city) => (
            <Link
              href={`/pgs?city=${encodeURIComponent(city.name)}`}
              key={city.name}
            >
              <span
                className="city-image"
                style={{ backgroundImage: `url("${city.image}")` }}
                aria-hidden="true"
              />
              <span className="city-link-label">
                <span className="city-link-name">
                  {city.name}
                  <ArrowRight size={14} aria-hidden="true" />
                </span>
                <span className="city-link-region">{city.region}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="budget-discovery section-wrap" aria-labelledby="budget-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">START WITH YOUR MONTHLY BUDGET</p>
            <h2 id="budget-heading">Find a range that<br /><em>feels right.</em></h2>
          </div>
          <p className="section-aside">
            Choose a rent range to open matching PGs. Prices are monthly room
            rates; food, deposit and other charges may be separate.
          </p>
        </div>
        <div className="budget-shortcut-grid">
          {budgetShortcuts.map((budget) => {
            const params = new URLSearchParams({ city: "Bengaluru" });
            if (budget.minRent !== undefined) {
              params.set("minRent", String(budget.minRent));
            }
            if (budget.maxRent !== undefined) {
              params.set("maxRent", String(budget.maxRent));
            }

            return (
              <Link
                className="budget-shortcut"
                href={`/pgs?${params.toString()}`}
                key={budget.label}
              >
                <span className="budget-shortcut-top">
                  <span className="budget-shortcut-kicker">RENT RANGE</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </span>
                <span className="budget-shortcut-copy">
                  <strong>{budget.label}</strong>
                  <span>{budget.note}</span>
                </span>
                <span className="budget-range-meter" aria-hidden="true">
                  <span style={{ width: `${budget.level}%` }} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="room-discovery section-wrap" aria-labelledby="room-heading">
        <div className="room-discovery-heading">
          <div>
            <p className="eyebrow">CHOOSE HOW YOU WANT TO LIVE</p>
            <h2 id="room-heading">Room for one, or<br /><em>room to share.</em></h2>
          </div>
          <Link className="text-link" href="/pgs?city=Bengaluru">
            Browse all room types <ArrowRight size={16} />
          </Link>
        </div>
        <div className="room-shortcut-grid">
          {roomShortcuts.map((room, index) => (
            <Link
              className="room-shortcut"
              href={`/pgs?city=Bengaluru&occupancy=${room.occupancy}`}
              key={room.occupancy}
            >
              <span className="room-shortcut-index">0{index + 1}</span>
              <strong>{room.label}</strong>
              <span>{room.note}</span>
              <ArrowRight className="room-shortcut-arrow" size={17} aria-hidden="true" />
            </Link>
          ))}
        </div>
        <p className="room-discovery-note">
          Room options are separate from live bed availability. Confirm current
          availability and all charges with the property before deciding.
        </p>
      </section>

      <section className="neighbourhood-section section-wrap" id="neighbourhoods">
        <div className="section-heading">
          <div>
            <p className="eyebrow">POPULAR BENGALURU AREAS</p>
            <h2>Find a PG near<br /><em>your everyday.</em></h2>
          </div>
          <p className="section-aside">
            Search neighbourhoods that work for your commute, campus and
            routine. Bengaluru sample listings are marked clearly throughout.
          </p>
        </div>

        <div className="area-toolbar">
          <span className="area-count">6 BENGALURU NEIGHBOURHOODS</span>
          <span className="area-filter-note">
            Open an area to see matching PG listings.
          </span>
        </div>

        <div className="area-grid">
          {neighbourhoods.map((area, index) => (
            <Link
              className={`area-card area-card-${index + 1}`}
              href={`/pgs?city=Bengaluru&locality=${encodeURIComponent(area.name)}`}
              key={area.name}
            >
              <div
                className="area-image"
                role="img"
                aria-label="Illustrative neighbourhood photography, not a local property listing"
                style={{ backgroundImage: `url("${area.image}")` }}
              >
                <span className="area-number">0{index + 1}</span>
              </div>
              <h3>{area.name}</h3>
              <p>{area.note}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="approach-section section-wrap" id="approach">
        <div className="section-heading approach-heading">
          <div>
            <p className="eyebrow">A BETTER WAY TO BEGIN</p>
            <h2>Three steps.<br /><em>No crossed fingers.</em></h2>
          </div>
          <p className="section-aside">
            Finding a room is a big decision. The process should feel
            straightforward—and honest about what happens next.
          </p>
        </div>
        <div className="steps-grid">
          <article className="step-card">
            <span className="step-number">01</span>
            <h3>Find your area</h3>
            <p>Start with the neighbourhood, budget and room setup that work for you.</p>
          </article>
          <article className="step-card">
            <span className="step-number">02</span>
            <h3>Compare the details</h3>
            <p>Understand rent, deposit, occupancy and what is included before you ask.</p>
          </article>
          <article className="step-card">
            <span className="step-number">03</span>
            <h3>Send a request</h3>
            <p>The property reviews your enquiry. It is not a confirmed booking until approved.</p>
          </article>
        </div>
      </section>

      <section className="faq-section section-wrap" id="faq">
        <div className="faq-intro">
          <p className="eyebrow">GOOD QUESTIONS, STRAIGHT ANSWERS</p>
          <h2>Before you<br /><em>settle in.</em></h2>
          <p>We believe the details matter. Here&apos;s what to know about how this works.</p>
        </div>
        <div className="faq-list">
          {faqs.map((faq) => (
            <details className="faq-item" key={faq.question}>
              <summary>{faq.question}<span aria-hidden="true">+</span></summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="owner-banner" id="owners">
        <div>
          <p className="eyebrow">FOR PG OWNERS</p>
          <h2>Good homes deserve<br /><em>to be found.</em></h2>
        </div>
        <div className="owner-copy">
          <p>
            We&apos;re shaping a more thoughtful way to present PG homes. Owner
            partnerships will open as the first Bengaluru collection takes shape.
          </p>
          <span className="coming-soon"><span /> OWNER PARTNERSHIPS — COMING SOON</span>
          <Link className="owner-details-link" href="/owners">
            See owner partnership details <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

async function HomePropertyCollections() {
  await connection();
  const moveInDate = new Date().toISOString().slice(0, 10);
  const baseFilters: ListingFilters = {
    city: "Bengaluru",
    page: 1,
    sort: "relevance",
    amenities: [],
  };
  const [featuredResults, readyResults, newestResults] = await Promise.all([
    searchPublishedProperties(baseFilters),
    searchPublishedProperties({ ...baseFilters, moveInDate }),
    searchPublishedProperties({ ...baseFilters, sort: "newest" }),
  ]);
  const featuredItems = featuredResults.items
    .filter((property) => !property.isDemo && property.featuredRank !== null)
    .slice(0, 3);
  const featuredIds = new Set(featuredItems.map((property) => property.id));
  const availableItems = readyResults.items
    .filter(
      (property) =>
        !property.isDemo &&
        property.hasFreshVerifiedAvailability &&
        !featuredIds.has(property.id),
    )
    .slice(0, 3);
  const readyIds = new Set(availableItems.map((property) => property.id));
  const newestItems = newestResults.items
    .filter(
      (property) =>
        !featuredIds.has(property.id) && !readyIds.has(property.id),
    )
    .slice(0, 3);

  if (newestResults.items.length === 0) {
    return (
      <div className="home-listings-empty" role="status">
        <p className="eyebrow">NO PUBLISHED HOMES YET</p>
        <p>As soon as verified homes are published for Bengaluru, you&apos;ll find them here.</p>
      </div>
    );
  }

  const favouriteIds = [
    ...featuredItems,
    ...availableItems,
    ...newestItems,
  ]
    .filter((property) => !property.isDemo)
    .map((property) => property.id);
  const favouriteState = await getFavouriteState(favouriteIds);

  const cardFavouriteState = (propertyId: string) => ({
    authReady: favouriteState.authReady,
    isAuthenticated: favouriteState.isAuthenticated,
    isFavourite: favouriteState.favouriteIds.has(propertyId),
  });

  return (
    <>
      {featuredItems.length > 0 && (
        <div className="home-listing-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">FEATURED BENGALURU HOMES</p>
              <h2>Standout stays,<br /><em>clearly presented.</em></h2>
            </div>
            <Link className="text-link" href="/pgs?city=Bengaluru">
              Explore all homes <ArrowRight size={16} />
            </Link>
          </div>
          <div className="property-grid home-property-grid">
            {featuredItems.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                favouriteState={cardFavouriteState(property.id)}
              />
            ))}
          </div>
        </div>
      )}
      {availableItems.length > 0 && (
        <div className="home-listing-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">RECENTLY VERIFIED AVAILABILITY</p>
              <h2>Ready to move,<br /><em>when confirmed.</em></h2>
            </div>
            <Link
              className="text-link"
              href={`/pgs?city=Bengaluru&moveInDate=${moveInDate}`}
            >
              See available matches <ArrowRight size={16} />
            </Link>
          </div>
          <p className="ready-to-move-note">
            These properties have a recent availability update. Confirm your
            dates directly with the property before making plans.
          </p>
          <div className="property-grid home-property-grid">
            {availableItems.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                stayDates={{ moveInDate }}
                favouriteState={cardFavouriteState(property.id)}
              />
            ))}
          </div>
        </div>
      )}
      {newestItems.length > 0 && (
        <div className="home-listing-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                {newestResults.isDemo
                  ? "SAMPLE LISTINGS · NOT REAL"
                  : "RECENTLY ADDED PGs"}
              </p>
              <h2>
                {newestResults.isDemo
                  ? <>See a PG profile<br /><em>in full detail.</em></>
                  : <>New options as<br /><em>they come online.</em></>}
              </h2>
            </div>
            <Link className="text-link" href="/pgs?city=Bengaluru">
              Explore all homes <ArrowRight size={16} />
            </Link>
          </div>
          <div className="property-grid home-property-grid">
            {newestItems.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                favouriteState={cardFavouriteState(property.id)}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function HomeListingsLoading() {
  return (
    <div className="home-listings-empty" role="status">
      <span className="loading-dot" />
      <p>Loading published homes…</p>
    </div>
  );
}
