"use client";

import { useRef, useState } from "react";

const minimumRent = 6_000;
const maximumRent = 35_000;
const defaultRent = 22_000;

export function BudgetRangeFilter({ maxRent }: { maxRent?: number }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const initialValue = Math.max(
    minimumRent,
    Math.min(maxRent ?? defaultRent, maximumRent),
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
        aria-label="Maximum monthly rent"
        aria-valuetext={`Up to ₹${value.toLocaleString("en-IN")}`}
        className="stitch-budget-range"
        max={maximumRent}
        min={minimumRent}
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
        step={500}
        type="range"
        value={value}
      />
      {maxRent !== undefined && !hasChanged && (
        <input type="hidden" name="maxRent" value={maxRent} />
      )}
      {hasChanged && value < maximumRent && (
        <input type="hidden" name="maxRent" value={value} />
      )}
    </>
  );
}
