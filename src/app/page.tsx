import { cache, Suspense } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeIndianRupee,
  BedDouble,
  Briefcase,
  BriefcaseBusiness,
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronRight,
  CircleDollarSign,
  GraduationCap,
  KeyRound,
  MapPin,
  Mars,
  Sun,
  UsersRound,
  Venus,
} from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { HomeDestinationDiscovery } from "@/components/home-destination-discovery";
import { HomePropertyTabs, type HomePropertyItem } from "@/components/home-property-tabs";
import { HomeRecentCarousel } from "@/components/home-recent-carousel";
import { HomeStayFormatComparison } from "@/components/home-stay-format-comparison";
import { FavouriteButton } from "@/components/favourite-button";
import { PgSearchForm } from "@/components/pg-search-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getFavouriteState } from "@/lib/favourites";
import { formatRupees } from "@/lib/format";
import {
  getLifestyleSearchHref,
  lifestylePages,
} from "@/lib/discovery-content";
import type { ListingFilters, StayMode } from "@/lib/listing-filters";
import { searchPublishedProperties } from "@/lib/properties";

const stitchImages = {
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
    category: "Co-living & PGs",
    description: "Near IT parks · Workspaces & Wi-Fi",
    href: getLifestyleSearchHref(
      lifestylePages["working-professionals"].searchFilters,
    ),
    icon: Briefcase,
    image: stitchImages.professionals,
    imageAlt: "Illustrative co-living workspace in Bengaluru",
  },
  {
    title: "Students",
    category: "Campuses & Meals",
    description: "Compare student stays and meal options",
    href: getLifestyleSearchHref(lifestylePages.students.searchFilters),
    icon: GraduationCap,
    image: stitchImages.students,
    imageAlt: "Illustrative student accommodation in Bengaluru",
  },
  {
    title: "New to Bengaluru",
    category: "Easy Relocation",
    description: "Compare move-in and deposit details",
    href: "/pgs?city=Bengaluru",
    icon: MapPin,
    image: stitchImages.relocation,
    imageAlt: "Illustrative shared residence in Bengaluru",
  },
  {
    title: "Short-term Visitors",
    category: "Daily & Weekly",
    description: "Compare nightly and weekly stay options",
    href: "/pgs?city=Bengaluru&stayMode=daily",
    icon: CalendarDays,
    image: stitchImages.shortStay,
    imageAlt: "Illustrative short-stay accommodation in Bengaluru",
  },
] as const;

const quickSearches = [
  { label: "Indiranagar", href: "/pgs?city=Bengaluru&locality=Indiranagar" },
  { label: "Koramangala", href: "/pgs?city=Bengaluru&locality=Koramangala" },
  { label: "HSR Layout", href: "/pgs?city=Bengaluru&locality=HSR%20Layout" },
  { label: "Whitefield", href: "/pgs?city=Bengaluru&locality=Whitefield" },
] as const;

const discoveryCategories = [
  {
    label: "Co-living",
    icon: UsersRound,
    tone: "community",
    href: getLifestyleSearchHref(lifestylePages["co-living"].searchFilters),
  },
  {
    label: "Boys PG",
    icon: Mars,
    tone: "men",
    href: "/pgs?city=Bengaluru&gender=men_only",
  },
  {
    label: "Girls PG",
    icon: Venus,
    tone: "women",
    href: "/pgs?city=Bengaluru&gender=women_only",
  },
  {
    label: "Professionals",
    icon: BriefcaseBusiness,
    tone: "career",
    href: "/pgs-for/working-professionals",
  },
  {
    label: "Students",
    icon: GraduationCap,
    tone: "student",
    href: "/pgs-for/students",
  },
  {
    label: "Budget Stays",
    icon: BadgeIndianRupee,
    tone: "budget",
    href: "/pgs?city=Bengaluru&maxRent=15000",
  },
  {
    label: "Ready to Move",
    icon: KeyRound,
    tone: "move",
    href: `/pgs?city=Bengaluru&moveInDate=${new Date().toISOString().slice(0, 10)}`,
  },
  { label: "Hostels", icon: BedDouble, tone: "hostel", href: null },
] as const;

const stayDurations: Array<{
  mode: StayMode;
  title: string;
  range: string;
  detail: string;
  image: string;
}> = [
  {
    mode: "daily",
    title: "Daily stays",
    range: "1–6 nights",
    detail: "Choose dates for a short visit. Confirm the accepted stay length and rate.",
    image: stitchImages.shortStay,
  },
  {
    mode: "weekly",
    title: "Weekly stays",
    range: "7–29 nights",
    detail: "Set your intended dates. Confirm weekly pricing with the property.",
    image: stitchImages.professionals,
  },
  {
    mode: "monthly",
    title: "Monthly stays",
    range: "30+ days",
    detail: "Compare published monthly rent and review the listed deposit.",
    image: stitchImages.privateStudio,
  },
  {
    mode: "long_term",
    title: "Long-term stays",
    range: "Long-term",
    detail: "Ask the property to confirm minimum stay and notice terms.",
    image: stitchImages.guestHouse,
  },
];

