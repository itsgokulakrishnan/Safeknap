import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { PropertyCard } from "@/components/property-card";
import { ExploreViewSwitcher } from "@/components/explore-view-switcher";
import { PgSearchForm } from "@/components/pg-search-form";
import { FilterAutoSubmitForm } from "@/components/filter-auto-submit-form";
import { BudgetRangeFilter } from "@/components/budget-range-filter";
import { ResponsiveFilterPanel } from "@/components/responsive-filter-panel";
import { getFavouriteState } from "@/lib/favourites";
import {
  getPlaceDetails,
  PlacesProviderError,
} from "@/lib/places-provider";
import type { ResolvedDestination } from "@/lib/place-types";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  getAccommodationTypes,
  getSelectedOccupancies,
  parseListingFilters,
  type ListingFilters,
  type ParsedListingFilters,
  type ListingSearchParams,
} from "@/lib/listing-filters";
import { searchPublishedProperties } from "@/lib/properties";

export const metadata: Metadata = {
  title: "Explore PGs in Bengaluru and across India | Safeknap",
  description:
    "Search published PG accommodations by city, rent, room sharing, amenities and your planned stay dates.",
};

const amenityOptions = [
  { slug: "wifi", label: "High-Speed Wi-Fi" },
  { slug: "laundry", label: "Laundry & Housekeeping" },
];

const accommodationTypeOptions = [
  {
    value: "co_living",
    label: "Co-living Space",
    mobileLabel: "Co-living",
    mobileOrder: 2,
  },
  {
    value: "pg_accommodation",
    label: "PG Accommodation",
    mobileLabel: "PG",
    mobileOrder: 1,
  },
  { value: "hostel", label: "Hostel", mobileLabel: "Hostel", mobileOrder: 3 },
  {
    value: "serviced_apartment",
    label: "Serviced Apartment",
    mobileLabel: "Serviced Apt",
    mobileOrder: 4,
  },
  {
    value: "guest_house",
    label: "Guest House",
    mobileLabel: "Guest House",
    mobileOrder: 5,
  },
] as const;

const occupancyOptions = [
  { value: "single", label: "Single / Private Room" },
  { value: "double", label: "Twin Sharing" },
  { value: "triple", label: "Triple Sharing / Dorm" },
] as const;

export default function ExplorePage(props: PageProps<"/pgs">) {
  return (
    <div className="stitch-theme stitch-explore-page">
      <SiteHeader />
      <main className="listing-page stitch-explore-main">
        <Suspense fallback={<SearchLoading />}>
          <SearchExperience searchParams={props.searchParams} />
        </Suspense>
      </main>
      <SiteFooter variant="stitch" />
    </div>
  );
}

async function SearchExperience({
  searchParams,
}: {
  searchParams: Promise<ListingSearchParams>;
}) {
  await connection();
  const rawParams = await searchParams;
  const parsed = parseListingFilters(rawParams);
  const filters = parsed.success ? parsed.data : undefined;

  return (
    <>
      <section className="listing-search-dock stitch-explore-search" aria-label="Search stays">
        <PgSearchForm
          variant="compact"
          city={filters?.city ?? firstParam(rawParams.city) ?? "Bengaluru"}
          locality={filters?.locality ?? firstParam(rawParams.locality) ?? ""}
          moveInDate={filters?.moveInDate ?? ""}
          expectedMoveOutDate={filters?.expectedMoveOutDate ?? ""}
          stayMode={filters?.stayMode}
          preservedFilters={filters}
        />
      </section>
      {filters ? (
        <Suspense fallback={<SearchLoading />}>
          <PropertyResults filters={filters} />
        </Suspense>
      ) : (
        <div className="stitch-search-error" role="alert">
          <h1>Check your search</h1>
          <p>{parsed.error?.issues[0]?.message ?? "One or more filters are invalid."}</p>
        </div>
      )}
    </>
  );
}

