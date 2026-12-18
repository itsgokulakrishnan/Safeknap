import "server-only";
import { inArray } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { amenities, cities, localities } from "@/db/schema";

export const propertyTypes = [
  "Boys PG",
  "Girls PG",
  "Co-living",
  "Hostel",
  "Serviced Apartment",
  "Guest House",
] as const;

export const foodOptions = [
  "No food",
  "Breakfast only",
  "Breakfast and dinner",
  "All meals",
  "Meals included",
  "Vegetarian meals",
  "Meals available at extra cost",
] as const;

const propertyInputFields = z.object({
  name: z.string().trim().min(2).max(120),
  type: z.enum(propertyTypes),
  address: z.string().trim().min(3).max(180),
  addressLine2: z.string().trim().max(180).optional().default(""),
  landmark: z.string().trim().max(120).optional().default(""),
  locality: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pincode: z.string().trim().max(12),
  phone: z.string().trim().min(7).max(24),
  email: z.string().trim().email().max(254),
  description: z.string().trim().max(5000),
  shortDescription: z.string().trim().max(240).optional(),
  genderPreference: z.enum(["men_only", "women_only", "co_living"]).optional(),
  amenities: z.array(z.string().trim().min(1).max(60)).max(30),
  foodAvailability: z.enum(foodOptions),
  rules: z.string().trim().max(4000),
  facilities: z.string().trim().max(2000),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/),
  checkInUntil: z.string().regex(/^\d{2}:\d{2}$/),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/),
  cancellationPolicy: z.string().trim().max(2000).optional(),
  minimumStayValue: z.number().int().min(1).max(365),
  minimumStayUnit: z.enum(["nights", "months"]),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
}).strict();

export const propertyInputSchema = propertyInputFields.superRefine((value, context) => {
  if (value.minimumStayUnit === "months" && value.minimumStayValue > 36) {
    context.addIssue({
      code: "custom",
      path: ["minimumStayValue"],
      message: "Monthly minimum stay cannot exceed 36 months.",
    });
  }
});

export const propertyDraftInputSchema = propertyInputFields.extend({
  address: z.string().trim().max(180).default(""),
  addressLine2: z.string().trim().max(180).default(""),
  landmark: z.string().trim().max(120).default(""),
  locality: z.string().trim().max(100).default(""),
  city: z.string().trim().max(100).default(""),
  state: z.string().trim().max(100).default(""),
  pincode: z.string().trim().max(12).default(""),
  phone: z.string().trim().max(24).default(""),
  email: z.string().trim().max(254).default(""),
  description: z.string().trim().max(5000).default(""),
  shortDescription: z.string().trim().max(240).default(""),
  amenities: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  foodAvailability: z.enum(foodOptions).default("No food"),
  rules: z.string().trim().max(4000).default(""),
  facilities: z.string().trim().max(2000).default(""),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/).default("12:00"),
  checkInUntil: z.string().regex(/^\d{2}:\d{2}$/).default("22:00"),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/).default("10:00"),
  cancellationPolicy: z.string().trim().max(2000).default(""),
  minimumStayValue: z.number().int().min(1).max(365).default(1),
  minimumStayUnit: z.enum(["nights", "months"]).default("months"),
  latitude: z.number().min(-90).max(90).nullable().default(null),
  longitude: z.number().min(-180).max(180).nullable().default(null),
}).strict().superRefine((value, context) => {
  if (value.minimumStayUnit === "months" && value.minimumStayValue > 36) {
    context.addIssue({
      code: "custom",
      path: ["minimumStayValue"],
      message: "Monthly minimum stay cannot exceed 36 months.",
    });
  }
});

export type PropertyInput = z.infer<typeof propertyInputSchema>;

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function mapType(
  type: (typeof propertyTypes)[number],
): typeof import("@/db/schema").properties.$inferInsert.accommodationType {
  switch (type) {
    case "Co-living":
      return "co_living";
    case "Hostel":
      return "hostel";
    case "Serviced Apartment":
      return "serviced_apartment";
    case "Guest House":
      return "guest_house";
    default:
      return "pg_accommodation";
  }
}

export function mapGenderPreference(
  type: (typeof propertyTypes)[number],
  selected?: "men_only" | "women_only" | "co_living",
) {
  if (type === "Boys PG") return "men_only";
  if (type === "Girls PG") return "women_only";
  if (type === "Co-living") return "co_living";
  return selected;
}

export function mapFoodPlan(
  food: (typeof foodOptions)[number],
): typeof import("@/db/schema").properties.$inferInsert.foodPlan {
  if (food === "No food") return "not_available";
  if (food === "Meals available at extra cost") return "available_at_extra_cost";
  return "included";
}

export function splitLines(value: string) {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function ensureAmenityIds(values: string[]) {
  const db = getDatabase();
  const amenityValues = [...new Set(values)].map((name) => ({
    slug: slugify(name),
    name,
    category: "general",
  }));
  if (amenityValues.some((item) => !item.slug)) {
    throw new Error("Amenity names must contain at least one letter or number.");
  }

  if (amenityValues.length > 0) {
    await db.insert(amenities).values(amenityValues).onConflictDoNothing();
  }
  const amenityRows =
    amenityValues.length > 0
      ? await db
          .select({ id: amenities.id })
          .from(amenities)
          .where(inArray(amenities.slug, amenityValues.map((item) => item.slug)))
      : [];

  return amenityRows.map((item) => item.id);
}

export async function ensureLocationAndAmenities(input: PropertyInput) {
  const db = getDatabase();
  const now = new Date();
  const citySlug = slugify(input.city);
  const localitySlug = slugify(input.locality);

  if (!citySlug || !localitySlug) {
    throw new Error("Enter a valid city and locality.");
  }

  const [city] = await db
    .insert(cities)
    .values({
      slug: citySlug,
      name: input.city,
      stateName: input.state,
      countryCode: "IN",
    })
    .onConflictDoUpdate({
      target: [cities.countryCode, cities.stateName, cities.slug],
      set: { name: input.city, updatedAt: now },
    })
    .returning({ id: cities.id });

  const [locality] = await db
    .insert(localities)
    .values({
      cityId: city.id,
      slug: localitySlug,
      name: input.locality,
    })
    .onConflictDoUpdate({
      target: [localities.cityId, localities.slug],
      set: { name: input.locality, updatedAt: now },
    })
    .returning({ id: localities.id });

  return {
    localityId: locality.id,
    amenityIds: await ensureAmenityIds(input.amenities),
  };
}
