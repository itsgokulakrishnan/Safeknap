import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { PropertyCard } from "@/components/property-card";
import { ExploreViewSwitcher } from "@/components/explore-view-switcher";
import { PgSearchForm } from "@/components/pg-search-form";
import { ResponsiveFilterPanel } from "@/components/responsive-filter-panel";
import { getFavouriteState } from "@/lib/favourites";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  parseListingFilters,
  type ListingFilters,
  type ListingSearchParams,
} from "@/lib/listing-filters";
import { searchPublishedProperties } from "@/lib/properties";

export const metadata: Metadata = {
  title: "Explore PGs in Bengaluru and across India | Safeknap",
  description:
    "Search published PG accommodations by city, rent, room sharing, amenities and your planned stay dates.",
};

const amenityOptions = [
  { slug: "wifi", label: "High-speed Wi-Fi" },
  { slug: "laundry", label: "Laundry & housekeeping" },
  { slug: "parking", label: "Parking" },
  { slug: "security", label: "Entry security" },
  { slug: "study_area", label: "Study area" },
  { slug: "power_backup", label: "Power backup" },
];

export default function ExplorePage(props: PageProps<"/pgs">) {
  return (
    <div className="stitch-theme stitch-explore-page">
      <SiteHeader variant="stitch-explore" />
      <main className="listing-page stitch-explore-main">
        <Suspense fallback={<SearchLoading />}>
          <SearchExperience searchParams={props.searchParams} />
        </Suspense>
      </main>
      <SiteFooter variant="stitch-search" />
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

async function PropertyResults({ filters }: { filters: ListingFilters }) {
  const results = await searchPublishedProperties(filters);
  const favouriteState = await getFavouriteState(
    results.items
      .filter((property) => !property.isDemo)
      .map((property) => property.id),
  );
  const activeFilters = getActiveFilterChips(filters);
  const listingType = results.isDemo ? "Sample" : "Published";
  const title =
    results.total === 0
      ? `${filters.city} Stays — No Matching Listings`
      : `${filters.city} Stays — ${results.total} ${listingType} ${results.total === 1 ? "Listing" : "Listings"} Shown`;
  const sidebar = (
    <ResponsiveFilterPanel activeFilterCount={activeFilters.length}>
      <div className="filter-panel-heading">
        <h2>Filters</h2>
        <Link href={`/pgs?city=${encodeURIComponent(filters.city)}`}>
          Reset all
        </Link>
      </div>
      <form id="listing-filter-form" action="/pgs" method="get" className="filter-form">
        <input type="hidden" name="city" value={filters.city} />
        <input type="hidden" name="locality" value={filters.locality ?? ""} />
        <input type="hidden" name="stayMode" value={filters.stayMode ?? ""} />
        <input type="hidden" name="moveInDate" value={filters.moveInDate ?? ""} />
        <input
          type="hidden"
          name="expectedMoveOutDate"
          value={filters.expectedMoveOutDate ?? ""}
        />
        <BudgetFilter filters={filters} />
        <fieldset className="stitch-filter-section">
          <legend>Room occupancy</legend>
          <RadioOption
            name="occupancy"
            value=""
            label="Any room setup"
            checked={!filters.occupancy}
          />
          <RadioOption name="occupancy" value="single" label="Single / Private room" checked={filters.occupancy === "single"} />
          <RadioOption name="occupancy" value="double" label="Twin sharing" checked={filters.occupancy === "double"} />
          <RadioOption name="occupancy" value="triple" label="Triple sharing / Dorm" checked={filters.occupancy === "triple"} />
          <RadioOption name="occupancy" value="four_sharing" label="Four sharing" checked={filters.occupancy === "four_sharing"} />
        </fieldset>
        <fieldset className="stitch-filter-section">
          <legend>Gender preference</legend>
          <RadioOption name="gender" value="" label="Any preference" checked={!filters.gender} />
          <RadioOption name="gender" value="men_only" label="Boys only" checked={filters.gender === "men_only"} />
          <RadioOption name="gender" value="women_only" label="Girls only" checked={filters.gender === "women_only"} />
          <RadioOption name="gender" value="co_living" label="Co-living" checked={filters.gender === "co_living"} />
        </fieldset>
        <fieldset className="stitch-filter-section">
          <legend>Food &amp; amenities</legend>
          <RadioOption name="food" value="" label="Any food plan" checked={!filters.food} />
          <RadioOption name="food" value="included" label="Meals included" checked={filters.food === "included"} />
          <RadioOption name="food" value="excluded" label="Food not included" checked={filters.food === "excluded"} />
          <fieldset className="stitch-filter-nested">
            <legend>Room &amp; property features</legend>
            <RadioOption name="airConditioned" value="" label="Any AC setup" checked={filters.airConditioned === undefined} />
            <RadioOption name="airConditioned" value="true" label="Air conditioning" checked={filters.airConditioned === true} />
            <RadioOption name="airConditioned" value="false" label="Non-AC" checked={filters.airConditioned === false} />
            <RadioOption name="furnishing" value="" label="Any furnishing" checked={!filters.furnishing} />
            <RadioOption name="furnishing" value="furnished" label="Furnished" checked={filters.furnishing === "furnished"} />
            <RadioOption name="furnishing" value="semi_furnished" label="Semi-furnished" checked={filters.furnishing === "semi_furnished"} />
            {amenityOptions.map((amenity) => (
              <label className="check-option" key={amenity.slug}>
                <input
                  type="checkbox"
                  name="amenities"
                  value={amenity.slug}
                  defaultChecked={filters.amenities.includes(amenity.slug)}
                />
                <span>{amenity.label}</span>
              </label>
            ))}
            <label className="check-option">
              <input
                type="checkbox"
                name="attachedBathroom"
                value="true"
                defaultChecked={filters.attachedBathroom === true}
              />
              <span>Attached bathroom</span>
            </label>
          </fieldset>
          <label className="stitch-audience-filter">
            <span>Who is this home for?</span>
            <select name="audience" defaultValue={filters.audience ?? ""}>
              <option value="">Anyone</option>
              <option value="student">Students</option>
              <option value="working_professional">Working professionals</option>
            </select>
          </label>
        </fieldset>
        <fieldset className="stitch-filter-section">
          <legend>Availability</legend>
          <p className="availability-disclosure">
            Choose a move-in date above to see recently verified availability.
          </p>
        </fieldset>
        <div className="filter-actions">
          <button type="submit" className="primary-button">Apply filters</button>
        </div>
      </form>
    </ResponsiveFilterPanel>
  );

  return (
    <ExploreViewSwitcher
      title={title}
      activeFilters={activeFilters}
      selectedSort={filters.sort}
      locationQuery={`${filters.locality ? `${filters.locality}, ` : ""}${filters.city}`}
      sidebar={sidebar}
    >
      {results.items.length > 0 ? (
        <>
          <div className="stitch-results-list">
            {results.items.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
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
  return (
    <fieldset className="stitch-filter-section stitch-budget-filter">
      <legend>Monthly budget (₹)</legend>
      <div className="stitch-budget-labels">
        <label>
          <span className="sr-only">Minimum monthly rent</span>
          <input
            name="minRent"
            type="number"
            min={0}
            max={10_000_000}
            step={500}
            placeholder="No min"
            defaultValue={filters.minRent ?? ""}
          />
        </label>
        <span aria-hidden="true">—</span>
        <label>
          <span className="sr-only">Maximum monthly rent</span>
          <input
            name="maxRent"
            type="number"
            min={0}
            max={10_000_000}
            step={500}
            placeholder="No max"
            defaultValue={filters.maxRent ?? ""}
          />
        </label>
      </div>
    </fieldset>
  );
}

function RadioOption({
  name,
  value,
  label,
  checked,
}: {
  name: string;
  value: string;
  label: string;
  checked: boolean;
}) {
  return (
    <label className="check-option">
      <input type="radio" name={name} value={value} defaultChecked={checked} />
      <span>{label}</span>
    </label>
  );
}

function paginationHref(filters: ListingFilters, page: number) {
  const params = new URLSearchParams({
    city: filters.city,
    sort: filters.sort,
    page: String(page),
  });
  if (filters.stayMode) params.set("stayMode", filters.stayMode);
  if (filters.locality) params.set("locality", filters.locality);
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
  | "stayMode"
  | "budget"
  | "gender"
  | "audience"
  | "occupancy"
  | "airConditioned"
  | "furnishing"
  | "food"
  | "dates"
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

  if (filters.locality) add(filters.locality, "locality");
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
  if (filters.occupancy) {
    add(
      filters.occupancy === "single"
        ? "Private room"
        : filters.occupancy === "double"
          ? "2 sharing"
          : filters.occupancy === "triple"
            ? "3 sharing"
            : "4 sharing",
      "occupancy",
    );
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