async function PropertyResults({
  filters,
}: {
  filters: ParsedListingFilters;
}) {
  let destination: ResolvedDestination | undefined;
  let destinationError = "";
  if (filters.destinationPlaceId) {
    try {
      destination = await getPlaceDetails(
        filters.destinationPlaceId,
        filters.destinationSessionToken,
      );
    } catch (error) {
      destinationError =
        error instanceof PlacesProviderError
          ? error.message
          : "Destination details are temporarily unavailable. Please try again.";
      if (!(error instanceof PlacesProviderError)) {
        console.error("Could not resolve the selected search destination.", error);
      }
    }
  }

  const results = await searchPublishedProperties(filters, destination);
  const favouriteState = await getFavouriteState(
    results.items
      .filter((property) => !property.isDemo)
      .map((property) => property.id),
  );
  const activeFilters = getActiveFilterChips(filters);
  const listingType = results.isDemo ? "Sample" : "Published";
  const title =
    destination || filters.destinationPlaceId
      ? `Stays near ${destination?.name ?? filters.locality ?? "your destination"} — ${
          results.total === 0
            ? "No Matching Listings"
            : `${results.total} ${listingType} ${results.total === 1 ? "Listing" : "Listings"}`
        }`
      : results.total === 0
        ? `${filters.city} Stays — No Matching Listings`
        : `${filters.city} Stays — ${results.total} ${listingType} ${results.total === 1 ? "Listing" : "Listings"} Shown`;
  const sidebar = (
    <ResponsiveFilterPanel>
      <div className="filter-panel-heading">
        <h2>Filters</h2>
        <Link href={`/pgs?city=${encodeURIComponent(filters.city)}`}>
          Reset all
        </Link>
      </div>
      <FilterAutoSubmitForm id="listing-filter-form" action="/pgs" className="filter-form">
        <input type="hidden" name="city" value={filters.city} />
        <input type="hidden" name="locality" value={filters.locality ?? ""} />
        {filters.destinationPlaceId && (
          <input
            type="hidden"
            name="destinationPlaceId"
            value={filters.destinationPlaceId}
          />
        )}
        <input type="hidden" name="stayMode" value={filters.stayMode ?? ""} />
        <input type="hidden" name="moveInDate" value={filters.moveInDate ?? ""} />
        <input
          type="hidden"
          name="expectedMoveOutDate"
          value={filters.expectedMoveOutDate ?? ""}
        />
        <input type="hidden" name="accommodationTypesFilter" value="1" />
        {filters.audience && (
          <input type="hidden" name="audience" value={filters.audience} />
        )}
        {filters.furnishing && (
          <input type="hidden" name="furnishing" value={filters.furnishing} />
        )}
        {filters.attachedBathroom !== undefined && (
          <input
            type="hidden"
            name="attachedBathroom"
            value={String(filters.attachedBathroom)}
          />
        )}
        {filters.airConditioned === false && (
          <input
            type="hidden"
            name="preservedAirConditioned"
            value="false"
          />
        )}
        {filters.food === "excluded" && (
          <input type="hidden" name="preservedFood" value="excluded" />
        )}
        {filters.amenities
          .filter(
            (slug) => !amenityOptions.some((amenity) => amenity.slug === slug),
          )
          .map((slug) => (
            <input key={slug} type="hidden" name="amenities" value={slug} />
          ))}
        <BudgetFilter filters={filters} />
        {filters.destinationPlaceId && (
          <section
            aria-labelledby="stitch-distance-heading"
            className="stitch-filter-section"
            role="group"
          >
            <h3 className="stitch-filter-heading" id="stitch-distance-heading">
              Distance from destination
            </h3>
            <label className="stitch-distance-select">
              <span className="sr-only">Maximum distance</span>
              <select
                name="distanceKm"
                defaultValue={String(filters.distanceKm ?? 5)}
              >
                {[1, 3, 5, 10, 15].map((distance) => (
                  <option value={distance} key={distance}>
                    Within {distance} km
                  </option>
                ))}
              </select>
            </label>
          </section>
        )}
        <section
          aria-labelledby="stitch-accommodation-heading"
          className="stitch-filter-section stitch-accommodation-filter"
          role="group"
        >
          <h3 className="stitch-filter-heading" id="stitch-accommodation-heading">
            <span className="stitch-desktop-label">Accommodation type</span>
            <span className="stitch-mobile-label">Accommodation Type</span>
          </h3>
          <div className="stitch-filter-options">
            {accommodationTypeOptions.map((option) => (
              <CheckboxOption
                key={option.value}
                name="accommodationTypes"
                value={option.value}
                label={option.label}
                mobileLabel={option.mobileLabel}
                mobileOrder={option.mobileOrder}
                checked={getAccommodationTypes(filters).includes(option.value)}
              />
            ))}
          </div>
        </section>
        <section
          aria-labelledby="stitch-occupancy-heading"
          className="stitch-filter-section"
          role="group"
        >
          <h3 className="stitch-filter-heading" id="stitch-occupancy-heading">
            Room occupancy
          </h3>
          <div className="stitch-filter-options">
            {occupancyOptions.map((option) => (
              <CheckboxOption
                key={option.value}
                name="occupancies"
                value={option.value}
                label={option.label}
                checked={getSelectedOccupancies(filters).includes(option.value)}
              />
            ))}
          </div>
        </section>
        <section
          aria-labelledby="stitch-gender-heading"
          className="stitch-filter-section stitch-gender-filter"
          role="group"
        >
          <h3 className="stitch-filter-heading" id="stitch-gender-heading">
            <span className="stitch-desktop-label">Gender preference</span>
            <span className="stitch-mobile-label">Gender Preference</span>
          </h3>
          <div className="stitch-filter-options">
            <RadioOption
              name="gender"
              value={filters.gender === "co_living" ? "co_living" : ""}
              label="All / Co-ed"
              mobileLabel="Co-ed"
              checked={!filters.gender || filters.gender === "co_living"}
            />
            <RadioOption
              name="gender"
              value="men_only"
              label="Boys Only"
              mobileLabel="Boys Only"
              checked={filters.gender === "men_only"}
            />
            <RadioOption
              name="gender"
              value="women_only"
              label="Girls Only"
              mobileLabel="Girls Only"
              checked={filters.gender === "women_only"}
            />
          </div>
        </section>
        <section
          aria-labelledby="stitch-food-heading"
          className="stitch-filter-section"
          role="group"
        >
          <h3 className="stitch-filter-heading" id="stitch-food-heading">
            Food &amp; amenities
          </h3>
          <div className="stitch-filter-options">
            <CheckboxOption
              name="food"
              value="included"
              label="Meals Included"
              checked={filters.food === "included"}
            />
            {amenityOptions.slice(0, 1).map((amenity) => (
              <CheckboxOption
                key={amenity.slug}
                name="amenities"
                value={amenity.slug}
                label={amenity.label}
                checked={filters.amenities.includes(amenity.slug)}
              />
            ))}
            <CheckboxOption
              name="airConditioned"
              value="true"
              label="Air Conditioning"
              checked={filters.airConditioned === true}
            />
            {amenityOptions.slice(1).map((amenity) => (
              <CheckboxOption
                key={amenity.slug}
                name="amenities"
                value={amenity.slug}
                label={amenity.label}
                checked={filters.amenities.includes(amenity.slug)}
              />
            ))}
          </div>
        </section>
        <section
          aria-labelledby="stitch-availability-heading"
          className="stitch-filter-section"
          role="group"
        >
          <h3 className="stitch-filter-heading" id="stitch-availability-heading">
            Availability
          </h3>
          <div className="stitch-filter-options">
            <CheckboxOption
              name="availableNow"
              value="true"
              label="Ready to move in (enquiry)"
              checked={filters.availableNow === true}
            />
          </div>
        </section>
      </FilterAutoSubmitForm>
    </ResponsiveFilterPanel>
  );

  return (
    <ExploreViewSwitcher
      title={title}
      activeFilters={activeFilters}
      selectedSort={filters.sort}
      locationQuery={
        destination
          ? `${destination.name}, ${destination.address}`
          : `${filters.locality ? `${filters.locality}, ` : ""}${filters.city}`
      }
      destination={destination}
      hasDestination={Boolean(filters.destinationPlaceId)}
      radiusKm={filters.distanceKm ?? 5}
      properties={results.items.map((property) => ({
        ...property,
        latitude: "latitude" in property ? property.latitude : null,
        longitude: "longitude" in property ? property.longitude : null,
        distanceKm: "distanceKm" in property ? property.distanceKm : null,
      }))}
      sidebar={sidebar}
    >
      {destinationError ? (
        <div className="service-state empty-state" role="alert">
          <h2>Could not load this destination</h2>
          <p>{destinationError}</p>
        </div>
      ) : results.items.length > 0 ? (
        <>
          <div className="stitch-results-list">
            {results.items.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                stayMode={filters.stayMode}
                stayDates={{
                  moveInDate: filters.moveInDate,
                  expectedMoveOutDate: filters.expectedMoveOutDate,
                }}
                favouriteState={{
                  authReady: favouriteState.authReady,
                  isAuthenticated: favouriteState.isAuthenticated,
                  isFavourite: favouriteState.favouriteIds.has(property.id),
                }}
              />
            ))}
          </div>
          {results.pageCount > 1 && (
            <nav className="pagination" aria-label="Search result pages">
              {filters.page > 1 && (
                <Link href={paginationHref(filters, filters.page - 1)}>
                  <ArrowLeft size={15} /> Previous
                </Link>
              )}
              <span>Page {filters.page} of {results.pageCount}</span>
              {filters.page < results.pageCount && (
                <Link href={paginationHref(filters, filters.page + 1)}>
                  Next <ArrowRight size={15} />
                </Link>
              )}
            </nav>
          )}
        </>
      ) : (
        <div className="service-state empty-state" role="status">
          <span className="service-state-mark"><Search size={20} /></span>
          <h2>
            {results.isDemo
              ? "No sample PGs match this search."
              : "No homes match this search yet."}
          </h2>
          <p>
            {results.isDemo
              ? filters.moveInDate
                ? "Sample rooms have no verified availability, so they are excluded when you choose stay dates. Clear the dates to browse the examples."
                : "Try another area or widen your room and rent filters. The sample catalogue only includes Bengaluru."
              : "Try a nearby area or widen your rent and room preferences. Only published property listings appear here."}
          </p>
        </div>
      )}
    </ExploreViewSwitcher>
  );
}

