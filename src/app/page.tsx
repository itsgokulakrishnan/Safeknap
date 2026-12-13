import { cache, Suspense } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  Check,
  Handshake,
  MapPin,
  Receipt,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { HomePropertyTabs, type HomePropertyItem } from "@/components/home-property-tabs";
import { PropertyCard } from "@/components/property-card";
import { PgSearchForm } from "@/components/pg-search-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getFavouriteState } from "@/lib/favourites";
import {
  getLifestyleSearchHref,
  lifestylePages,
} from "@/lib/discovery-content";
import type { ListingFilters, StayMode } from "@/lib/listing-filters";
import { searchPublishedProperties } from "@/lib/properties";

const stitchImages = {
  hero: "/images/stitch-current/hero.jpg",
  professionals: "/images/stitch-current/professionals.jpg",
  students: "/images/stitch-current/students.jpg",
  relocation: "/images/stitch-current/relocation.jpg",
  shortStay: "/images/stitch-current/hostel.jpg",
  privateStudio: "/images/stitch-current/private-studio.jpg",
  servicedApartment: "/images/stitch-current/serviced-suite.jpg",
  guestHouse: "/images/stitch-current/relocation.jpg",
  indiranagar: "/images/stitch-current/indiranagar.jpg",
  koramangala: "/images/stitch-current/koramangala.jpg",
  hsrLayout: "/images/stitch-current/hsr-layout.jpg",
  whitefield: "/images/stitch-current/whitefield.jpg",
} as const;

const lifestyleCards = [
  {
    title: "Working Professionals",
    category: "Work & commute",
    description:
      "Browse stays tagged for working professionals, then compare the details listed by each property.",
    href: getLifestyleSearchHref(
      lifestylePages["working-professionals"].searchFilters,
    ),
    image: stitchImages.professionals,
    imageAlt: "Illustrative co-living workspace in Bengaluru",
  },
  {
    title: "Students",
    category: "Campus life",
    description:
      "Explore student-tagged stays and compare room, food, and deposit details.",
    href: getLifestyleSearchHref(lifestylePages.students.searchFilters),
    image: stitchImages.students,
    imageAlt: "Illustrative student accommodation in Bengaluru",
  },
  {
    title: "New to Bengaluru",
    category: "Easy relocation",
    description:
      "Start with published Bengaluru listings and confirm move-in details directly.",
    href: "/pgs?city=Bengaluru",
    image: stitchImages.relocation,
    imageAlt: "Illustrative shared residence in Bengaluru",
  },
  {
    title: "Short-term Visitors",
    category: "Daily & weekly",
    description:
      "Set your intended dates, then confirm stay length and availability with the property.",
    href: "/pgs?city=Bengaluru&stayMode=daily",
    image: stitchImages.shortStay,
    imageAlt: "Illustrative short-stay accommodation in Bengaluru",
  },
] as const;

const quickSearches = [
  {
    label: "Co-living",
    href: getLifestyleSearchHref(lifestylePages["co-living"].searchFilters),
  },
  { label: "Boys PG", href: "/pgs?city=Bengaluru&gender=men_only" },
  { label: "Girls PG", href: "/pgs?city=Bengaluru&gender=women_only" },
  {
    label: "Professionals",
    href: getLifestyleSearchHref(
      lifestylePages["working-professionals"].searchFilters,
    ),
  },
  {
    label: "Students",
    href: getLifestyleSearchHref(lifestylePages.students.searchFilters),
  },
  { label: "Budget Stays", href: "/pgs?city=Bengaluru&maxRent=15000" },
  {
    label: "Ready to Move",
    href: `/pgs?city=Bengaluru&moveInDate=${new Date().toISOString().slice(0, 10)}`,
  },
  { label: "Hostels", href: undefined },
] as const;

