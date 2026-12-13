import { z } from "zod";

const booleanParameter = z
  .enum(["true", "false"])
  .transform((value) => value === "true");

const stayModeParameter = z.enum(["daily", "weekly", "monthly", "long_term"]);

const listingFilterSchema = z
  .object({
    city: z.string().trim().min(1).max(80).default("Bengaluru"),
    locality: z.string().trim().max(80).optional(),
    stayMode: stayModeParameter.optional(),
    minRent: z.coerce.number().int().min(0).max(10_000_000).optional(),
    maxRent: z.coerce.number().int().min(0).max(10_000_000).optional(),
    gender: z.enum(["men_only", "women_only", "co_living"]).optional(),
    audience: z.enum(["student", "working_professional"]).optional(),
    occupancy: z.enum(["single", "double", "triple", "four_sharing"]).optional(),
    airConditioned: booleanParameter.optional(),
    attachedBathroom: booleanParameter.optional(),
    food: z.enum(["included", "excluded"]).optional(),
    furnishing: z.enum(["furnished", "semi_furnished"]).optional(),
    moveInDate: z.iso.date().optional(),
    expectedMoveOutDate: z.iso.date().optional(),
    amenities: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
    sort: z.enum(["relevance", "price_asc", "price_desc", "newest"]).default("relevance"),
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
  );

export type ListingFilters = z.infer<typeof listingFilterSchema>;
export type StayMode = z.infer<typeof stayModeParameter>;

export type ListingSearchParams = Record<
  string,
  string | string[] | undefined
>;

export function parseListingFilters(params: ListingSearchParams) {
  const normalized: Record<string, string | string[]> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    if (key !== "city" && typeof value === "string" && value.trim() === "") {
      continue;
    }
    if (key === "amenities") {
      const amenities = Array.isArray(value) ? value : [value];
      const nonEmptyAmenities = amenities.filter((item) => item.trim() !== "");
      if (nonEmptyAmenities.length === 0) continue;
      normalized[key] = nonEmptyAmenities;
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

  return listingFilterSchema.safeParse(normalized);
}
