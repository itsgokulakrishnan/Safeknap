import { CalendarDays, MapPin, Search, Users } from "lucide-react";

type PgSearchFormProps = {
  variant?: "hero" | "compact";
  city?: string;
  locality?: string;
  moveInDate?: string;
  occupancy?: string;
};

const occupancyOptions = [
  ["", "Any room sharing"],
  ["single", "Single occupancy"],
  ["double", "Double sharing"],
  ["triple", "Triple sharing"],
  ["four_sharing", "Four sharing"],
] as const;

export function PgSearchForm({
  variant = "hero",
  city = "Bengaluru",
  locality = "",
  moveInDate = "",
  occupancy = "",
}: PgSearchFormProps) {
  const id = `pg-search-${variant}`;

  return (
    <form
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
            defaultValue={moveInDate}
          />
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