const accommodationTypes = [
  {
    title: "Paying Guest (PG)",
    description: "Search published PG listings",
    image: stitchImages.students,
    href: "/pgs?city=Bengaluru",
  },
  {
    title: "Hostels",
    description: "Not yet searchable in Safeknap",
    image: stitchImages.shortStay,
    href: undefined,
  },
  {
    title: "Co-living Spaces",
    description: "Search co-living listings",
    image: stitchImages.professionals,
    href: getLifestyleSearchHref(lifestylePages["co-living"].searchFilters),
  },
  {
    title: "Serviced Apartments",
    description: "Not yet searchable in Safeknap",
    image: stitchImages.servicedApartment,
    href: undefined,
  },
  {
    title: "Guest Houses",
    description: "Not yet searchable in Safeknap",
    image: stitchImages.guestHouse,
    href: undefined,
  },
] as const;

const stayDurations: Array<{
  mode: StayMode;
  title: string;
  detail: string;
  image: string;
}> = [
  {
    mode: "daily",
    title: "Daily stays",
    detail: "Choose dates for a short visit",
    image: stitchImages.shortStay,
  },
  {
    mode: "weekly",
    title: "Weekly stays",
    detail: "Set your intended weekly dates",
    image: stitchImages.professionals,
  },
  {
    mode: "monthly",
    title: "Monthly stays",
    detail: "Compare published monthly rent",
    image: stitchImages.privateStudio,
  },
  {
    mode: "long_term",
    title: "Long-term stays",
    detail: "Confirm the accepted term with each property",
    image: stitchImages.guestHouse,
  },
];

const budgets = [
  {
    title: "Under ₹10,000 / mo",
    note: "Search monthly rents below ₹10,000.",
    minRent: undefined,
    maxRent: 10_000,
  },
  {
    title: "₹10,000 – ₹15,000 / mo",
    note: "Search published monthly rents in this range.",
    minRent: 10_000,
    maxRent: 15_000,
  },
  {
    title: "₹15,000 – ₹22,000 / mo",
    note: "Search published monthly rents in this range.",
    minRent: 15_000,
    maxRent: 22_000,
  },
  {
    title: "₹22,000+ / mo",
    note: "Search monthly rents from ₹22,000.",
    minRent: 22_000,
    maxRent: undefined,
  },
];

const featuredLocalities = [
  { name: "Indiranagar", image: stitchImages.indiranagar },
  { name: "Koramangala", image: stitchImages.koramangala },
  { name: "HSR Layout", image: stitchImages.hsrLayout },
  { name: "Whitefield", image: stitchImages.whitefield },
] as const;

const additionalLocalities = [
  { name: "Bellandur" },
  { name: "BTM Layout" },
  { name: "Electronic City" },
  { name: "Jayanagar" },
] as const;

const localityHubs = [
  { label: "Manyata Tech Park · Hebbal", locality: "Hebbal" },
  { label: "Ecospace & ITPL · Whitefield", locality: "Whitefield" },
  { label: "Christ Univ & IIM-B · Koramangala", locality: "Koramangala" },
  { label: "Purple & Green Metro · Indiranagar", locality: "Indiranagar" },
] as const;

const destinationHubs = [
  {
    id: "it-parks",
    title: "ITPL, Ecospace & Manyata",
    description:
      "Browse listings in Whitefield and Bellandur. Exact distances to these hubs aren't available.",
    localities: ["Whitefield", "Bellandur"],
    image: stitchImages.whitefield,
    imageAlt: "Illustrative technology campus in Bengaluru",
  },
  {
    id: "universities",
    title: "Christ Univ, IIM-B & Jain",
    description:
      "Browse listings in Koramangala and Jayanagar. Confirm your commute independently.",
    localities: ["Koramangala", "Jayanagar"],
    image: stitchImages.koramangala,
    imageAlt: "Illustrative campus neighbourhood in Bengaluru",
  },
  {
    id: "metro",
    title: "Purple & Green Line Metro",
    description:
      "Browse listings in Indiranagar and Jayanagar. Station distances aren't verified.",
    localities: ["Indiranagar", "Jayanagar"],
    image: stitchImages.indiranagar,
    imageAlt: "Illustrative Bengaluru streetscape",
  },
  {
    id: "business-districts",
    title: "HSR 27th Main & CBD",
    description:
      "Browse listings in HSR Layout and Bellandur. Confirm travel times independently.",
    localities: ["HSR Layout", "Bellandur"],
    image: stitchImages.hsrLayout,
    imageAlt: "Illustrative HSR Layout neighbourhood",
  },
] as const;

