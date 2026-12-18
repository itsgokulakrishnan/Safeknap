import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  MapPin,
  Utensils,
  Wifi,
} from "lucide-react";
import { PropertyCard } from "@/components/property-card";
import { FavouriteButton } from "@/components/favourite-button";
import { PropertyGallery } from "@/components/property-gallery";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { formatRupees } from "@/lib/format";
import { getFavouriteState } from "@/lib/favourites";
import {
  parseListingFilters,
  type ListingSearchParams,
} from "@/lib/listing-filters";
import { getPublishedPropertyBySlug, searchPublishedProperties } from "@/lib/properties";

export const metadata: Metadata = {
  title: "PG property details | Safeknap",
  description:
    "Review property information, room options, rent, amenities and enquiry details before you request a stay.",
};

const occupancyLabels = {
  single: "Single occupancy",
  double: "Double sharing",
  triple: "Triple sharing",
  four_sharing: "Four sharing",
  five_sharing: "Five sharing",
  custom: "Custom occupancy",
} as const;

const genderLabels = {
  men_only: "Men",
  women_only: "Women",
  co_living: "Co-living",
} as const;

const foodLabels = {
  included: "Meals included in rent",
  available_at_extra_cost: "Meals available at extra cost",
  not_available: "Meals not provided",
} as const;

export default function PropertyPage(
  props: PageProps<"/pgs/[slug]"> & {
    searchParams: Promise<ListingSearchParams>;
  },
) {
  return (
    <div className="stitch-theme stitch-property-page">
      <SiteHeader />
      <main className="property-page stitch-property-main">
        <Suspense fallback={<PropertyLoading />}>
          <PropertyContent params={props.params} searchParams={props.searchParams} />
        </Suspense>
      </main>
      <SiteFooter variant="stitch" />
    </div>
  );
}

