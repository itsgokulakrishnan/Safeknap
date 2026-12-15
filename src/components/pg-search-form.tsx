"use client";

import {
  Building2,
  CalendarDays,
  MapPin,
  Search,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { localitySuggestions } from "@/lib/discovery-content";
import type { ListingFilters, StayMode } from "@/lib/listing-filters";

type PgSearchFormProps = {
  variant?: "home" | "hero" | "compact";
  city?: string;
  locality?: string;
  moveInDate?: string;
  expectedMoveOutDate?: string;
  occupancy?: string;
  gender?: string;
  stayMode?: StayMode;
  preservedFilters?: Partial<ListingFilters>;
};

const occupancyOptions = [
  ["", "Any sharing"],
  ["single", "Single occupancy"],
  ["double", "Double sharing"],
  ["triple", "Triple sharing"],
  ["four_sharing", "Four sharing"],
] as const;

const homeOccupancyOptions = [
  ["", "Any occupancy"],
  ["single", "Private · 1 guest"],
  ["double", "Twin · 2 guests"],
  ["triple", "Triple sharing"],
  ["four_sharing", "Four sharing"],
] as const;

const stayDurationOptions = [
  ["1", "1 month"],
  ["3", "3 months"],
  ["6", "6 months"],
  ["12", "1 year"],
  ["24", "2 years"],
] as const;

const stayModes = [
  { mode: "daily", label: "Daily", duration: "1–6 nights" },
  { mode: "weekly", label: "Weekly", duration: "7–29 nights" },
  { mode: "monthly", label: "Monthly", duration: "30+ days" },
  { mode: "long_term", label: "Other", duration: "3–12 months" },
] as const satisfies readonly {
  mode: StayMode;
  label: string;
  duration: string;
}[];

export function PgSearchForm({
  variant = "hero",
  city = "Bengaluru",
  locality = "",
  moveInDate = "",
  expectedMoveOutDate = "",
  occupancy = "",
  gender = "",
  stayMode: initialStayMode,
  preservedFilters,
}: PgSearchFormProps) {
  const isHomepageSearch = variant === "home";
  const isCompactSearch = variant === "compact";
  const id = `pg-search-${variant}`;
  const [selectedMoveInDate, setSelectedMoveInDate] = useState(moveInDate);
  const [selectedMoveOutDate, setSelectedMoveOutDate] =
    useState(expectedMoveOutDate);
  const [stayDuration, setStayDuration] = useState(() =>
    getStayDuration(moveInDate, expectedMoveOutDate),
  );
  const [stayMode, setStayMode] = useState<
    StayMode | "custom"
  >(() =>
    moveInDate && expectedMoveOutDate
      ? getStayMode(moveInDate, expectedMoveOutDate)
      : initialStayMode ?? "custom",
  );
  const [localityValue, setLocalityValue] = useState(locality);
  const [isLocalitySuggestionsOpen, setIsLocalitySuggestionsOpen] =
    useState(false);
  const [activeLocalityIndex, setActiveLocalityIndex] = useState(-1);
  const localityListId = `${id}-localities`;
  const localityQuery = localityValue.trim().toLowerCase();
  const matchingLocalities = localityQuery
    ? localitySuggestions.filter((area) =>
        area.toLowerCase().startsWith(localityQuery),
      )
    : [];

  function selectStayMode(mode: "daily" | "weekly" | "monthly" | "long_term") {
    setStayMode(mode);
    if (mode === "daily") {
      setStayDuration("custom");
      setSelectedMoveOutDate(
        selectedMoveInDate ? addDays(selectedMoveInDate, 1) : "",
      );
      return;
    }
    if (mode === "weekly") {
      setStayDuration("custom");
      setSelectedMoveOutDate(
        selectedMoveInDate ? addDays(selectedMoveInDate, 7) : "",
      );
      return;
    }
    setStayDuration(mode === "monthly" ? "1" : "12");
    setSelectedMoveOutDate(
      selectedMoveInDate
        ? addMonths(selectedMoveInDate, mode === "monthly" ? 1 : 12)
        : "",
    );
  }

  function selectLocality(area: string) {
    setLocalityValue(area);
    setIsLocalitySuggestionsOpen(false);
    setActiveLocalityIndex(-1);
  }

  return (
    <form
      key={`${variant}-${city}-${locality}-${moveInDate}-${expectedMoveOutDate}-${occupancy}-${gender}-${initialStayMode ?? ""}`}
      action="/pgs"
      method="get"
      className={`pg-search-form pg-search-form-${variant}`}
    >
      {stayMode !== "custom" && (
        <input type="hidden" name="stayMode" value={stayMode} />
      )}
      {isCompactSearch && (
        <>
          <input
            type="hidden"
            name="expectedMoveOutDate"
            value={selectedMoveOutDate}
          />
          {(preservedFilters?.occupancy ?? occupancy) && (
            <input
              type="hidden"
              name="occupancy"
              value={preservedFilters?.occupancy ?? occupancy}
            />
          )}
          {(preservedFilters?.gender ?? gender) && (
            <input
              type="hidden"
              name="gender"
              value={preservedFilters?.gender ?? gender}
            />
          )}
          {preservedFilters?.minRent !== undefined && (
            <input type="hidden" name="minRent" value={preservedFilters.minRent} />
          )}
          {preservedFilters?.maxRent !== undefined && (
            <input type="hidden" name="maxRent" value={preservedFilters.maxRent} />
          )}
          {preservedFilters?.audience && (
            <input type="hidden" name="audience" value={preservedFilters.audience} />
          )}
          {preservedFilters?.airConditioned !== undefined && (
            <input
              type="hidden"
              name="airConditioned"
              value={String(preservedFilters.airConditioned)}
            />
          )}
          {preservedFilters?.attachedBathroom !== undefined && (
            <input
              type="hidden"
              name="attachedBathroom"
              value={String(preservedFilters.attachedBathroom)}
            />
          )}
          {preservedFilters?.food && (
            <input type="hidden" name="food" value={preservedFilters.food} />
          )}
          {preservedFilters?.furnishing && (
            <input
              type="hidden"
              name="furnishing"
              value={preservedFilters.furnishing}
            />
          )}
          {preservedFilters?.amenities?.map((amenity) => (
            <input type="hidden" name="amenities" value={amenity} key={amenity} />
          ))}
          <input
            type="hidden"
            name="sort"
            value={preservedFilters?.sort ?? "relevance"}
          />
        </>
      )}
      {isHomepageSearch && (
        <input type="hidden" name="city" defaultValue={city} />
      )}
      {isCompactSearch && (
        <input type="hidden" name="city" value={city} />
      )}
      {!isCompactSearch && (
        <div className="stay-mode-selector" role="tablist" aria-label="Stay duration">
          {stayModes.map(({ mode, label, duration }) => (
            <button
              type="button"
              role="tab"
              aria-selected={stayMode === mode}
              className={stayMode === mode ? "is-active" : ""}
              onClick={() => selectStayMode(mode)}
              key={mode}
            >
              <span>{label}</span>
              <span>{duration}</span>
            </button>
          ))}
        </div>
      )}
      {!isHomepageSearch && !isCompactSearch && (
        <label className="pg-search-field" htmlFor={`${id}-city`}>
          <span className="pg-search-field-icon"><MapPin size={18} /></span>
          <span>
            <span className="pg-search-label">City</span>
            <Input
              id={`${id}-city`}
              name="city"
              type="text"
              maxLength={80}
              autoComplete="address-level2"
              defaultValue={city}
              placeholder="Where are you looking?"
              required
              className="h-auto border-0 bg-transparent px-0 py-0 text-[13px] shadow-none ring-0"
            />
          </span>
        </label>
      )}

      <label className="pg-search-field" htmlFor={`${id}-locality`}>
        <span className="pg-search-field-icon"><MapPin size={18} /></span>
        <span>
          <span className="pg-search-label">
            {isHomepageSearch
              ? "Locality, IT park, or metro"
              : isCompactSearch
                ? `Edit ${city} locality`
                : "Neighbourhood"}
          </span>
          <div className="pg-locality-autocomplete">
            <Input
              id={`${id}-locality`}
              name="locality"
              type="text"
              autoComplete="off"
              maxLength={80}
              value={localityValue}
              placeholder={
                isHomepageSearch
                  ? "Indiranagar, Koramangala, HSR..."
                  : isCompactSearch
                    ? "Locality"
                    : "Area or landmark"
              }
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={
                isLocalitySuggestionsOpen && matchingLocalities.length > 0
              }
              aria-controls={
                isLocalitySuggestionsOpen && matchingLocalities.length > 0
                  ? localityListId
                  : undefined
              }
              aria-activedescendant={
                isLocalitySuggestionsOpen && activeLocalityIndex >= 0
                  ? `${localityListId}-option-${activeLocalityIndex}`
                  : undefined
              }
              onChange={(event) => {
                setLocalityValue(event.currentTarget.value);
                setIsLocalitySuggestionsOpen(true);
                setActiveLocalityIndex(-1);
              }}
              onFocus={() => {
                if (matchingLocalities.length > 0) {
                  setIsLocalitySuggestionsOpen(true);
                }
              }}
              onBlur={() => {
                setIsLocalitySuggestionsOpen(false);
                setActiveLocalityIndex(-1);
              }}
              onKeyDown={(event) => {
                if (
                  event.key === "ArrowDown" &&
                  matchingLocalities.length > 0
                ) {
                  event.preventDefault();
                  setIsLocalitySuggestionsOpen(true);
                  setActiveLocalityIndex((current) =>
                    current >= matchingLocalities.length - 1
                      ? 0
                      : current + 1,
                  );
                } else if (
                  event.key === "ArrowUp" &&
                  matchingLocalities.length > 0
                ) {
                  event.preventDefault();
                  setIsLocalitySuggestionsOpen(true);
                  setActiveLocalityIndex((current) =>
                    current <= 0
                      ? matchingLocalities.length - 1
                      : current - 1,
                  );
                } else if (
                  event.key === "Enter" &&
                  isLocalitySuggestionsOpen &&
                  activeLocalityIndex >= 0
                ) {
                  event.preventDefault();
                  selectLocality(matchingLocalities[activeLocalityIndex]);
                } else if (event.key === "Escape") {
                  setIsLocalitySuggestionsOpen(false);
                  setActiveLocalityIndex(-1);
                }
              }}
              className="h-auto border-0 bg-transparent px-0 py-0 text-[13px] shadow-none ring-0"
            />
            {isLocalitySuggestionsOpen && matchingLocalities.length > 0 && (
              <ul
                id={localityListId}
                className="pg-locality-suggestions"
                role="listbox"
                aria-label="Area suggestions"
              >
                {matchingLocalities.map((area, index) => (
                  <li
                    id={`${localityListId}-option-${index}`}
                    className={
                      index === activeLocalityIndex
                        ? "pg-locality-suggestion is-active"
                        : "pg-locality-suggestion"
                    }
                    role="option"
                    aria-selected={index === activeLocalityIndex}
                    key={area}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectLocality(area)}
                  >
                    {area}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </span>
      </label>

      <label className="pg-search-field" htmlFor={`${id}-move-in`}>
        <span className="pg-search-field-icon"><CalendarDays size={18} /></span>
        <span>
          <span className="pg-search-label">
            {isHomepageSearch
              ? "Check-in"
              : isCompactSearch
                ? "Edit move-in date"
                : "Move-in date"}
          </span>
          <Input
            id={`${id}-move-in`}
            name="moveInDate"
            type="date"
            value={selectedMoveInDate}
            className="h-auto border-0 bg-transparent px-0 py-0 text-[13px] shadow-none ring-0"
            onChange={(event) => {
              const value = event.currentTarget.value;
              setSelectedMoveInDate(value);
              setStayMode(
                stayDuration === "12"
                  ? "long_term"
                  : stayDuration === "1"
                    ? "monthly"
                    : stayMode,
              );
              if (stayMode === "daily") {
                setSelectedMoveOutDate(value ? addDays(value, 1) : "");
                setStayDuration("custom");
              } else if (stayMode === "weekly") {
                setSelectedMoveOutDate(value ? addDays(value, 7) : "");
                setStayDuration("custom");
              } else if (stayMode === "monthly") {
                setSelectedMoveOutDate(value ? addMonths(value, 1) : "");
                setStayDuration("1");
              } else if (stayMode === "long_term") {
                setSelectedMoveOutDate(value ? addMonths(value, 12) : "");
                setStayDuration("12");
              } else {
                setSelectedMoveOutDate(
                  stayDuration && stayDuration !== "custom"
                    ? addMonths(value, Number(stayDuration))
                    : "",
                );
              }
            }}
          />
        </span>
      </label>

      {isCompactSearch ? (
        <label className="pg-search-field" htmlFor={`${id}-stay-mode`}>
          <span className="pg-search-field-icon"><CalendarDays size={18} /></span>
          <span>
            <span className="pg-search-label">Stay duration</span>
            <select
              id={`${id}-stay-mode`}
              value={stayMode === "custom" ? "" : stayMode}
              onChange={(event) => {
                const selectedMode = stayModes.find(
                  ({ mode }) => mode === event.currentTarget.value,
                )?.mode;
                if (selectedMode) {
                  selectStayMode(selectedMode);
                } else {
                  setStayMode("custom");
                  setStayDuration("");
                  setSelectedMoveOutDate("");
                }
              }}
            >
              <option value="">Flexible dates</option>
              {stayModes.map(({ mode, label, duration }) => (
                <option value={mode} key={mode}>
                  {label} · {duration}
                </option>
              ))}
            </select>
          </span>
        </label>
      ) : (
        <label className="pg-search-field" htmlFor={`${id}-move-out`}>
          <span className="pg-search-field-icon"><CalendarDays size={18} /></span>
          <span>
            <span className="pg-search-label">
              {isHomepageSearch ? "Check-out" : "Check-out / end date"}
            </span>
            <Input
              id={`${id}-move-out`}
              name="expectedMoveOutDate"
              type="date"
              min={selectedMoveInDate || undefined}
              value={selectedMoveOutDate}
              className="h-auto border-0 bg-transparent px-0 py-0 text-[13px] shadow-none ring-0"
              onChange={(event) => {
                const value = event.currentTarget.value;
                setSelectedMoveOutDate(value);
                setStayDuration(getStayDuration(selectedMoveInDate, value));
                setStayMode(getStayMode(selectedMoveInDate, value));
              }}
            />
          </span>
        </label>
      )}

      {!isHomepageSearch && !isCompactSearch && (
        <label className="pg-search-field" htmlFor={`${id}-stay-duration`}>
          <span className="pg-search-field-icon"><CalendarDays size={18} /></span>
          <span>
            <span className="pg-search-label">Length of stay</span>
            <select
              id={`${id}-stay-duration`}
              value={stayDuration}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setStayDuration(value);
                setStayMode(
                  value === "1"
                    ? "monthly"
                    : value === "12"
                      ? "long_term"
                      : "custom",
                );
                setSelectedMoveOutDate(
                  value && value !== "custom" && selectedMoveInDate
                    ? addMonths(selectedMoveInDate, Number(value))
                    : value === "custom"
                      ? selectedMoveOutDate
                      : "",
                );
              }}
            >
              <option value="">Flexible dates</option>
              <option value="custom" disabled>Custom dates</option>
              {stayDurationOptions.map(([value, label]) => (
                <option value={value} key={value}>{label}</option>
              ))}
            </select>
          </span>
        </label>
      )}

      {!isCompactSearch && <label className="pg-search-field" htmlFor={`${id}-occupancy`}>
        <span className="pg-search-field-icon"><Users size={18} /></span>
        <span>
          <span className="pg-search-label">
            {isHomepageSearch ? "Guests & occupancy" : "Room sharing"}
          </span>
          <select
            id={`${id}-occupancy`}
            name="occupancy"
            defaultValue={occupancy}
          >
            {(isHomepageSearch ? homeOccupancyOptions : occupancyOptions).map(([value, label]) => (
              <option value={value} key={value}>{label}</option>
            ))}
          </select>
        </span>
      </label>}

      {!isCompactSearch && <label className="pg-search-field" htmlFor={`${id}-gender`}>
        <span className="pg-search-field-icon"><Building2 size={18} /></span>
        <span>
          <span className="pg-search-label">
            {isHomepageSearch ? "Accommodation type" : "Accommodation preference"}
          </span>
          <select id={`${id}-gender`} name="gender" defaultValue={gender}>
            <option value="">{isHomepageSearch ? "All stay types" : "All PG types"}</option>
            <option value="men_only">Men&apos;s PG</option>
            <option value="women_only">Women&apos;s PG</option>
            <option value="co_living">Co-living</option>
          </select>
        </span>
      </label>}

      <Button className="pg-search-submit" type="submit" size="lg">
        <Search size={18} />
        <span>
          {isHomepageSearch
            ? "Search Stays"
            : isCompactSearch
              ? "Update"
              : "Search PGs"}
        </span>
      </Button>
    </form>
  );
}

function getStayDuration(moveInDate: string, moveOutDate: string) {
  if (!moveInDate || !moveOutDate) return "";
  const duration = stayDurationOptions.find(
    ([months]) => addMonths(moveInDate, Number(months)) === moveOutDate,
  );
  return duration?.[0] ?? "custom";
}

function getStayMode(
  moveInDate: string,
  moveOutDate: string,
): StayMode | "custom" {
  if (!moveInDate || !moveOutDate) return "custom";
  if (moveOutDate === addDays(moveInDate, 1)) return "daily";
  if (moveOutDate === addDays(moveInDate, 7)) return "weekly";
  if (moveOutDate === addMonths(moveInDate, 1)) return "monthly";
  if (moveOutDate === addMonths(moveInDate, 12)) return "long_term";
  return "custom";
}

function addDays(dateString: string, days: number) {
  if (!dateString) return "";
  const [year, month, day] = dateString.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1, day + days));
  return target.toISOString().slice(0, 10);
}

function addMonths(dateString: string, months: number) {
  if (!dateString) return "";
  const [year, month, day] = dateString.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}