const howItWorks = [
  {
    title: "Choose stay duration & locality",
    description:
      "Filter published Bengaluru listings by area and intended dates.",
    icon: CalendarRange,
  },
  {
    title: "Send a booking request",
    description:
      "Review the property's listed rent, deposit, and rules before enquiring.",
    icon: ArrowUpRight,
  },
  {
    title: "Confirm with host & move in",
    description:
      "An enquiry isn't a confirmed booking. Confirm availability and terms with the property.",
    icon: Check,
  },
] as const;

const faqs = [
  {
    question: "Is a booking request on SAFekNAP an instant confirmed reservation?",
    answer:
      "No. A booking request is an enquiry to the property. Your stay is only confirmed after the property reviews and approves it.",
  },
  {
    question: "Can I book a PG or co-living room for just a few days or weeks?",
    answer:
      "The daily and weekly controls set your intended dates. Current listings show monthly rent, so confirm the accepted stay length, price, and availability directly with the property.",
  },
  {
    question: "Are security deposits and food charges shown upfront?",
    answer:
      "Property pages show the rent, deposit, and food details supplied for each listing. Confirm all charges and terms with the property before making plans.",
  },
];

function localitySearchHref(locality: string) {
  return `/pgs?city=Bengaluru&locality=${encodeURIComponent(locality)}`;
}

