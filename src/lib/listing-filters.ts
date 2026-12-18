import { z } from "zod";

const booleanParameter = z
  .enum(["true", "false"])
  .transform((value) => value === "true");

const stayModeParameter = z.enum(["daily", "weekly", "monthly", "long_term"]);
const accommodationTypeParameter = z.enum([
  "co_living",
  "pg_accommodation",
  "hostel",
  "serviced_apartment",
  "guest_house",
]);
const occupancyParameter = z.enum([
  "single",
  "double",
  "triple",
  "four_sharing",
]);
const multiValueParameters = new Set([
  "accommodationTypes",
  "occupancies",
  "amenities",
]);

const listingFilterSchema = z
  .object({
    city: z.string().trim().min(1).max(80).default("Bengaluru"),
    locality: z.string().trim().max(80).optional(),
    destinationPlaceId: z.string().trim().min(1).max(300).optional(),
    destinationSessionToken: z.string().uuid().optional(),
    distanceKm: z
      .enum(["1", "3", "5", "10", "15"])
      .transform(Number)
      .optional(),
    stayMode: stayModeParameter.optional(),
    accommodationTypes: z
      .array(accommodationTypeParameter)
      .max(5)
      .default(["co_living", "pg_accommodation"]),
    occupancies: z.array(occupancyParameter).max(4).default([]),
    minRent: z.coerce.number().int().min(0).max(10_000_000).optional(),
    maxRent: z.coerce.number().int().min(0).max(10_000_000).optional(),
    gender: z.enum(["men_only", "women_only", "co_living"]).optional(),
    audience: z.enum(["student", "working_professional"]).optional(),
    occupancy: z.enum(["single", "double", "triple", "four_sharing"]).optional(),
    airConditioned: booleanParameter.optional(),
    attachedBathroom: booleanParameter.optional(),
    food: z.enum(["included", "excluded"]).optional(),
    furnishing: z.enum(["furnished", "semi_furnished"]).optional(),
    availableNow: booleanParameter.optional(),
    moveInDate: z.iso.date().optional(),
    expectedMoveOutDate: z.iso.date().optional(),
    amenities: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
    sort: z
      .enum(["relevance", "price_asc", "price_desc", "newest", "distance_asc"])
      .default("relevance"),
    page: z.coerce.number().int().min(1).max(1000).default(1),
  })
  .refine(
    (filters) =>
      filters.minRent === undefined ||
      filters.maxRent === undefined ||
      filters.minRent <= filters.maxRent,
    {
      message: "Minimum rent cannot be greater than maximum rent.",
      path: ["maxRent"],
    },
  )
  .refine(
    (filters) =>
      !filters.expectedMoveOutDate ||
      (!!filters.moveInDate &&
        filters.expectedMoveOutDate > filters.moveInDate),
    {
      message: "Choose an end date after your move-in date.",
      path: ["expectedMoveOutDate"],
    },
  )
  .refine(
    (filters) =>
      !filters.moveInDate ||
      filters.moveInDate >= new Date().toISOString().slice(0, 10),
    {
      message: "Move-in date must be today or later.",
      path: ["moveInDate"],
    },
  )
  .refine(
    (filters) =>
      filters.destinationPlaceId !== undefined ||
      (filters.distanceKm === undefined && filters.sort !== "distance_asc"),
    {
      message: "Distance filters require a selected destination.",
      path: ["destinationPlaceId"],
    },
  );

export type ParsedListingFilters = z.infer<typeof listingFilterSchema>;
export type ListingFilters = Omit<
  ParsedListingFilters,
  "accommodationTypes" | "occupancies"
> & {
  accommodationTypes?: ParsedListingFilters["accommodationTypes"];
  occupancies?: ParsedListingFilters["occupancies"];
};
export type StayMode = z.infer<typeof stayModeParameter>;

export type ListingSearchParams = Record<
  string,
  string | string[] | undefined
>;

export function parseListingFilters(params: ListingSearchParams) {
  const normalized: Record<string, string | string[]> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    if (
      key === "accommodationTypesFilter" ||
      key === "preservedAirConditioned" ||
      key === "preservedFood"
    ) {
      continue;
    }
    if (key !== "city" && typeof value === "string" && value.trim() === "") {
      continue;
    }
    if (multiValueParameters.has(key)) {
      const values = Array.isArray(value) ? value : [value];
      const nonEmptyValues = values.filter((item) => item.trim() !== "");
      if (nonEmptyValues.length === 0) continue;
      normalized[key] = nonEmptyValues;
      continue;
    }
    if (Array.isArray(value)) {
      const nonEmptyValues = value.filter((item) => item.trim() !== "");
      if (nonEmptyValues.length === 0) continue;
      normalized[key] = nonEmptyValues;
      continue;
    }
    normalized[key] = value;
  }

  if (
    firstParam(params.accommodationTypesFilter) === "1" &&
    normalized.accommodationTypes === undefined
  ) {
    normalized.accommodationTypes = [];
  }
  if (
    normalized.airConditioned === undefined &&
    firstParam(params.preservedAirConditioned) === "false"
  ) {
    normalized.airConditioned = "false";
  }
  if (
    normalized.food === undefined &&
    firstParam(params.preservedFood) === "excluded"
  ) {
    normalized.food = "excluded";
  }

  return listingFilterSchema.safeParse(normalized);
}

export function getSelectedOccupancies(
  filters: Pick<ListingFilters, "occupancy" | "occupancies">,
) {
  return [
    ...new Set([
      ...(filters.occupancy ? [filters.occupancy] : []),
      ...(filters.occupancies ?? []),
    ]),
  ];
}

export function getAccommodationTypes(
  filters: Pick<ListingFilters, "accommodationTypes">,
) {
  return filters.accommodationTypes ?? [];
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