async function PropertyContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<ListingSearchParams>;
}) {
  await connection();
  const [{ slug }, rawSearchParams] = await Promise.all([params, searchParams]);
  const parsedAvailability = parseListingFilters(rawSearchParams);
  const property = await getPublishedPropertyBySlug(
    slug,
    parsedAvailability.success ? parsedAvailability.data : undefined,
  );
  if (!property) notFound();

  const parsedStaySearch = parseListingFilters({
    ...rawSearchParams,
    city: property.city,
  });
  const stayDates = parsedStaySearch.success
    ? {
        moveInDate: parsedStaySearch.data.moveInDate,
        expectedMoveOutDate: parsedStaySearch.data.expectedMoveOutDate,
        stayMode: parsedStaySearch.data.stayMode,
        occupancy: parsedStaySearch.data.occupancy,
        occupancies: parsedStaySearch.data.occupancies,
      }
    : undefined;
  const pricingMode = stayDates?.stayMode ?? "monthly";
  const cheapestRoom = property.rooms
    .filter((room) => priceForStayMode(room, pricingMode) !== null)
    .sort(
      (first, second) =>
        (priceForStayMode(first, pricingMode) ?? Number.MAX_SAFE_INTEGER) -
        (priceForStayMode(second, pricingMode) ?? Number.MAX_SAFE_INTEGER),
    )[0];
  const bookingPath = cheapestRoom
    ? `/booking/${property.slug}?roomCategory=${encodeURIComponent(cheapestRoom.id)}`
    : `/booking/${property.slug}`;
  const bookingHref = buildStayHref(bookingPath, stayDates);
  const searchHref = buildStayHref(
    `/pgs?city=${encodeURIComponent(property.city)}&locality=${encodeURIComponent(property.locality)}`,
    stayDates,
  );

  const similarSearch = {
    city: property.city,
    minRent: undefined,
    maxRent: undefined,
    gender: undefined,
    occupancy: undefined,
    airConditioned: undefined,
    attachedBathroom: undefined,
    food: undefined,
    furnishing: undefined,
    moveInDate: undefined,
    expectedMoveOutDate: undefined,
    amenities: [],
    sort: "relevance" as const,
    page: 1,
  };
  const localSimilarResult = await searchPublishedProperties({
    ...similarSearch,
    locality: property.locality,
  });
  const localSimilar = localSimilarResult.items.filter(
    (item) => item.id !== property.id,
  );
  const citySimilarResult =
    localSimilar.length < 3
      ? await searchPublishedProperties({
          ...similarSearch,
          locality: undefined,
        })
      : undefined;
  const similarProperties = [
    ...new Map(
      [...localSimilar, ...(citySimilarResult?.items ?? [])]
        .filter((item) => item.id !== property.id)
        .map((item) => [item.id, item]),
    ).values(),
  ].slice(0, 3);
  const favouriteState = await getFavouriteState(
    [property, ...similarProperties]
      .filter((item) => !item.isDemo)
      .map((item) => item.id),
  );
  const fullAddress = [
    property.addressLine1,
    property.addressLine2,
    property.landmark,
    property.locality,
    property.city,
    property.state,
    property.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
  const mapQuery = property.isDemo
    ? `${property.locality}, ${property.city}`
    : fullAddress;

  return (
    <>
      <div className="property-breadcrumb stitch-property-breadcrumb">
        <nav aria-label="Breadcrumb">
          <Link href={`/pgs?city=${encodeURIComponent(property.city)}`}>
            {property.city}
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={searchHref}>{property.locality}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{property.name}</span>
        </nav>
        <Link href={searchHref} className="stitch-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to results
        </Link>
      </div>
      <section
        className="stitch-property-gallery"
        aria-label={`${property.name} photo gallery`}
      >
        <PropertyGallery photos={property.images} propertyName={property.name} />
      </section>

      <div className="property-content-layout stitch-property-layout">
        <div className="property-main-column">
          <section className="property-section stitch-property-intro">
            <div className="stitch-property-badges">
              <span>{genderLabels[property.genderPreference]}</span>
              <span>{property.city}</span>
              {property.isDemo && <span>Sample listing</span>}
            </div>
            <h1>{property.name}</h1>
            <p className="stitch-property-address">
              <MapPin size={17} aria-hidden="true" />
              <span>{property.addressLine1}, {property.locality}, {property.city}</span>
            </p>
            <p className="stitch-property-summary">{property.shortDescription}</p>
            {property.isDemo ? (
              <details className="stitch-property-description">
                <summary>Read the illustrative property description</summary>
                <p className="property-long-description">{property.description}</p>
              </details>
            ) : (
              <p className="property-long-description">{property.description}</p>
            )}
            {cheapestRoom && (
              <p className="stitch-property-starting-price">
                {priceLabel(pricingMode)} from{" "}
                <strong>{formatRupees(priceForStayMode(cheapestRoom, pricingMode)!)}</strong>
              </p>
            )}
            <p className="stitch-property-starting-price">
              Minimum stay: {property.minimumStayValue}{" "}
              {property.minimumStayUnit === "nights"
                ? property.minimumStayValue === 1 ? "night" : "nights"
                : property.minimumStayValue === 1 ? "month" : "months"}
            </p>
          </section>

          <section className="property-section" id="rooms">
            <p className="eyebrow">ROOM OPTIONS</p>
            <h2>Room types &amp; flexible stay rates</h2>
            <p className="stitch-room-section-note">
              Compare published rates by unit. Confirm availability and final
              terms with the property before booking.
            </p>
            {property.rooms.length > 0 ? (
              <div className="room-option-list">
                {property.rooms.map((room) => (
                  <article className="room-option" key={room.id}>
                    <div className="room-option-heading">
                      <div>
                        <h3>{room.name}</h3>
                        <p>{room.occupancy === "custom"
                          ? `${room.occupancyCapacity} person capacity`
                          : occupancyLabels[room.occupancy]}</p>
                      </div>
                      <p className="room-price">
                        {priceForStayMode(room, pricingMode) === null ? (
                          <span>No {pricingMode.replace("_", " ")} rate published</span>
                        ) : (
                          <>
                            <strong>{formatRupees(priceForStayMode(room, pricingMode)!)}</strong>
                            <span> {priceUnit(pricingMode)}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <details className="stitch-room-details">
                      <summary>
                        <span>Room details and stay rates</span>
                        <ChevronDown size={15} aria-hidden="true" />
                      </summary>
                      <ul className="stitch-room-duration-note">
                        <li>Per night: {room.dailyRatePaise === null ? "Not published" : formatRupees(room.dailyRatePaise)}</li>
                        <li>Per week: {room.weeklyRatePaise === null ? "Not published" : formatRupees(room.weeklyRatePaise)}</li>
                        <li>Per month: {formatRupees(room.monthlyRentPaise)}</li>
                        <li>Long-term monthly: {room.longTermRatePaise === null ? "Not published" : formatRupees(room.longTermRatePaise)}</li>
                      </ul>
                      <div className="room-option-details">
                        <span>{room.furnishing.replaceAll("_", " ")}</span>
                        <span>{room.airConditioned ? "Air conditioned" : "Non-AC"}</span>
                        {room.attachedBathroom && <span>Attached bathroom</span>}
                        {room.securityDepositPaise !== null && (
                          <span>Deposit {formatRupees(room.securityDepositPaise)}</span>
                        )}
                      </div>
                    </details>
                    <p className="room-availability">
                      <span className={isAvailabilityFresh(room.availability, room.availabilityVerifiedAt) ? "availability-live" : ""} />
                      {property.isDemo
                        ? "Sample — availability is not live"
                        : availabilityLabel(
                            room.availability,
                            room.availabilityVerifiedAt,
                            room.availableFrom,
                          )}
                    </p>
                    <Link
                      className="room-option-cta text-link"
                      href={buildStayHref(
                        `/booking/${property.slug}?roomCategory=${room.id}`,
                        stayDates,
                      )}
                    >
                      {property.isDemo ? "Preview enquiry steps" : "Send an enquiry"}
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <p className="property-empty-note">Room options have not been published for this property yet.</p>
            )}
          </section>

          <section className="property-section stitch-property-amenities-food">
            <div className="stitch-property-amenities">
              <h2>Amenities</h2>
              <div className="amenity-list">
                {property.amenities.map((amenity) => (
                  <div key={amenity.slug}>
                    {amenity.slug === "wifi" ? <Wifi size={18} /> : <Check size={18} />}
                    <span>{amenity.name}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="stitch-property-food">
              <h2>Food &amp; dining</h2>
              <div className="amenity-list">
                <div><Utensils size={18} /><span>{foodLabels[property.foodPlan]}</span></div>
              </div>
            </div>
          </section>

          <section className="property-section stitch-property-detail-grid">
            <div>
              <h2>House rules</h2>
              {property.houseRules.length > 0 ? (
                <ul className="property-rules">
                  {property.houseRules.map((rule) => {
                    const displayRule =
                      property.isDemo && rule.startsWith("Sample rule:")
                        ? rule.slice("Sample rule:".length).trim()
                        : rule;
                    const formattedRule = property.isDemo
                      ? `${displayRule.charAt(0).toUpperCase()}${displayRule.slice(1)}`
                      : displayRule;

                    return (
                      <li key={rule}>
                        <Check size={15} aria-hidden="true" />
                        <span>{formattedRule}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="property-empty-note">
                  Ask the property representative for current house rules.
                </p>
              )}
              {property.isDemo && (
                <p className="stitch-property-demo-note">
                  Illustrative guidelines — verify current rules with the
                  property.
                </p>
              )}
            </div>
            <div className="stitch-property-security">
              <h2>Security information</h2>
              <dl className="property-facts">
                <div>
                  <dt><Clock3 size={16} /> Check-in</dt>
                  <dd>
                    {property.checkInFrom && property.checkInUntil
                      ? `${property.checkInFrom.slice(0, 5)}–${property.checkInUntil.slice(0, 5)}`
                      : "Confirm with the property"}
                  </dd>
                </div>
              </dl>
              {property.amenities.some((amenity) => amenity.category === "safety") ? (
                <ul className="property-rules">
                  {property.amenities
                    .filter((amenity) => amenity.category === "safety")
                    .map((amenity) => <li key={amenity.slug}>{amenity.name}</li>)}
                </ul>
              ) : (
                <p className="property-empty-note">
                  No security details have been published for this property.
                </p>
              )}
              <details className="stitch-property-cancellation">
                <summary className="property-subheading">Cancellation policy</summary>
                <p className="property-long-description">{property.cancellationPolicy}</p>
              </details>
            </div>
          </section>

          <section className="property-section stitch-property-location">
            <div>
              <h2>Location &amp; neighbourhood</h2>
              <p className="stitch-property-location-address">
                <MapPin size={17} aria-hidden="true" />
                <span>
                  {property.isDemo
                    ? `${property.locality}, ${property.city}`
                    : fullAddress}
                </span>
              </p>
              {property.isDemo && (
                <p className="demo-map-disclosure">
                  Sample listing — the map opens the neighbourhood only, not a
                  verified property location.
                </p>
              )}
              <a
                className="text-link stitch-property-map-link"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                target="_blank"
                rel="noreferrer"
              >
                {property.isDemo ? "Explore this area in Google Maps" : "Open in Google Maps"} <ArrowRight size={15} />
              </a>
            </div>
            <div className="stitch-property-availability">
              <h2>Room availability</h2>
              {property.rooms.length > 0 ? (
                <ul>
                  {property.rooms.map((room) => (
                    <li key={room.id}>
                      <strong>{room.name}</strong>
                      <span>
                        {property.isDemo
                          ? "Sample only — availability is not live"
                          : availabilityLabel(
                              room.availability,
                              room.availabilityVerifiedAt,
                              room.availableFrom,
                            )}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="property-empty-note">
                  Availability has not been published for this property.
                </p>
              )}
            </div>
          </section>

          <section className="property-section stitch-property-reviews">
            <h2>Guest reviews</h2>
            <p>
              Reviews aren&apos;t available for this property in Safeknap yet.
            </p>
          </section>
        </div>

        <aside className="property-contact-card stitch-property-request-card">
          <p className="eyebrow">
            {property.isDemo ? "SAMPLE PROFILE · NO CONTACT" : "INTERESTED IN THIS HOME?"}
          </p>
          <h2>
            {property.isDemo
              ? <>See the request flow.<br /><em>No request is sent.</em></>
              : <>Ask a question.<br /><em>Get a clear answer.</em></>}
          </h2>
          <p>{property.isDemo
            ? "This fictional PG has no real owner or contact details. The next screen is a preview only."
            : "Send a request to the property representative. Your stay is not confirmed until they approve it."
          }</p>
          {cheapestRoom && (
            <div className="booking-price-breakdown" aria-label="Price breakdown">
              <div>
                <span>{priceLabel(pricingMode)} · {cheapestRoom.name}</span>
                <strong>
                  {formatRupees(priceForStayMode(cheapestRoom, pricingMode)!)}
                  <small> {priceUnit(pricingMode)}</small>
                </strong>
              </div>
              <div>
                <span>Security deposit</span>
                <strong>
                  {cheapestRoom.securityDepositPaise !== null
                    ? formatRupees(cheapestRoom.securityDepositPaise)
                    : "Confirm with property"}
                </strong>
              </div>
              <p>No payment is collected with this request. The property will confirm the final rate and terms.</p>
            </div>
          )}
          <Link className="primary-button" href={bookingHref}>
            {property.isDemo ? "Preview enquiry steps" : "Send booking request"} <ArrowRight size={17} />
          </Link>
          {!property.isDemo && (
            <FavouriteButton
              propertyId={property.id}
              propertySlug={property.slug}
              isFavourite={favouriteState.favouriteIds.has(property.id)}
              authReady={favouriteState.authReady}
              isAuthenticated={favouriteState.isAuthenticated}
              variant="detail"
            />
          )}
          <span className="request-disclaimer">
            {property.isDemo
              ? "Demo preview only. No contact or request is sent."
              : "No payment is taken when you send an enquiry."}
          </span>
          {property.isDemo ? (
            <div className="property-public-contact">
              <span>Sample contact</span>
              <p>No real representative or contact details are available for this fictional listing.</p>
            </div>
          ) : (property.publicPhone || property.publicEmail) && (
            <div className="property-public-contact">
              <span>Property contact</span>
              {property.publicPhone && <a href={`tel:${property.publicPhone}`}>{property.publicPhone}</a>}
              {property.publicEmail && <a href={`mailto:${property.publicEmail}`}>{property.publicEmail}</a>}
            </div>
          )}
        </aside>
      </div>

      {similarProperties.length > 0 && (
        <section className="similar-properties">
          <div className="section-heading">
            <h2>Similar stays in {property.city}</h2>
            <Link href={searchHref} className="text-link">
              See all in {property.locality} <ArrowRight size={15} />
            </Link>
          </div>
          <div className="property-grid">
            {similarProperties.map((similar) => (
              <PropertyCard
                key={similar.id}
                property={similar}
                stayDates={stayDates}
                stayMode={pricingMode}
                compact
                favouriteState={{
                  authReady: favouriteState.authReady,
                  isAuthenticated: favouriteState.isAuthenticated,
                  isFavourite: favouriteState.favouriteIds.has(similar.id),
                }}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function buildStayHref(
  path: string,
  stayDates?: {
    moveInDate?: string;
    expectedMoveOutDate?: string;
    stayMode?: "daily" | "weekly" | "monthly" | "long_term";
    occupancy?: string;
    occupancies?: string[];
  },
) {
  const [basePath, currentQuery] = path.split("?");
  const params = new URLSearchParams(currentQuery);
  if (stayDates?.moveInDate) params.set("moveInDate", stayDates.moveInDate);
  if (stayDates?.expectedMoveOutDate) {
    params.set("expectedMoveOutDate", stayDates.expectedMoveOutDate);
  }
  if (stayDates?.stayMode) params.set("stayMode", stayDates.stayMode);
  if (stayDates?.occupancy) params.set("occupancy", stayDates.occupancy);
  for (const occupancy of stayDates?.occupancies ?? []) {
    params.append("occupancies", occupancy);
  }
  const query = params.toString();
  return `${basePath}${query ? `?${query}` : ""}`;
}

function priceForStayMode(
  room: {
    monthlyRentPaise: number;
    dailyRatePaise: number | null;
    weeklyRatePaise: number | null;
    longTermRatePaise: number | null;
  },
  mode: "daily" | "weekly" | "monthly" | "long_term",
) {
  switch (mode) {
    case "daily": return room.dailyRatePaise;
    case "weekly": return room.weeklyRatePaise;
    case "long_term": return room.longTermRatePaise;
    default: return room.monthlyRentPaise;
  }
}

function priceLabel(mode: "daily" | "weekly" | "monthly" | "long_term") {
  switch (mode) {
    case "daily": return "Nightly rate";
    case "weekly": return "Weekly rate";
    case "long_term": return "Long-term monthly rate";
    default: return "Monthly rent";
  }
}

function priceUnit(mode: "daily" | "weekly" | "monthly" | "long_term") {
  switch (mode) {
    case "daily": return "/ night";
    case "weekly": return "/ week";
    default: return "/ month";
  }
}

function isAvailabilityFresh(
  status: "unknown" | "verified_available" | "unavailable",
  verifiedAt: Date | null,
) {
  return (
    status === "verified_available" &&
    verifiedAt !== null &&
    Date.now() - verifiedAt.getTime() <= 7 * 24 * 60 * 60 * 1000
  );
}

function availabilityLabel(
  status: "unknown" | "verified_available" | "unavailable",
  verifiedAt: Date | null,
  availableFrom: string | null,
) {
  if (status === "unavailable") return "Property reports no current availability";
  if (isAvailabilityFresh(status, verifiedAt)) {
    return availableFrom
      ? `Recently verified · available from ${availableFrom}`
      : "Availability recently verified";
  }
  return "Availability not confirmed — ask the property";
}

function PropertyLoading() {
  return (
    <div className="service-state loading-state" role="status">
      <span className="loading-dot" />
      <p>Loading property details…</p>
    </div>
  );
}