const budgets = [
  {
    tier: "Value tier",
    title: "Under ₹10,000 / mo",
    note: "Search published monthly rents up to ₹10,000.",
    minRent: undefined,
    maxRent: 10_000,
  },
  {
    tier: "Popular range",
    title: "₹10,000 – ₹15,000 / mo",
    note: "Search published monthly rents within this range.",
    minRent: 10_000,
    maxRent: 15_000,
  },
  {
    tier: "Co-living",
    title: "₹15,000 – ₹22,000 / mo",
    note: "Search published monthly rents within this range.",
    minRent: 15_000,
    maxRent: 22_000,
  },
  {
    tier: "Private suites",
    title: "₹22,000+ / mo",
    note: "Search published monthly rents from ₹22,000.",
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

const howItWorks = [
  {
    title: "Choose stay duration & locality",
    description:
      "Filter published stays by daily, weekly, monthly or long-term plans, locality, occupancy, and meal preferences.",
    icon: CalendarRange,
  },
  {
    title: "Send a booking request",
    description:
      "Review the property's listed rent, deposit, and house rules, then submit an enquiry for the dates you need.",
    icon: ArrowUpRight,
  },
  {
    title: "Confirm with host & move in",
    description:
      "The property confirms availability and terms for your dates. A request is not a reservation until the property approves it.",
    icon: Check,
  },
] as const;

const faqs = [
  {
    question: "Is a booking request on SAFekNAP an instant confirmed reservation?",
    answer:
      "No. Submitting a booking request notifies the property manager of your preferred dates and room type. Your stay is confirmed only after availability is verified and acknowledged.",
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
      <SiteHeader />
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
                Explore published stays, compare room details and send a direct
                enquiry. The property confirms current availability and terms.
              </p>
            </div>
          </div>
          <section className="stitch-search-section" aria-label="Search stays">
            <div className="stitch-container">
              <PgSearchForm
                variant="home"
                stayMode="monthly"
                occupancy="single"
              />
            </div>
          </section>
          <section className="stitch-quick-search-section">
            <nav
              className="stitch-container stitch-quick-search-list"
              aria-label="Popular Bengaluru localities"
            >
              <span className="stitch-quick-search-label">POPULAR:</span>
              {quickSearches.map((item) => (
                <Link className="stitch-quick-search" href={item.href} key={item.label}>
                  {item.label}
                </Link>
              ))}
              <span className="stitch-hero-search-notes">
                <span>
                  <CalendarDays size={15} aria-hidden="true" />
                  1 night to 12 months
                </span>
                <span>
                  <CircleDollarSign size={15} aria-hidden="true" />
                  Listed rent
                </span>
              </span>
            </nav>
          </section>
        </section>

        <section className="stitch-category-strip">
          <nav
            aria-label="Explore by accommodation type and need"
            className="stitch-container stitch-category-list"
          >
            {discoveryCategories.map((category) => {
              const Icon = category.icon;
              const content = (
                <>
                  <span className="stitch-category-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <span>{category.label}</span>
                  {category.href === null && (
                    <small>Not searchable yet</small>
                  )}
                </>
              );

              return category.href ? (
                <Link
                  className={`stitch-category-link is-${category.tone}`}
                  href={category.href}
                  key={category.label}
                >
                  {content}
                </Link>
              ) : (
                <span
                  aria-label="Hostels, not currently searchable"
                  className={`stitch-category-link is-${category.tone} is-unavailable`}
                  key={category.label}
                >
                  {content}
                </span>
              );
            })}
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
                <p>
                  Curated Bengaluru stays tailored to how you work, study,
                  relocate, or visit.
                </p>
              </div>
              <Link className="stitch-text-link" href="/pgs?city=Bengaluru">
                Browse all stays <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="stitch-lifestyle-grid">
              {lifestyleCards.map((card) => {
                const Icon = card.icon;

                return (
                <Link
                  aria-label={`Browse ${card.title} stays`}
                  className="stitch-lifestyle-card"
                  href={card.href}
                  key={card.title}
                >
                  <div
                    className="stitch-card-image"
                    role="img"
                    aria-label={card.imageAlt}
                    style={{ backgroundImage: `url("${card.image}")` }}
                  />
                  <div className="stitch-lifestyle-card-copy">
                    <span className="stitch-lifestyle-category">
                      <Icon size={14} aria-hidden="true" />
                      {card.category}
                    </span>
                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                    <span className="stitch-lifestyle-arrow">
                      <ChevronRight size={20} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
                );
              })}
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
                  <span className="stitch-desktop-copy">
                    Compare stay formats side by side
                  </span>
                  <span className="stitch-mobile-copy">
                    Explore by accommodation type
                  </span>
                </h2>
                <p className="stitch-format-mobile-intro">
                  Compare PGs, hostels, co-living spaces, serviced apartments,
                  and guest houses across Bengaluru.
                </p>
              </div>
              <Link className="stitch-text-link" href="/pgs?city=Bengaluru">
                Compare all types <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <HomeStayFormatComparison />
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
                  >
                    <div
                      className="stitch-duration-image"
                      role="img"
                      aria-label={`Illustrative ${stay.title.toLowerCase()} photography`}
                      style={{ backgroundImage: `url("${stay.image}")` }}
                    />
                    <div className="stitch-duration-content">
                      <span className="stitch-duration-icon">
                        <Icon size={18} aria-hidden="true" />
                      </span>
                      <span className="stitch-duration-range">{stay.range}</span>
                      <h3>{stay.title}</h3>
                      <p>{stay.detail}</p>
                      <dl>
                        <div>
                          <dt>Pricing</dt>
                          <dd>As listed by the property</dd>
                        </div>
                        <div>
                          <dt>Availability</dt>
                          <dd>Confirm before enquiring</dd>
                        </div>
                      </dl>
                      <span className="stitch-card-link">
                        Browse {stay.title.toLowerCase()}
                        <ArrowRight size={15} aria-hidden="true" />
                      </span>
                    </div>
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
                Rent, deposit, and availability vary by property.
              </p>
            </div>
            <div className="stitch-budget-planner">
              <div className="stitch-budget-planner-fields">
                <p className="stitch-eyebrow">PERSONALISE YOUR SEARCH</p>
                <p>
                  Pick a neighbourhood, room type, and meal preference to see
                  matching published stays.
                </p>
                <form action="/pgs" className="stitch-budget-form" method="get">
                  <input name="city" type="hidden" value="Bengaluru" />
                  <input name="stayMode" type="hidden" value="monthly" />
                  <label>
                    <span>Locality</span>
                    <select defaultValue="" name="locality">
                      <option value="">All Bengaluru</option>
                      {featuredLocalities.map((locality) => (
                        <option key={locality.name} value={locality.name}>
                          {locality.name}
                        </option>
                      ))}
                      {additionalLocalities.map((locality) => (
                        <option key={locality.name} value={locality.name}>
                          {locality.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Room type</span>
                    <select defaultValue="" name="occupancy">
                      <option value="">Any sharing</option>
                      <option value="single">Single occupancy</option>
                      <option value="double">Double sharing</option>
                      <option value="triple">Triple sharing</option>
                      <option value="four_sharing">Four sharing</option>
                    </select>
                  </label>
                  <label>
                    <span>Meals</span>
                    <select defaultValue="" name="food">
                      <option value="">Any meal plan</option>
                      <option value="included">Meals included</option>
                      <option value="excluded">Meals not included</option>
                    </select>
                  </label>
                  <button className="stitch-primary-button" type="submit">
                    See matching stays <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </form>
              </div>
              <aside className="stitch-budget-transparency">
                <CircleDollarSign size={23} aria-hidden="true" />
                <p className="stitch-eyebrow">A CLEARER COMPARISON</p>
                <h3>Compare listed rent</h3>
                <ul>
                  <li><Check size={15} aria-hidden="true" /> Monthly rent shown on listing</li>
                  <li><Check size={15} aria-hidden="true" /> Deposit and meal details shown separately</li>
                  <li><Check size={15} aria-hidden="true" /> Availability confirmed by the property</li>
                </ul>
              </aside>
            </div>
            <div className="stitch-budget-grid">
              {budgets.map((budget) => {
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
                    <span className="stitch-budget-index">{budget.tier}</span>
                    <h3>{budget.title}</h3>
                    <p>{budget.note}</p>
                    <span className="stitch-card-link">
                      Browse stays
                      <ArrowRight size={15} aria-hidden="true" />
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
                monthly budget.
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
                    <span className="stitch-locality-kicker">
                      Bengaluru neighbourhood
                    </span>
                    <h3>{locality.name}</h3>
                    <span className="stitch-locality-cta">
                      Search published stays
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
            <div
              aria-label="More Bengaluru localities"
              className="stitch-locality-quick-links"
            >
              {additionalLocalities.map((locality) => (
                <Link href={localitySearchHref(locality.name)} key={locality.name}>
                  <span>{locality.name}</span>
                  <small>Search published stays</small>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ))}
            </div>
            <div className="stitch-locality-hubs">
              <div>
                <p className="stitch-eyebrow">COMMUTE &amp; CAMPUS SHORTCUTS</p>
                <h3>Stays near IT parks, colleges &amp; metro</h3>
                <p>
                  Search related neighbourhoods. Exact distances to named hubs
                  and commute times are not currently verified.
                </p>
              </div>
              <div className="stitch-locality-hub-links">
                <Link href={localitySearchHref("Hebbal")}>
                  Manyata Tech Park <span>Nagawara &amp; Hebbal</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link href={localitySearchHref("Whitefield")}>
                  Ecospace &amp; ITPL <span>Whitefield corridor</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link href={localitySearchHref("Koramangala")}>
                  Christ Univ &amp; IIM-B <span>Koramangala &amp; Bannerghatta</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link href={localitySearchHref("Indiranagar")}>
                  Purple &amp; Green Metro <span>Indiranagar &amp; Jayanagar</span>
                  <ArrowRight size={14} aria-hidden="true" />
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
                colleges, metro stations, and business districts.
              </p>
            </div>
            <HomeDestinationDiscovery />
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
                <p>
                  Sample listings; confirm availability and terms with each
                  property.
                </p>
              </div>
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
              <div className="stitch-owner-copy">
                <p className="stitch-eyebrow">PROPERTY PARTNERSHIPS</p>
                <h2>Own a PG, hostel, or serviced residence in Bengaluru?</h2>
                <p>
                  Share accurate property and room details with Safeknap. Our
                  team can explain current listing requirements and how
                  enquiries are routed.
                </p>
                <Link className="stitch-primary-button" href="/owners">
                  List Your Property <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <span className="stitch-owner-note">
                  Enquiries are requests, not confirmed bookings.
                </span>
              </div>
              <div
                className="stitch-owner-image"
                role="img"
                aria-label="Illustrative modern co-living dining and lounge space"
                style={{ backgroundImage: `url("${stitchImages.relocation}")` }}
              />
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
              <div className="stitch-faq-support">
                <span>Need help choosing?</span>
                <strong>Bengaluru guest support</strong>
                <Link className="stitch-faq-contact" href="/contact">
                  Contact <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="stitch-faq-list">
              {faqs.map((faq, index) => (
                <details
                  className="stitch-faq-item"
                  key={faq.question}
                  open={index === 0}
                >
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
    <HomeRecentCarousel>
      {listings.recentAndReady.map(({ item, status }) => (
        <HomeRecentStayCard
          item={item}
          key={item.property.id}
          status={status}
        />
      ))}
    </HomeRecentCarousel>
  ) : (
    <p className="stitch-empty-message">
      No recently added or move-in-verified stays are available to show yet.
    </p>
  );
}

function HomeRecentStayCard({
  item,
  status,
}: {
  item: HomePropertyItem;
  status: "ready" | "recent";
}) {
  const { property, favouriteState } = item;
  const href = `/pgs/${property.slug}`;

  return (
    <article className="stitch-recent-card">
      <Link
        aria-label={`View ${property.name} in ${property.locality}`}
        className={`stitch-recent-image${property.coverImage ? "" : " is-empty"}`}
        href={href}
        style={
          property.coverImage
            ? { backgroundImage: `url("${property.coverImage}")` }
            : undefined
        }
      >
        <span className="stitch-recent-status">
          {property.isDemo
            ? "Illustrative sample"
            : status === "ready"
              ? "Availability recently verified"
              : "Recently added"}
        </span>
        {!property.coverImage && (
          <span className="stitch-recent-image-empty">
            Photograph not available
          </span>
        )}
      </Link>
      {!property.isDemo && (
        <FavouriteButton
          authReady={favouriteState.authReady}
          isAuthenticated={favouriteState.isAuthenticated}
          isFavourite={favouriteState.isFavourite}
          propertyId={property.id}
          propertySlug={property.slug}
          variant="card"
        />
      )}
      <div className="stitch-recent-copy">
        <span className="stitch-recent-location">
          {property.locality} · {property.city}
        </span>
        <Link className="stitch-recent-title" href={href}>
          {property.name}
        </Link>
        <p>{property.summary}</p>
        <div className="stitch-recent-price">
          <span>Monthly rent from</span>
          <strong>{formatRupees(property.minRentPaise)}</strong>
        </div>
        <p className="stitch-recent-disclosure">
          {property.isDemo
            ? "Sample only · no confirmed availability"
            : property.hasFreshVerifiedAvailability
              ? "Availability recently verified; confirm your dates"
              : "Ask the property to confirm current availability"}
        </p>
        <Link className="stitch-recent-cta" href={href}>
          View property <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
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
    .filter(
      (property) =>
        property.isDemo
          ? featuredResults.isDemo
          : property.featuredRank !== null,
    )
    .slice(0, 6);
  const ready = readyResults.items
    .filter(
      (property) =>
        !property.isDemo && property.hasFreshVerifiedAvailability,
    )
    .slice(0, 6);
  const budget = budgetResults.items
    .slice(0, 6);
  const recent = recentResults.items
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