export default function Home() {
  return (
    <div className="stitch-home stitch-theme">
      <SiteHeader variant="stitch" />
      <main className="stitch-home-main">
        <section className="stitch-hero" id="top">
          <div className="stitch-container stitch-hero-grid">
            <div className="stitch-hero-copy">
              <p className="stitch-hero-kicker">
                <MapPin size={16} aria-hidden="true" />
                Bengaluru · Flexible stay search
              </p>
              <h1>Flexible stays across Bengaluru, built for how you live</h1>
              <p className="stitch-hero-description">
                Discover published PG and co-living listings across Bengaluru.
                Compare room options and listed monthly prices, then send an
                enquiry to confirm current availability with the property.
              </p>
              <div className="stitch-hero-facts">
                <div>
                  <CalendarRange size={16} aria-hidden="true" />
                  <span>Set your move-in dates</span>
                </div>
                <span className="stitch-hero-fact-separator" aria-hidden="true" />
                <div>
                  <Receipt size={16} aria-hidden="true" />
                  <span>Rent &amp; deposit, when listed</span>
                </div>
                <span className="stitch-hero-fact-separator" aria-hidden="true" />
                <div>
                  <Handshake size={16} aria-hidden="true" />
                  <span>Property confirms availability</span>
                </div>
              </div>
            </div>
            <div
              className="stitch-hero-image"
              role="group"
              aria-label="Illustrative accommodation photography"
              style={{ backgroundImage: `url("${stitchImages.hero}")` }}
            >
              <span className="stitch-hero-image-badge">Illustrative photography</span>
              <div className="stitch-hero-image-caption">
                <div>
                  <span>SAFEKNAP · BENGALURU</span>
                  <strong>Browse published stays</strong>
                </div>
                <Link href="/pgs">
                  Explore stays <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
          <section className="stitch-search-section" aria-label="Search stays">
            <div className="stitch-container">
              <PgSearchForm variant="home" stayMode="monthly" />
            </div>
          </section>
        </section>

        <section className="stitch-quick-search-section">
          <nav
            className="stitch-container stitch-quick-search-list"
            aria-label="Popular accommodation searches"
          >
            {quickSearches.map((item) =>
              item.href ? (
                <Link className="stitch-quick-search" href={item.href} key={item.label}>
                  {item.label}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="stitch-quick-search is-unavailable"
                  key={item.label}
                  title="Hostel listings are not searchable yet"
                >
                  {item.label}
                </span>
              ),
            )}
          </nav>
        </section>

        <section
          className="stitch-section stitch-lifestyle-section"
          aria-labelledby="stitch-lifestyle-title"
        >
          <div className="stitch-container">
            <div className="stitch-section-heading">
              <div>
                <p className="stitch-eyebrow">LIFESTYLE DISCOVERY</p>
                <h2 id="stitch-lifestyle-title">Find a stay that fits your lifestyle</h2>
              </div>
              <p>
                Curated Bengaluru stays tailored to how you work, study,
                relocate, or visit.
              </p>
            </div>
            <div className="stitch-lifestyle-grid">
              {lifestyleCards.map((card) => (
                <Link className="stitch-lifestyle-card" href={card.href} key={card.title}>
                  <div
                    className="stitch-card-image"
                    role="img"
                    aria-label={card.imageAlt}
                    style={{ backgroundImage: `url("${card.image}")` }}
                  />
                  <div className="stitch-lifestyle-card-copy">
                    <span>{card.category}</span>
                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                    <span className="stitch-card-link">
                      Explore stays <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section
          className="stitch-section stitch-popular-section"
          aria-labelledby="stitch-popular-title"
        >
          <div className="stitch-container">
            <div className="stitch-section-heading">
              <div>
                <p className="stitch-eyebrow">BENGALURU COLLECTION</p>
                <h2 id="stitch-popular-title">Popular stays in Bengaluru</h2>
              </div>
              <p>
                Browse published properties. Rent and availability are shown
                from each property&apos;s current listing data.
              </p>
            </div>
            <Suspense fallback={<HomeCollectionLoading />}>
              <HomePopularProperties />
            </Suspense>
          </div>
        </section>

        <section
          className="stitch-section stitch-types-section"
          aria-labelledby="stitch-types-title"
        >
          <div className="stitch-container">
            <div className="stitch-section-heading">
              <div>
                <p className="stitch-eyebrow">ACCOMMODATION FORMATS</p>
                <h2 id="stitch-types-title">
                  <span className="stitch-desktop-copy">Compare stay formats side by side</span>
                  <span className="stitch-mobile-copy">Explore by accommodation type</span>
                </h2>
              </div>
              <Link className="stitch-text-link" href="/pgs?city=Bengaluru">
                Browse searchable stays <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <p className="stitch-section-intro">
              Compare the stay types Safeknap can search today. Unsupported
              categories are clearly marked until listings can be filtered
              accurately.
            </p>
            <div className="stitch-types-grid">
              {accommodationTypes.map((type) => {
                const content = (
                  <>
                    <div
                      className="stitch-type-image"
                      role="img"
                      aria-label={`Illustrative ${type.title.toLowerCase()} photography`}
                      style={{ backgroundImage: `url("${type.image}")` }}
                    />
                    <div className="stitch-type-card-copy">
                      <h3>{type.title}</h3>
                      <p>{type.description}</p>
                      {type.href ? (
                        <span className="stitch-card-link">
                          Explore <ArrowRight size={15} aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="stitch-type-status">
                          Not yet searchable
                        </span>
                      )}
                    </div>
                  </>
                );

                return type.href ? (
                  <Link className="stitch-type-card" href={type.href} key={type.title}>
                    {content}
                  </Link>
                ) : (
                  <article
                    className="stitch-type-card is-unavailable"
                    key={type.title}
                  >
                    {content}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section
          className="stitch-section stitch-duration-section"
          aria-labelledby="stitch-duration-title"
        >
          <div className="stitch-container">
            <div className="stitch-section-heading">
              <div>
                <p className="stitch-eyebrow">FLEXIBLE STAY PLANS</p>
                <h2 id="stitch-duration-title">Stays for every duration</h2>
              </div>
              <p>
                Choose your intended dates. Current listings show monthly
                pricing; confirm stay length and availability with each
                property.
              </p>
            </div>
            <div className="stitch-duration-grid">
              {stayDurations.map((stay) => {
                const Icon =
                  stay.mode === "daily"
                    ? Sun
                    : stay.mode === "weekly"
                      ? CalendarDays
                      : stay.mode === "monthly"
                        ? CalendarRange
                        : CalendarCheck2;
                const href = `/pgs?city=Bengaluru&stayMode=${stay.mode}`;

                return (
                  <Link
                    className="stitch-duration-card"
                    href={href}
                    key={stay.mode}
                    style={{ backgroundImage: `url("${stay.image}")` }}
                  >
                    <span className="stitch-duration-icon">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span className="stitch-duration-copy">
                      <strong>{stay.title}</strong>
                      <span>{stay.detail}</span>
                    </span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section
          className="stitch-section stitch-budget-section"
          aria-labelledby="stitch-budget-title"
        >
          <div className="stitch-container">
            <div className="stitch-section-heading">
              <div>
                <p className="stitch-eyebrow">MONTHLY BUDGET GUIDE</p>
                <h2 id="stitch-budget-title">
                  <span className="stitch-desktop-copy">Estimate your monthly Bengaluru stay</span>
                  <span className="stitch-mobile-copy">Discover stays within your budget</span>
                </h2>
              </div>
              <p>
                These filters use the monthly room rents published for
                searchable properties.
              </p>
            </div>
            <div className="stitch-budget-grid">
              {budgets.map((budget, index) => {
                const params = new URLSearchParams({ city: "Bengaluru" });
                if (budget.minRent !== undefined) {
                  params.set("minRent", String(budget.minRent));
                }
                if (budget.maxRent !== undefined) {
                  params.set("maxRent", String(budget.maxRent));
                }

                return (
                  <Link
                    className="stitch-budget-card"
                    href={`/pgs?${params.toString()}`}
                    key={budget.title}
                  >
                    <span className="stitch-budget-index">0{index + 1}</span>
                    <h3>{budget.title}</h3>
                    <p>{budget.note}</p>
                    <span className="stitch-card-link">
                      View stays <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section
          className="stitch-section stitch-locality-section"
          id="localities"
          aria-labelledby="stitch-locality-title"
        >
          <div className="stitch-container">
            <div className="stitch-section-heading">
              <div>
                <p className="stitch-eyebrow">BENGALURU NEIGHBOURHOODS</p>
                <h2 id="stitch-locality-title">Browse by Bengaluru locality</h2>
              </div>
              <p>
                Explore neighbourhoods by commute, campus proximity, and
                monthly budget. Locality searches don&apos;t verify distances to
                nearby landmarks.
              </p>
            </div>
            <div className="stitch-locality-grid">
              {featuredLocalities.map((locality) => (
                <Link
                  className="stitch-locality-card"
                  href={localitySearchHref(locality.name)}
                  key={locality.name}
                >
                  <div
                    className="stitch-locality-image"
                    role="img"
                    aria-label={`Illustrative ${locality.name} neighbourhood photography`}
                    style={{ backgroundImage: `url("${locality.image}")` }}
                  />
                  <div className="stitch-locality-copy">
                    <h3>{locality.name}</h3>
                    <span>Search published stays</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
            <div className="stitch-locality-pills" aria-label="More Bengaluru localities">
              {additionalLocalities.map((locality) => (
                <Link href={localitySearchHref(locality.name)} key={locality.name}>
                  {locality.name} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              ))}
            </div>
            <div className="stitch-locality-hubs">
              <div>
                <p className="stitch-eyebrow">COMMUTE &amp; CAMPUS SHORTCUTS</p>
                <h3>Stays near IT parks, colleges &amp; metro</h3>
                <p>
                  Search the listed neighbourhoods. Exact distances to the
                  named hubs are not available in Safeknap yet.
                </p>
              </div>
              <div className="stitch-locality-hub-links">
                {localityHubs.map((hub) => (
                  <Link href={localitySearchHref(hub.locality)} key={hub.label}>
                    {hub.label} <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ))}
                <Link className="stitch-all-hubs-link" href="#nearby-hubs">
                  Explore all hubs <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section
          className="stitch-section stitch-nearby-section"
          id="nearby-hubs"
          aria-labelledby="stitch-nearby-title"
        >
          <div className="stitch-container">
            <div className="stitch-section-heading">
              <div>
                <p className="stitch-eyebrow">DESTINATION DISCOVERY</p>
                <h2 id="stitch-nearby-title">Stay close to where life happens</h2>
              </div>
              <p>
                Explore accommodation around Bengaluru&apos;s IT parks,
                colleges, metro stations, and business districts. Distances
                aren&apos;t currently verified.
              </p>
            </div>
            <div className="stitch-nearby-grid">
              {destinationHubs.map((hub) => (
                <article className="stitch-nearby-card" key={hub.id}>
                  <div
                    className="stitch-nearby-image"
                    role="img"
                    aria-label={hub.imageAlt}
                    style={{ backgroundImage: `url("${hub.image}")` }}
                  />
                  <div className="stitch-nearby-copy">
                    <span className="stitch-nearby-category">
                      {hub.id === "it-parks"
                        ? "IT Parks"
                        : hub.id === "universities"
                          ? "Universities"
                          : hub.id === "metro"
                            ? "Metro Stations"
                            : "Business Districts"}
                    </span>
                    <h3>{hub.title}</h3>
                    <p>{hub.description}</p>
                    <div className="stitch-nearby-links">
                      {hub.localities.map((locality) => (
                        <Link
                          href={localitySearchHref(locality)}
                          key={locality}
                        >
                          {locality}
                        </Link>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          className="stitch-section stitch-latest-section"
          aria-labelledby="stitch-latest-title"
        >
          <div className="stitch-container">
            <div className="stitch-section-heading">
              <div>
                <p className="stitch-eyebrow">FRESH &amp; MOVE-IN READY</p>
                <h2 id="stitch-latest-title">
                  Recently added and ready-to-move-in stays
                </h2>
              </div>
              <p>
                Availability reflects recent property updates, not a
                reservation. Confirm your dates and terms directly.
              </p>
            </div>
            <Suspense fallback={<HomeCollectionLoading />}>
              <HomeRecentReadyProperties />
            </Suspense>
          </div>
        </section>

        <section
          className="stitch-section stitch-how-section"
          id="how-it-works"
          aria-labelledby="stitch-how-title"
        >
          <div className="stitch-container">
            <div className="stitch-section-heading">
              <div>
                <p className="stitch-eyebrow">SIMPLE &amp; TRANSPARENT</p>
                <h2 id="stitch-how-title">How SAFekNAP works</h2>
              </div>
              <p>
                Simple, transparent booking requests with no hidden brokerage.
              </p>
            </div>
            <div className="stitch-steps-grid">
              {howItWorks.map((step, index) => {
                const Icon = step.icon;

                return (
                  <article className="stitch-step-card" key={step.title}>
                    <span className="stitch-step-number">0{index + 1}</span>
                    <span className="stitch-step-icon">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </article>
                );
              })}
            </div>
            <div className="stitch-owner-callout" id="list-property">
              <div
                className="stitch-owner-image"
                role="img"
                aria-label="Illustrative modern co-living dining and lounge space"
                style={{ backgroundImage: `url("${stitchImages.relocation}")` }}
              />
              <div className="stitch-owner-copy">
                <p className="stitch-eyebrow">PROPERTY PARTNERSHIPS</p>
                <h2>Own a PG, hostel, or serviced residence in Bengaluru?</h2>
                <p>
                  Reach people exploring Bengaluru stays. Learn about property
                  partnerships and share your details with the Safeknap team.
                </p>
                <Link className="stitch-primary-button" href="/owners">
                  List Your Property <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section
          className="stitch-section stitch-faq-section"
          aria-labelledby="stitch-faq-title"
        >
          <div className="stitch-container stitch-faq-layout">
            <div className="stitch-faq-intro">
              <p className="stitch-eyebrow">GOOD QUESTIONS, CLEAR ANSWERS</p>
              <h2 id="stitch-faq-title">Frequently asked questions</h2>
              <p>
                Clear answers on flexible stay durations, deposits, and how
                booking requests work.
              </p>
            </div>
            <div className="stitch-faq-list">
              {faqs.map((faq) => (
                <details className="stitch-faq-item" key={faq.question}>
                  <summary>
                    {faq.question}
                    <span aria-hidden="true">+</span>
                  </summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter variant="stitch" />
    </div>
  );
}

async function HomePopularProperties() {
  const listings = await getHomepageListings();

  return <HomePropertyTabs collections={listings.collections} />;
}

async function HomeRecentReadyProperties() {
  const listings = await getHomepageListings();

  return listings.recentAndReady.length > 0 ? (
    <div className="stitch-property-grid stitch-latest-grid">
      {listings.recentAndReady.map(({ item, status }) => (
        <div className="stitch-property-card-slot" key={item.property.id}>
          <span className={`stitch-property-status is-${status}`}>
            {status === "ready"
              ? "Availability recently verified"
              : "Recently added"}
          </span>
          <PropertyCard
            favouriteState={item.favouriteState}
            property={item.property}
          />
        </div>
      ))}
    </div>
  ) : (
    <p className="stitch-empty-message">
      No recently added or move-in-verified stays are available to show yet.
    </p>
  );
}

function HomeCollectionLoading() {
  return (
    <p className="stitch-empty-message" role="status">
      Loading published Bengaluru stays…
    </p>
  );
}

const getHomepageListings = cache(async () => {
  await connection();
  const moveInDate = new Date().toISOString().slice(0, 10);
  const baseFilters: ListingFilters = {
    city: "Bengaluru",
    page: 1,
    sort: "relevance",
    amenities: [],
  };

  const [featuredResults, readyResults, budgetResults, recentResults] =
    await Promise.all([
      searchPublishedProperties(baseFilters),
      searchPublishedProperties({ ...baseFilters, moveInDate }),
      searchPublishedProperties({ ...baseFilters, maxRent: 15_000 }),
      searchPublishedProperties({ ...baseFilters, sort: "newest" }),
    ]);

  const featured = featuredResults.items
    .filter((property) => !property.isDemo && property.featuredRank !== null)
    .slice(0, 6);
  const ready = readyResults.items
    .filter(
      (property) =>
        !property.isDemo && property.hasFreshVerifiedAvailability,
    )
    .slice(0, 6);
  const budget = budgetResults.items
    .filter((property) => !property.isDemo)
    .slice(0, 6);
  const recent = recentResults.items
    .filter((property) => !property.isDemo)
    .slice(0, 6);
  const readyIds = new Set(ready.map((property) => property.id));
  const recentAndReady = [
    ...ready.map((property) => ({ property, status: "ready" as const })),
    ...recent
      .filter((property) => !readyIds.has(property.id))
      .map((property) => ({ property, status: "recent" as const })),
  ].slice(0, 4);
  const allProperties = [
    ...featured,
    ...ready,
    ...budget,
    ...recent,
  ].filter(
    (property, index, properties) =>
      properties.findIndex((item) => item.id === property.id) === index,
  );
  const favourites = await getFavouriteState(
    allProperties.map((property) => property.id),
  );

  const toItem = (property: (typeof allProperties)[number]): HomePropertyItem => ({
    property,
    favouriteState: {
      authReady: favourites.authReady,
      isAuthenticated: favourites.isAuthenticated,
      isFavourite: favourites.favouriteIds.has(property.id),
    },
  });

  return {
    collections: {
      featured: featured.map(toItem),
      ready: ready.map(toItem),
      budget: budget.map(toItem),
      recent: recent.map(toItem),
    },
    recentAndReady: recentAndReady.map(({ property, status }) => ({
      item: toItem(property),
      status,
    })),
  };
});
