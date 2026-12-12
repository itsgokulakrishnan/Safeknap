"use client";

import { CalendarDays, MapPin, Search, Users } from "lucide-react";
import { useState } from "react";

type PgSearchFormProps = {
  variant?: "hero" | "compact";
  city?: string;
  locality?: string;
  moveInDate?: string;
  expectedMoveOutDate?: string;
  occupancy?: string;
};

const occupancyOptions = [
  ["", "Any sharing"],
  ["single", "Single occupancy"],
  ["double", "Double sharing"],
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

export function PgSearchForm({
  variant = "hero",
  city = "Bengaluru",
  locality = "",
  moveInDate = "",
  expectedMoveOutDate = "",
  occupancy = "",
}: PgSearchFormProps) {
  const id = `pg-search-${variant}`;
  const [selectedMoveInDate, setSelectedMoveInDate] = useState(moveInDate);
  const [selectedMoveOutDate, setSelectedMoveOutDate] =
    useState(expectedMoveOutDate);
  const [stayDuration, setStayDuration] = useState(() =>
    getStayDuration(moveInDate, expectedMoveOutDate),
  );

  return (
    <form
      key={`${variant}-${city}-${locality}-${moveInDate}-${expectedMoveOutDate}-${occupancy}`}
      action="/pgs"
      method="get"
      className={`pg-search-form pg-search-form-${variant}`}
    >
      <label className="pg-search-field" htmlFor={`${id}-city`}>
        <span className="pg-search-field-icon"><MapPin size={18} /></span>
        <span>
          <span className="pg-search-label">City</span>
          <input
            id={`${id}-city`}
            name="city"
            type="text"
            maxLength={80}
            autoComplete="address-level2"
            defaultValue={city}
            placeholder="Where are you looking?"
            required
          />
        </span>
      </label>

      <label className="pg-search-field" htmlFor={`${id}-locality`}>
        <span className="pg-search-field-icon"><MapPin size={18} /></span>
        <span>
          <span className="pg-search-label">Neighbourhood</span>
          <input
            id={`${id}-locality`}
            name="locality"
            type="search"
            maxLength={80}
            defaultValue={locality}
            placeholder="Area or landmark"
          />
        </span>
      </label>

      <label className="pg-search-field" htmlFor={`${id}-move-in`}>
        <span className="pg-search-field-icon"><CalendarDays size={18} /></span>
        <span>
          <span className="pg-search-label">Move-in date</span>
          <input
            id={`${id}-move-in`}
            name="moveInDate"
            type="date"
            value={selectedMoveInDate}
            onChange={(event) => {
              const value = event.currentTarget.value;
              setSelectedMoveInDate(value);
              setSelectedMoveOutDate(
                stayDuration && stayDuration !== "custom"
                  ? addMonths(value, Number(stayDuration))
                  : "",
              );
              if (!stayDuration || stayDuration === "custom") {
                setStayDuration("");
              }
            }}
          />
        </span>
      </label>

      <label className="pg-search-field" htmlFor={`${id}-move-out`}>
        <span className="pg-search-field-icon"><CalendarDays size={18} /></span>
        <span>
          <span className="pg-search-label">Check-out / end date</span>
          <input
            id={`${id}-move-out`}
            name="expectedMoveOutDate"
            type="date"
            min={selectedMoveInDate || undefined}
            value={selectedMoveOutDate}
            onChange={(event) => {
              const value = event.currentTarget.value;
              setSelectedMoveOutDate(value);
              setStayDuration(getStayDuration(selectedMoveInDate, value));
            }}
          />
        </span>
      </label>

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

      <label className="pg-search-field" htmlFor={`${id}-occupancy`}>
        <span className="pg-search-field-icon"><Users size={18} /></span>
        <span>
          <span className="pg-search-label">Room sharing</span>
          <select
            id={`${id}-occupancy`}
            name="occupancy"
            defaultValue={occupancy}
          >
            {occupancyOptions.map(([value, label]) => (
              <option value={value} key={value}>{label}</option>
            ))}
          </select>
        </span>
      </label>

      <button className="pg-search-submit" type="submit">
        <Search size={18} />
        <span>Search PGs</span>
      </button>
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
