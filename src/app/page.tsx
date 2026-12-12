import {
  ArrowRight,
  BedDouble,
  Check,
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
import { DemoListingNotice } from "@/components/demo-listing-notice";
import type { ListingFilters } from "@/lib/listing-filters";
import { searchPublishedProperties } from "@/lib/properties";

const neighbourhoods = [
  {
    name: "Indiranagar",
    note: "Independent cafés, metro links and lively side streets.",
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Koramangala",
    note: "A social, energetic pocket with plenty happening close by.",
    image:
      "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "HSR Layout",
    note: "Planned blocks, local parks and an easy everyday rhythm.",
    image:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Jayanagar",
    note: "Tree-lined avenues and established neighbourhood markets.",
    image:
      "https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Whitefield",
    note: "A growing east-side hub with room to make your own.",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "BTM Layout",
    note: "Well-connected, lively and close to south Bengaluru essentials.",
    image:
      "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=900&q=85",
  },
];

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
  },
  {
    label: "₹10,000–₹15,000",
    note: "Explore a mid-range budget",
    minRent: 10_000,
    maxRent: 15_000,
  },
  {
    label: "₹15,000–₹20,000",
    note: "See more room options",
    minRent: 15_000,
    maxRent: 20_000,
  },
  {
    label: "₹20,000 and above",
    note: "Explore higher monthly budgets",
    minRent: 20_000,
    maxRent: undefined,
  },
];

const roomShortcuts = [
  { label: "Private room", occupancy: "single", note: "Your own room" },
  { label: "Two sharing", occupancy: "double", note: "A room for two" },
  { label: "Three sharing", occupancy: "triple", note: "More room-mates" },
  { label: "Four sharing", occupancy: "four_sharing", note: "Shared, budget-first" },
];

export default function Home() {
  return (
    <main>
      <SiteHeader />

      <section className="hero travel-hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span /> Find your next home in Bengaluru</p>
          <h1>
            PG stays,
            <br />
            made <em>simple.</em>
          </h1>
          <p className="hero-description">
            Compare property details, room options and monthly rent.
            Start with the area and move-in date that work for you.
          </p>
        </div>
        <PgSearchForm variant="hero" />
        <div
          className="hero-image"
          role="img"
          aria-label="Illustrative sunlit living room, not an available PG property"
        >
          <div className="hero-image-wash" />
          <div className="image-caption">
            <span className="caption-dot" />
            <span>ILLUSTRATIVE PHOTOGRAPHY · BENGALURU</span>
          </div>
          <div className="hero-image-note">
            <span>FIND A ROOM THAT FITS</span>
            <p>Good options.<br />Clear details.</p>
          </div>
        </div>
        <span className="hero-side-note">BENGALURU · INDIA</span>
      </section>

      <section className="intro-strip" aria-label="Our promise">
        <p>Find your fit. <span>Know what happens next.</span></p>
        <div className="intro-stats">
          <span><Check size={15} /> Clear monthly pricing</span>
          <span><Check size={15} /> Enquiries are not bookings</span>
        </div>
      </section>

      <section className="city-section section-wrap" aria-labelledby="city-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SEARCH BY CITY</p>
            <h2 id="city-heading">Where are you<br /><em>headed next?</em></h2>
          </div>
          <p className="section-aside">
            Bengaluru is our first collection. Search other Indian cities too;
            real results appear when properties are published there.
          </p>
        </div>
        <div className="city-links">
          {["Bengaluru", "Mumbai", "Hyderabad", "Pune", "Chennai", "Delhi"].map((city) => (
            <Link href={`/pgs?city=${encodeURIComponent(city)}`} key={city}>
              <span>{city}</span>
              <ArrowRight size={16} />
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
          {budgetShortcuts.map((budget, index) => {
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
                <span className="shortcut-index">0{index + 1}</span>
                <span className="budget-shortcut-copy">
                  <strong>{budget.label}</strong>
                  <span>{budget.note}</span>
                </span>
                <ArrowRight size={18} aria-hidden="true" />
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

      <section className="living-section" id="living">
        <div className="living-image" role="img" aria-label="Illustrative shared dining space, not a listed PG property">
          <span>ROOM TO LIVE, NOT JUST SLEEP.</span>
        </div>
        <div className="living-copy">
          <p className="eyebrow">MADE FOR REAL LIFE</p>
          <h2>A good stay<br />makes space for <em>you.</em></h2>
          <p>
            First job, new campus, fresh start. The right PG should fit the
            shape of your life—not the other way around.
          </p>
          <div className="living-points">
            <div><BedDouble size={19} /><span>Room options that are easy to compare</span></div>
            <div><ShieldCheck size={19} /><span>Property details, clearly presented</span></div>
          </div>
          <a className="text-link" href="#approach">
            How we make it clearer <ArrowRight size={16} />
          </a>
        </div>
      </section>

      <section className="audience-section section-wrap">
        <div className="section-heading">
          <div>
            <p className="eyebrow">START WITH WHAT BRINGS YOU HERE</p>
            <h2>A stay that fits<br /><em>your next chapter.</em></h2>
          </div>
          <p className="section-aside">
            Your everyday needs are different. Tell us a little about your
            search to narrow in on homes published for your kind of stay.
          </p>
        </div>
        <div className="audience-links">
          <Link href="/pgs?city=Bengaluru&audience=student">
            <span>01 / STUDY & STAY</span>
            <strong>For students</strong>
            <span className="audience-link-arrow"><ArrowRight size={19} /></span>
          </Link>
          <Link href="/pgs?city=Bengaluru&audience=working_professional">
            <span>02 / WORK & LIVE</span>
            <strong>For working professionals</strong>
            <span className="audience-link-arrow"><ArrowRight size={19} /></span>
          </Link>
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

      <section className="home-listings section-wrap">
        <Suspense fallback={<HomeListingsLoading />}>
          <HomeListings />
        </Suspense>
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
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

async function HomeListings() {
  await connection();
  const filters: ListingFilters = {
    city: "Bengaluru",
    page: 1,
    sort: "newest",
    amenities: [],
  };
  const { items, isDemo } = await searchPublishedProperties(filters);

  if (items.length === 0) {
    return (
      <div className="home-listings-empty" role="status">
        <p className="eyebrow">NO PUBLISHED HOMES YET</p>
        <p>As soon as verified homes are published for Bengaluru, you&apos;ll find them here.</p>
      </div>
    );
  }

  const visibleItems = items.slice(0, 3);
  const favouriteState = await getFavouriteState(
    visibleItems.filter((property) => !property.isDemo).map((property) => property.id),
  );

  return (
    <>
      <div className="section-heading">
        <div>
          <p className="eyebrow">
            {isDemo ? "SAMPLE LISTINGS · NOT REAL" : "RECENTLY ADDED PGs"}
          </p>
          <h2>
            {isDemo
              ? <>See a PG profile<br /><em>in full detail.</em></>
              : <>New options as<br /><em>they come online.</em></>}
          </h2>
        </div>
        <Link className="text-link" href="/pgs?city=Bengaluru">
          Explore all homes <ArrowRight size={16} />
        </Link>
      </div>
      {isDemo && <DemoListingNotice />}
      <div className="property-grid home-property-grid">
        {visibleItems.map((property) => (
          <PropertyCard
            key={property.id}
            property={property}
            favouriteState={{
              authReady: favouriteState.authReady,
              isAuthenticated: favouriteState.isAuthenticated,
              isFavourite: favouriteState.favouriteIds.has(property.id),
            }}
          />
        ))}
      </div>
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
