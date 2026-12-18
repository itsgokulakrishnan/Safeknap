import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { FavouriteButton } from "@/components/favourite-button";
import { formatRupees } from "@/lib/format";
import type { ListingFilters, StayMode } from "@/lib/listing-filters";
import type { searchPublishedProperties } from "@/lib/properties";
import { Badge } from "@/components/ui/badge";

type PropertyCardData = Awaited<
  ReturnType<typeof searchPublishedProperties>
>["items"][number];

const genderLabels = {
  men_only: "Men",
  women_only: "Women",
  co_living: "Co-living",
} as const;

const genderLabelClasses = {
  men_only: "property-gender-men",
  women_only: "property-gender-women",
  co_living: "property-gender-coliving",
} as const;

const occupancyLabels: Record<
  NonNullable<ListingFilters["occupancy"]>,
  string
> = {
  single: "Private room",
  double: "2 sharing",
  triple: "3 sharing",
  four_sharing: "4 sharing",
};

export function PropertyCard({
  property,
  stayDates,
  stayMode,
  favouriteState,
  compact = false,
}: {
  property: PropertyCardData;
  stayDates?: {
    moveInDate?: string;
    expectedMoveOutDate?: string;
  };
  stayMode?: StayMode;
  compact?: boolean;
  favouriteState: {
    authReady: boolean;
    isAuthenticated: boolean;
    isFavourite: boolean;
  };
}) {
  const propertyHref = getPropertyHref(property.slug, stayDates);
  const distanceKm =
    "distanceKm" in property ? property.distanceKm : null;
  const priceUnit = stayMode ?? "monthly";
  const priceLabels: Record<StayMode, { from: string; unit: string }> = {
    daily: { from: "Nightly rate from", unit: " / night" },
    weekly: { from: "Weekly rate from", unit: " / week" },
    monthly: { from: "Monthly rent from", unit: " / month" },
    long_term: { from: "Long-term monthly rate from", unit: " / month" },
  };
  const priceLabel = priceLabels[priceUnit];

  return (
    <article className={`property-card safeknap-property-card${compact ? " property-card-compact" : ""}`}>
      <Link
        className="property-card-link"
        href={propertyHref}
        aria-label={`View ${property.name} in ${property.locality}`}
      >
        <div
          className={`property-card-image${property.coverImage ? "" : " property-card-image-empty"}`}
          role="img"
          aria-label={
            property.coverImageAlt ??
            `No property photograph is available for ${property.name}`
          }
          style={
            property.coverImage
              ? { backgroundImage: `url("${property.coverImage}")` }
              : undefined
          }
        >
          {!property.coverImage && (
            <span className="property-image-placeholder">Photographs coming soon</span>
          )}
          <Badge
            className={`property-gender ${genderLabelClasses[property.genderPreference]}`}
            variant="secondary"
          >
            {genderLabels[property.genderPreference]}
          </Badge>
          <span className="property-card-arrow" aria-hidden="true">
            <ArrowUpRight size={18} />
          </span>
        </div>
        <div className="property-card-body">
          <div className="property-card-location">
            <MapPin size={13} />
            <span>{property.locality}, {property.city}</span>
            {distanceKm !== null && (
              <span className="property-distance">
                · {distanceKm < 1
                  ? `${Math.round(distanceKm * 1000)} m away`
                  : `${distanceKm.toFixed(2)} km away`}
              </span>
            )}
          </div>
          <div className="property-card-title-row">
            <h2>{property.name}</h2>
            {property.isDemo && (
              <Badge className="property-demo-label" variant="outline">
                Sample
              </Badge>
            )}
          </div>
          {!compact && <p className="property-card-summary">{property.summary}</p>}
          {!compact && <div className="property-card-tags">
            {property.occupancies.slice(0, 3).map((occupancy) => (
              <span key={occupancy}>{occupancyLabels[occupancy]}</span>
            ))}
            {property.occupancies.length > 3 && (
              <span>+{property.occupancies.length - 3} more</span>
            )}
            <span>
              {property.foodPlan === "included"
                ? "Food included"
                : property.foodPlan === "available_at_extra_cost"
                  ? "Food available"
                  : "Food not included"}
            </span>
          </div>}
          {!compact && property.amenities.length > 0 && (
            <ul className="property-card-amenities" aria-label="Property amenities">
              {property.amenities.slice(0, 2).map((amenity, index) => (
                <li key={`${amenity}-${index}`}>{amenity}</li>
              ))}
              {property.amenities.length > 2 && (
                <li className="property-card-more-amenities">
                  +{property.amenities.length - 2} more
                </li>
              )}
            </ul>
          )}
        </div>
      </Link>
      <div className="property-card-side">
        <p className="property-card-price-label">{priceLabel.from}</p>
        <p className="property-card-price">
          <strong>{formatRupees(property.minRentPaise)}</strong>
          <span>{priceLabel.unit}</span>
        </p>
        <p className={`availability-note${property.hasFreshVerifiedAvailability ? " is-verified" : ""}`}>
          <span aria-hidden="true" />
          {property.isDemo
            ? "Sample only · not live availability"
            : property.hasFreshVerifiedAvailability
              ? "Availability recently verified"
              : "Ask the property to confirm"}
        </p>
        <Link className="property-card-cta" href={propertyHref}>
          View rooms <ArrowRight size={16} />
        </Link>
        {!property.isDemo && (
          <FavouriteButton
            propertyId={property.id}
            propertySlug={property.slug}
            isFavourite={favouriteState.isFavourite}
            authReady={favouriteState.authReady}
            isAuthenticated={favouriteState.isAuthenticated}
            variant="card"
          />
        )}
      </div>
    </article>
  );
}

function getPropertyHref(
  slug: string,
  stayDates?: { moveInDate?: string; expectedMoveOutDate?: string },
) {
  const params = new URLSearchParams();
  if (stayDates?.moveInDate) params.set("moveInDate", stayDates.moveInDate);
  if (stayDates?.expectedMoveOutDate) {
    params.set("expectedMoveOutDate", stayDates.expectedMoveOutDate);
  }
  const query = params.toString();
  return `/pgs/${slug}${query ? `?${query}` : ""}`;
}
