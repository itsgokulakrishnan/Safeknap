import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Search } from "lucide-react";
import { PropertyCard } from "@/components/property-card";
import { PgSearchForm } from "@/components/pg-search-form";
import { ResponsiveFilterPanel } from "@/components/responsive-filter-panel";
import { getFavouriteState } from "@/lib/favourites";
import { demoProperties } from "@/lib/demo-properties";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  parseListingFilters,
  type ListingFilters,
  type ListingSearchParams,
} from "@/lib/listing-filters";
import { searchPublishedProperties } from "@/lib/properties";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Explore PGs in Bengaluru and across India | Safeknap",
  description:
    "Search published PG accommodations by city, rent, room sharing, amenities and your planned stay dates.",
};

const amenityOptions = [
  { slug: "wifi", label: "Wi-Fi" },
  { slug: "laundry", label: "Laundry" },
  { slug: "parking", label: "Parking" },
  { slug: "security", label: "Entry security" },
  { slug: "study_area", label: "Study area" },
  { slug: "power_backup", label: "Power backup" },
];

export default function ExplorePage(props: PageProps<"/pgs">) {
  return (
    <>
      <SiteHeader />
      <main className="listing-page">
        <section className="listing-page-heading">
          <p className="eyebrow">FIND YOUR NEXT PG</p>
          <h1>Find a PG <em>with more clarity.</em></h1>
          <p>
            Compare areas, rooms and rent. Confirm availability directly with
            each property.
          </p>
        </section>
        <Suspense fallback={<SearchLoading />}>
          <SearchExperience searchParams={props.searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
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
  const amenities = filters?.amenities ?? [];
  const activeAdvancedFilterCount = filters
    ? [
        filters.audience !== undefined,
        filters.airConditioned !== undefined,
        filters.furnishing !== undefined,
        filters.food !== undefined,
        filters.amenities.length > 0,
        filters.attachedBathroom !== undefined,
      ].filter(Boolean).length
    : 0;
  const activeFilterCount = filters ? getActiveFilterLabels(filters).length : 0;

  return (
    <>
    <section className="listing-search-dock" aria-label="Search PGs">
      <PgSearchForm
        variant="compact"
        city={filters?.city ?? firstParam(rawParams.city) ?? "Bengaluru"}
        locality={filters?.locality ?? firstParam(rawParams.locality) ?? ""}
        moveInDate={filters?.moveInDate ?? ""}
        expectedMoveOutDate={filters?.expectedMoveOutDate ?? ""}
        occupancy={filters?.occupancy ?? ""}
        gender={filters?.gender ?? ""}
        stayMode={filters?.stayMode}
      />
      {filters?.stayMode && (
        <p className="stay-mode-disclosure">
          This selects your requested date range. Current listing prices are
          monthly; confirm the accepted stay length and availability directly
          with the property.
        </p>
      )}
    </section>
    <div className="listing-results-layout">
      <ResponsiveFilterPanel activeFilterCount={activeFilterCount}>
        <>
          <div className="filter-panel-heading">
            <div>
              <p className="eyebrow">MORE TO CONSIDER</p>
              <h2>Refine your results</h2>
            </div>
            <Search size={18} aria-hidden="true" />
          </div>
          <p className="filter-panel-context">
            Location, stay dates and room sharing are set in the search bar above.
          </p>
          <form id="listing-filter-form" action="/pgs" method="get" className="filter-form">
            {filters?.stayMode && (
              <input
                type="hidden"
                name="stayMode"
                value={filters.stayMode}
              />
            )}
            <input
              type="hidden"
              name="city"
              value={filters?.city ?? firstParam(rawParams.city) ?? "Bengaluru"}
            />
            <input
              type="hidden"
              name="locality"
              value={filters?.locality ?? firstParam(rawParams.locality) ?? ""}
            />
            <input
              type="hidden"
              name="moveInDate"
              value={filters?.moveInDate ?? ""}
            />
            <input
              type="hidden"
              name="expectedMoveOutDate"
              value={filters?.expectedMoveOutDate ?? ""}
            />
            <input
              type="hidden"
              name="occupancy"
              value={filters?.occupancy ?? ""}
            />
            <div className="filter-two-column">
              <label>
                <span>Min rent / month</span>
                <input
                  name="minRent"
                  type="number"
                  min={0}
                  max={10_000_000}
                  step={500}
                  placeholder="No min"
                  defaultValue={filters?.minRent ?? ""}
                />
              </label>
              <label>
                <span>Max rent / month</span>
                <input
                  name="maxRent"
                  type="number"
                  min={0}
                  max={10_000_000}
                  step={500}
                  placeholder="No max"
                  defaultValue={filters?.maxRent ?? ""}
                />
              </label>
            </div>
            <label>
              <span>Accommodation preference</span>
              <select name="gender" defaultValue={filters?.gender ?? ""}>
                <option value="">Any accommodation</option>
                <option value="men_only">Men-only PG</option>
                <option value="women_only">Women-only PG</option>
                <option value="co_living">Co-living</option>
              </select>
            </label>
            <details
              className="advanced-filter-options"
              open={activeAdvancedFilterCount > 0}
            >
              <summary>
                <span>Room features & amenities</span>
                {activeAdvancedFilterCount > 0 && (
                  <span className="advanced-filter-count">
                    {activeAdvancedFilterCount} selected
                  </span>
                )}
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <div className="advanced-filter-fields">
                <label>
                  <span>Who is this home for?</span>
                  <select name="audience" defaultValue={filters?.audience ?? ""}>
                    <option value="">Any resident</option>
                    <option value="student">Students</option>
                    <option value="working_professional">Working professionals</option>
                  </select>
                </label>
                <div className="filter-two-column">
                  <label>
                    <span>Air conditioning</span>
                    <select
                      name="airConditioned"
                      defaultValue={
                        filters?.airConditioned === undefined
                          ? ""
                          : String(filters.airConditioned)
                      }
                    >
                      <option value="">Any</option>
                      <option value="true">AC</option>
                      <option value="false">Non-AC</option>
                    </select>
                  </label>
                  <label>
                    <span>Furnishing</span>
                    <select name="furnishing" defaultValue={filters?.furnishing ?? ""}>
                      <option value="">Any</option>
                      <option value="furnished">Furnished</option>
                      <option value="semi_furnished">Semi-furnished</option>
                    </select>
                  </label>
                </div>
                <label>
                  <span>Food</span>
                  <select name="food" defaultValue={filters?.food ?? ""}>
                    <option value="">Any food plan</option>
                    <option value="included">Included in rent</option>
                    <option value="excluded">Not included in rent</option>
                  </select>
                </label>
                <fieldset className="amenity-filters">
                  <legend>Amenities</legend>
                  {amenityOptions.map((amenity) => (
                    <label className="check-option" key={amenity.slug}>
                      <input
                        type="checkbox"
                        name="amenities"
                        value={amenity.slug}
                        defaultChecked={amenities.includes(amenity.slug)}
                      />
                      <span>{amenity.label}</span>
                    </label>
                  ))}
                  <label className="check-option">
                    <input
                      type="checkbox"
                      name="attachedBathroom"
                      value="true"
                      defaultChecked={filters?.attachedBathroom === true}
                    />
                    <span>Attached bathroom</span>
                  </label>
                </fieldset>
              </div>
            </details>
            <p className="availability-disclosure">
              Move-in matches require a property availability update from the
              last 7 days. Your selected end date is a request, not a guarantee
              of availability for the full stay.
            </p>
            <div className="filter-actions">
              <Button type="submit" className="primary-button" size="lg">
                Apply filters
              </Button>
              <Link href="/pgs?city=Bengaluru" className="clear-filters">
                Clear filters
              </Link>
            </div>
          </form>
        </>
      </ResponsiveFilterPanel>

      <section className="results-panel" aria-live="polite">
        {!parsed.success && (
          <div className="service-state error-state" role="alert">
            <h2>Check those filters</h2>
            <p>{parsed.error.issues[0]?.message ?? "One or more filters are invalid."}</p>
          </div>
        )}

        {filters && (
          <Suspense fallback={<SearchLoading />}>
            <PropertyResults filters={filters} />
          </Suspense>
        )}
      </section>
    </div>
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
  const firstResult = results.total === 0 ? 0 : (filters.page - 1) * results.pageSize + 1;
  const lastResult = Math.min(filters.page * results.pageSize, results.total);
  const activeFilters = getActiveFilterLabels(filters);
  const countLabel =
    results.total === 0
      ? results.isDemo
        ? "No sample homes match these filters."
        : "No published homes match these filters."
      : results.isDemo
        ? `Showing ${firstResult}–${lastResult} of ${results.total} sample ${results.total === 1 ? "listing" : "listings"}`
        : `Showing ${firstResult}–${lastResult} of ${results.total} published ${results.total === 1 ? "home" : "homes"}`;
  const browseNeighbourhoods =
    results.isDemo &&
    filters.city.toLocaleLowerCase() === "bengaluru" &&
    !filters.locality
      ? [...new Set(demoProperties.map((property) => property.locality))]
      : [];

  return (
    <>
      <div className="results-topline">
        <div>
          <p className="eyebrow">
            {results.isDemo ? "SAMPLE SEARCH DATA" : "PUBLISHED PG STAYS"}
          </p>
          <h2>{filters.locality || filters.city}</h2>
          <p className="results-count">{countLabel}</p>
        </div>
        <label className="results-sort" htmlFor="results-sort">
          <span>Sort by</span>
          <select
            id="results-sort"
            form="listing-filter-form"
            name="sort"
            defaultValue={filters.sort}
          >
            <option value="relevance">Recommended</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="newest">{results.isDemo ? "Sample order" : "Recently added"}</option>
          </select>
        </label>
      </div>
      {activeFilters.length > 0 && (
        <div className="active-filter-summary" aria-label="Applied search filters">
          <span className="active-filter-title">FILTERS APPLIED</span>
          <ul>
            {activeFilters.map((filter, index) => (
              <li key={`${filter}-${index}`}>{filter}</li>
            ))}
          </ul>
          <span className="active-filter-hint">Adjust these in the filter panel.</span>
        </div>
      )}
      {browseNeighbourhoods.length > 0 && (
        <nav className="neighbourhood-browse" aria-label="Browse sample Bengaluru neighbourhoods">
          <div className="neighbourhood-browse-heading">
            <p className="eyebrow">EXPLORE BY AREA</p>
            <span>Start with a neighbourhood</span>
          </div>
          <div className="neighbourhood-browse-links">
            {browseNeighbourhoods.map((locality) => (
              <Link
                href={paginationHref({ ...filters, locality, page: 1 }, 1)}
                key={locality}
              >
                {locality}
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </nav>
      )}
      {results.items.length > 0 ? (
        <div className="property-grid">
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

function getActiveFilterLabels(filters: ListingFilters) {
  const labels: string[] = [];
  const money = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  if (filters.locality) labels.push(filters.locality);
  if (filters.minRent !== undefined || filters.maxRent !== undefined) {
    const min = filters.minRent === undefined ? "Any" : money(filters.minRent);
    const max = filters.maxRent === undefined ? "Any" : money(filters.maxRent);
    labels.push(`${min}–${max} / month`);
  }
  if (filters.gender) {
    labels.push(
      filters.gender === "men_only"
        ? "Men-only PG"
        : filters.gender === "women_only"
          ? "Women-only PG"
          : "Co-living",
    );
  }
  if (filters.audience) {
    labels.push(
      filters.audience === "student"
        ? "For students"
        : "For working professionals",
    );
  }
  if (filters.occupancy) {
    labels.push(
      filters.occupancy === "single"
        ? "Private room"
        : filters.occupancy === "double"
          ? "2 sharing"
          : filters.occupancy === "triple"
            ? "3 sharing"
            : "4 sharing",
    );
  }
  if (filters.airConditioned !== undefined) {
    labels.push(filters.airConditioned ? "AC" : "Non-AC");
  }
  if (filters.furnishing) {
    labels.push(filters.furnishing === "furnished" ? "Furnished" : "Semi-furnished");
  }
  if (filters.food) {
    labels.push(filters.food === "included" ? "Food included" : "Food excluded");
  }
  if (filters.moveInDate) labels.push(`Move-in ${filters.moveInDate}`);
  if (filters.expectedMoveOutDate) {
    labels.push(`Move-out ${filters.expectedMoveOutDate}`);
  }
  if (filters.attachedBathroom) labels.push("Attached bathroom");
  for (const slug of filters.amenities) {
    labels.push(amenityOptions.find((amenity) => amenity.slug === slug)?.label ?? slug);
  }

  return labels;
}

function SearchLoading() {
  return (
    <div className="service-state loading-state" role="status">
      <span className="loading-dot" />
      <p>Loading published homes…</p>
    </div>
  );
}
