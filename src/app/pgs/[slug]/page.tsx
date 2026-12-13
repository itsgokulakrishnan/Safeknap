import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bath,
  Check,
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
    <>
      <SiteHeader />
      <main className="property-page">
        <Suspense fallback={<PropertyLoading />}>
          <PropertyContent params={props.params} searchParams={props.searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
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
  const property = await getPublishedPropertyBySlug(slug);
  if (!property) notFound();

  const parsedStaySearch = parseListingFilters({
    ...rawSearchParams,
    city: property.city,
  });
  const stayDates = parsedStaySearch.success
    ? {
        moveInDate: parsedStaySearch.data.moveInDate,
        expectedMoveOutDate: parsedStaySearch.data.expectedMoveOutDate,
      }
    : undefined;
  const bookingHref = buildStayHref(`/booking/${property.slug}`, stayDates);
  const searchHref = buildStayHref(
    `/pgs?city=${encodeURIComponent(property.city)}&locality=${encodeURIComponent(property.locality)}`,
    stayDates,
  );

  const [similarResult] = await Promise.all([
    searchPublishedProperties({
      city: property.city,
      locality: property.locality,
      minRent: undefined,
      maxRent: undefined,
      gender: undefined,
      occupancy: undefined,
      airConditioned: undefined,
      attachedBathroom: undefined,
      food: undefined,
      furnishing: undefined,
      moveInDate: stayDates?.moveInDate,
      expectedMoveOutDate: stayDates?.expectedMoveOutDate,
      amenities: [],
      sort: "relevance",
      page: 1,
    }),
  ]);
  const similarProperties = similarResult.items
    .filter((item) => item.id !== property.id)
    .slice(0, 3);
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
      <div className="property-breadcrumb">
        <Link href={searchHref}><ArrowLeft size={15} /> Back to search</Link>
        <span>{property.locality}, {property.city}</span>
      </div>
      <section className="property-hero">
        <div className="property-hero-copy">
          <p className="eyebrow">
            {property.isDemo ? "SAMPLE LISTING · NOT REAL" : `${genderLabels[property.genderPreference]} PG · ${property.city}`}
          </p>
          <h1>{property.name}</h1>
          <p>{property.shortDescription}</p>
          <div className="property-address">
            <MapPin size={16} />
            <span>{property.addressLine1}, {property.locality}, {property.city}</span>
          </div>
          {property.rooms.length > 0 && (
            <p className="property-starting-price">
              Rooms from <strong>{formatRupees(Math.min(...property.rooms.map((room) => room.monthlyRentPaise)))}</strong>
              <span> / month</span>
            </p>
          )}
        </div>
        <PropertyGallery photos={property.images} propertyName={property.name} />
      </section>

      <div className="property-content-layout">
        <div className="property-main-column">
          <section className="property-section">
            <p className="eyebrow">ABOUT THIS HOME</p>
            <h2>More than a place to sleep.</h2>
            <p className="property-long-description">{property.description}</p>
          </section>

          <section className="property-section" id="rooms">
            <p className="eyebrow">ROOM OPTIONS</p>
            <h2>Choose how you live.</h2>
            {property.rooms.length > 0 ? (
              <div className="room-option-list">
                {property.rooms.map((room) => (
                  <article className="room-option" key={room.id}>
                    <div className="room-option-heading">
                      <div>
                        <h3>{room.name}</h3>
                        <p>{occupancyLabels[room.occupancy]}</p>
                      </div>
                      <p className="room-price">
                        <strong>{formatRupees(room.monthlyRentPaise)}</strong>
                        <span> / month</span>
                      </p>
                    </div>
                    <div className="room-option-details">
                      <span>{room.furnishing.replaceAll("_", " ")}</span>
                      <span>{room.airConditioned ? "Air conditioned" : "Non-AC"}</span>
                      {room.attachedBathroom && <span>Attached bathroom</span>}
                      {room.securityDepositPaise !== null && (
                        <span>Deposit {formatRupees(room.securityDepositPaise)}</span>
                      )}
                    </div>
                    <p className="room-availability">
                      <span className={isAvailabilityFresh(room.availability, room.availabilityVerifiedAt) ? "availability-live" : ""} />
                      {property.isDemo
                        ? "Sample only — availability is not live"
                        : availabilityLabel(
                            room.availability,
                            room.availabilityVerifiedAt,
                            room.availableFrom,
                          )}
                    </p>
                    <Link
                      className="text-link"
                      href={buildStayHref(
                        `/booking/${property.slug}?roomCategory=${room.id}`,
                        stayDates,
                      )}
                    >
                      {property.isDemo ? "Preview enquiry steps" : "Send an enquiry"} <ArrowRight size={15} />
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <p className="property-empty-note">Room options have not been published for this property yet.</p>
            )}
          </section>

          <section className="property-section">
            <p className="eyebrow">WHAT&apos;S INCLUDED</p>
            <h2>Everyday essentials.</h2>
            <div className="amenity-list">
              <div><Utensils size={18} /><span>{foodLabels[property.foodPlan]}</span></div>
              {property.amenities.map((amenity) => (
                <div key={amenity.slug}>
                  {amenity.slug === "wifi" ? <Wifi size={18} /> : <Check size={18} />}
                  <span>{amenity.name}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="property-section">
            <p className="eyebrow">THE IMPORTANT DETAILS</p>
            <h2>Know before you go.</h2>
            <dl className="property-facts">
              <div>
                <dt><Clock3 size={16} /> Check-in</dt>
                <dd>
                  {property.checkInFrom && property.checkInUntil
                    ? `${property.checkInFrom.slice(0, 5)}–${property.checkInUntil.slice(0, 5)}`
                    : "Confirm with the property"}
                </dd>
              </div>
              <div>
                <dt><Utensils size={16} /> Food</dt>
                <dd>{foodLabels[property.foodPlan]}</dd>
              </div>
              <div>
                <dt><Bath size={16} /> Room setup</dt>
                <dd>Room-specific amenities are listed with each option.</dd>
              </div>
            </dl>
            <h3 className="property-subheading">House rules</h3>
            {property.houseRules.length > 0 ? (
              <ul className="property-rules">
                {property.houseRules.map((rule) => <li key={rule}>{rule}</li>)}
              </ul>
            ) : (
              <p className="property-empty-note">Ask the property representative for current house rules.</p>
            )}
            <h3 className="property-subheading">Cancellation policy</h3>
            <p className="property-long-description">{property.cancellationPolicy}</p>
          </section>

          <section className="property-section property-map-section">
            <p className="eyebrow">FIND THE NEIGHBOURHOOD</p>
            <h2>{property.locality}, {property.city}</h2>
            <p>{fullAddress}</p>
            {property.isDemo && (
              <p className="demo-map-disclosure">
                Fictional sample address. The map opens the neighbourhood only,
                not a property location.
              </p>
            )}
            <a
              className="text-link"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
              target="_blank"
              rel="noreferrer"
            >
              {property.isDemo ? "Explore this area in Google Maps" : "Open in Google Maps"} <ArrowRight size={15} />
            </a>
          </section>
        </div>

        <aside className="property-contact-card">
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
          {property.rooms.length > 0 && (
            <div className="booking-price-breakdown" aria-label="Price breakdown">
              <div>
                <span>Room rent from</span>
                <strong>
                  {formatRupees(Math.min(...property.rooms.map((room) => room.monthlyRentPaise)))}
                  <small> / month</small>
                </strong>
              </div>
              <div>
                <span>Security deposit</span>
                <strong>
                  {property.rooms.find((room) => room.securityDepositPaise !== null)?.securityDepositPaise
                    ? formatRupees(
                        Math.min(
                          ...property.rooms
                            .map((room) => room.securityDepositPaise)
                            .filter((deposit): deposit is number => deposit !== null),
                        ),
                      )
                    : "Confirm with property"}
                </strong>
              </div>
              <p>No payment is collected for this enquiry</p>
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

      {property.rooms.length > 0 && (
        <div className="mobile-property-cta">
          <div className="mobile-property-price">
            <span>Room rates from</span>
            <strong>
              {formatRupees(
                Math.min(...property.rooms.map((room) => room.monthlyRentPaise)),
              )}
            </strong>
            <small>Availability needs confirmation</small>
          </div>
          <Link className="primary-button" href={bookingHref}>
            {property.isDemo ? "Preview" : "Enquire"} <ArrowRight size={16} />
          </Link>
        </div>
      )}

      {similarProperties.length > 0 && (
        <section className="similar-properties">
          <div className="section-heading">
            <div>
              <p className="eyebrow">KEEP LOOKING</p>
              <h2>More nearby <em>homes.</em></h2>
            </div>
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
  },
) {
  const [basePath, currentQuery] = path.split("?");
  const params = new URLSearchParams(currentQuery);
  if (stayDates?.moveInDate) params.set("moveInDate", stayDates.moveInDate);
  if (stayDates?.expectedMoveOutDate) {
    params.set("expectedMoveOutDate", stayDates.expectedMoveOutDate);
  }
  const query = params.toString();
  return `${basePath}${query ? `?${query}` : ""}`;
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