function BudgetFilter({ filters }: { filters: ListingFilters }) {
  const budgetLabels = {
    daily: { title: "Nightly budget (₹)", minimum: "₹200", maximum: "₹5,000+" },
    weekly: { title: "Weekly budget (₹)", minimum: "₹1,000", maximum: "₹25,000+" },
    monthly: { title: "Monthly budget (₹)", minimum: "₹6,000", maximum: "₹35,000+" },
    long_term: { title: "Long-term monthly budget (₹)", minimum: "₹6,000", maximum: "₹35,000+" },
  };
  const labels = budgetLabels[filters.stayMode ?? "monthly"];
  return (
    <section
      aria-labelledby="stitch-budget-heading"
      className="stitch-filter-section stitch-budget-filter"
      role="group"
    >
      <h3 className="stitch-filter-heading" id="stitch-budget-heading">
        {labels.title}
      </h3>
      <div className="stitch-budget-scale">
        <span>{labels.minimum}</span>
        <span>{labels.maximum}</span>
      </div>
      <BudgetRangeFilter maxRent={filters.maxRent} stayMode={filters.stayMode} />
      {filters.minRent !== undefined && (
        <input type="hidden" name="minRent" value={filters.minRent} />
      )}
    </section>
  );
}

function CheckboxOption({
  name,
  value,
  label,
  mobileLabel,
  mobileOrder,
  checked,
}: {
  name: string;
  value: string;
  label: string;
  mobileLabel?: string;
  mobileOrder?: number;
  checked: boolean;
}) {
  return (
    <label className="check-option" data-mobile-order={mobileOrder}>
      <input type="checkbox" name={name} value={value} defaultChecked={checked} />
      <span className="stitch-desktop-label">{label}</span>
      {mobileLabel && (
        <span className="stitch-mobile-label">{mobileLabel}</span>
      )}
    </label>
  );
}

