"use client";

import { useRef, useState } from "react";
import type { StayMode } from "@/lib/listing-filters";

const rentRanges: Record<StayMode, { minimum: number; maximum: number; initial: number; step: number; unit: string }> = {
  daily: { minimum: 200, maximum: 5_000, initial: 2_500, step: 100, unit: "night" },
  weekly: { minimum: 1_000, maximum: 25_000, initial: 12_000, step: 500, unit: "week" },
  monthly: { minimum: 6_000, maximum: 35_000, initial: 22_000, step: 500, unit: "month" },
  long_term: { minimum: 6_000, maximum: 35_000, initial: 22_000, step: 500, unit: "month" },
};

export function BudgetRangeFilter({
  maxRent,
  stayMode = "monthly",
}: {
  maxRent?: number;
  stayMode?: StayMode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const range = rentRanges[stayMode];
  const initialValue = Math.max(
    range.minimum,
    Math.min(maxRent ?? range.initial, range.maximum),
  );
  const [value, setValue] = useState(initialValue);
  const [hasChanged, setHasChanged] = useState(false);

  function submitRange() {
    setHasChanged(true);
    window.setTimeout(() => inputRef.current?.form?.requestSubmit(), 0);
  }

  return (
    <>
      <input
        aria-label={`Maximum rent per ${range.unit}`}
        aria-valuetext={`Up to ₹${value.toLocaleString("en-IN")}`}
        className="stitch-budget-range"
        max={range.maximum}
        min={range.minimum}
        onChange={(event) => {
          setValue(Number(event.currentTarget.value));
          setHasChanged(true);
        }}
        onKeyUp={(event) => {
          const rangeKeys = [
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "End",
            "Home",
            "PageDown",
            "PageUp",
          ];
          if (rangeKeys.includes(event.key)) {
            submitRange();
          }
        }}
        onPointerUp={submitRange}
        ref={inputRef}
        step={range.step}
        type="range"
        value={value}
      />
      {maxRent !== undefined && !hasChanged && (
        <input type="hidden" name="maxRent" value={maxRent} />
      )}
      {hasChanged && value < range.maximum && (
        <input type="hidden" name="maxRent" value={value} />
      )}
    </>
  );
}