function RadioOption({
  name,
  value,
  label,
  mobileLabel,
  checked,
}: {
  name: string;
  value: string;
  label: string;
  mobileLabel?: string;
  checked: boolean;
}) {
  return (
    <label className="check-option">
      <input type="radio" name={name} value={value} defaultChecked={checked} />
      <span className="stitch-desktop-label">{label}</span>
      {mobileLabel && (
        <span className="stitch-mobile-label">{mobileLabel}</span>
      )}
    </label>
  );
}

function paginationHref(filters: ListingFilters, page: number) {
  const params = new URLSearchParams({
    city: filters.city,
    sort: filters.sort,
    page: String(page),
    accommodationTypesFilter: "1",
  });
  for (const type of getAccommodationTypes(filters)) {
    params.append("accommodationTypes", type);
  }
  for (const occupancy of filters.occupancies ?? []) {
    params.append("occupancies", occupancy);
  }
  if (filters.stayMode) params.set("stayMode", filters.stayMode);
  if (filters.locality) params.set("locality", filters.locality);
  if (filters.destinationPlaceId) {
    params.set("destinationPlaceId", filters.destinationPlaceId);
  }
  if (filters.destinationPlaceId) {
    params.set("distanceKm", String(filters.distanceKm ?? 5));
  }
  if (filters.minRent !== undefined) params.set("minRent", String(filters.minRent));
  if (filters.maxRent !== undefined) params.set("maxRent", String(filters.maxRent));
  if (filters.gender) params.set("gender", filters.gender);
  if (filters.audience) params.set("audience", filters.audience);
  if (filters.occupancy) params.set("occupancy", filters.occupancy);
  if (filters.airConditioned !== undefined) {
    params.set("airConditioned", String(filters.airConditioned));
  }
  if (filters.attachedBathroom !== undefined) {
    params.set("attachedBathroom", String(filters.attachedBathroom));
  }
  if (filters.food) params.set("food", filters.food);
  if (filters.furnishing) params.set("furnishing", filters.furnishing);
  if (filters.availableNow) params.set("availableNow", "true");
  if (filters.moveInDate) params.set("moveInDate", filters.moveInDate);
  if (filters.expectedMoveOutDate) {
    params.set("expectedMoveOutDate", filters.expectedMoveOutDate);
  }
  for (const amenity of filters.amenities) params.append("amenities", amenity);
  return `/pgs?${params.toString()}`;
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

type FilterRemoval =
  | "locality"
  | "destination"
  | "stayMode"
  | "budget"
  | "gender"
  | "audience"
  | "occupancy"
  | "airConditioned"
  | "furnishing"
  | "food"
  | "dates"
  | "availability"
  | "attachedBathroom"
  | "amenity";

function getActiveFilterChips(filters: ListingFilters) {
  const chips: { label: string; removeHref: string }[] = [];
  const money = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  const add = (label: string, removal: FilterRemoval, amenity?: string) => {
    chips.push({ label, removeHref: removeFilterHref(filters, removal, amenity) });
  };

  if (filters.destinationPlaceId) {
    add(filters.locality ?? "Selected destination", "destination");
  } else if (filters.locality) {
    add(filters.locality, "locality");
  }
  const durationLabels = {
    daily: "Daily Stay (1–6 nights)",
    weekly: "Weekly Stay (7–29 nights)",
    monthly: "Monthly (30+ days)",
    long_term: "Long-term Stay",
  } satisfies Record<NonNullable<ListingFilters["stayMode"]>, string>;
  if (filters.minRent !== undefined || filters.maxRent !== undefined) {
    const min = filters.minRent === undefined ? "Any" : money(filters.minRent);
    const max = filters.maxRent === undefined ? "Any" : money(filters.maxRent);
    add(`${min}–${max} / month`, "budget");
  }
  if (filters.gender) {
    add(
      filters.gender === "men_only"
        ? "Men-only PG"
        : filters.gender === "women_only"
          ? "Women-only PG"
          : "Co-living",
      "gender",
    );
  }
  if (filters.audience) {
    add(
      filters.audience === "student"
        ? "For students"
        : "For working professionals",
      "audience",
    );
  }
  const occupancyLabels = {
    single: "Single / Private Room",
    double: "Twin Sharing",
    triple: "Triple Sharing / Dorm",
    four_sharing: "Four sharing",
  } satisfies Record<NonNullable<ListingFilters["occupancy"]>, string>;
  for (const occupancy of getSelectedOccupancies(filters)) {
    add(occupancyLabels[occupancy], "occupancy");
  }
  if (filters.airConditioned !== undefined) {
    add(filters.airConditioned ? "Air Conditioning" : "Non-AC", "airConditioned");
  }
  if (filters.furnishing) {
    add(
      filters.furnishing === "furnished" ? "Furnished" : "Semi-furnished",
      "furnishing",
    );
  }
  if (filters.food) {
    add(filters.food === "included" ? "Meals Included" : "Food Not Included", "food");
  }
  if (filters.moveInDate || filters.expectedMoveOutDate) {
    const dateLabel =
      filters.moveInDate && filters.expectedMoveOutDate
        ? `${filters.stayMode ? `${durationLabels[filters.stayMode]} · ` : ""}${filters.moveInDate} – ${filters.expectedMoveOutDate}`
        : filters.moveInDate
          ? `Move-in ${filters.moveInDate}`
          : `Move-out ${filters.expectedMoveOutDate}`;
    add(dateLabel, "dates");
  } else if (filters.stayMode) {
    add(durationLabels[filters.stayMode], "stayMode");
  }
  if (filters.availableNow) {
    add("Ready to move in (enquiry)", "availability");
  }
  if (filters.attachedBathroom) add("Attached Bathroom", "attachedBathroom");
  for (const slug of filters.amenities) {
    add(
      amenityOptions.find((amenity) => amenity.slug === slug)?.label ?? slug,
      "amenity",
      slug,
    );
  }

  return chips;
}

function removeFilterHref(
  filters: ListingFilters,
  removal: FilterRemoval,
  amenity?: string,
) {
  const nextFilters = { ...filters, page: 1 };
  switch (removal) {
    case "locality":
      delete nextFilters.locality;
      break;
    case "destination":
      delete nextFilters.destinationPlaceId;
      delete nextFilters.destinationSessionToken;
      delete nextFilters.locality;
      delete nextFilters.distanceKm;
      if (nextFilters.sort === "distance_asc") {
        nextFilters.sort = "relevance";
      }
      break;
    case "stayMode":
      delete nextFilters.stayMode;
      break;
    case "budget":
      delete nextFilters.minRent;
      delete nextFilters.maxRent;
      break;
    case "gender":
      delete nextFilters.gender;
      break;
    case "audience":
      delete nextFilters.audience;
      break;
    case "occupancy":
      delete nextFilters.occupancy;
      nextFilters.occupancies = [];
      break;
    case "airConditioned":
      delete nextFilters.airConditioned;
      break;
    case "furnishing":
      delete nextFilters.furnishing;
      break;
    case "food":
      delete nextFilters.food;
      break;
    case "dates":
      delete nextFilters.moveInDate;
      delete nextFilters.expectedMoveOutDate;
      delete nextFilters.stayMode;
      break;
    case "availability":
      delete nextFilters.availableNow;
      break;
    case "attachedBathroom":
      delete nextFilters.attachedBathroom;
      break;
    case "amenity":
      nextFilters.amenities = nextFilters.amenities.filter(
        (slug) => slug !== amenity,
      );
      break;
  }
  return paginationHref(nextFilters, 1);
}

function SearchLoading() {
  return (
    <div className="service-state loading-state" role="status">
      <span className="loading-dot" />
      <p>Loading published homes…</p>
    </div>
  );
}
