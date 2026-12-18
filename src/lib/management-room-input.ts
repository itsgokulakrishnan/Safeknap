import "server-only";
import { createHash } from "node:crypto";
import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  amenities,
  bedReservations,
  beds,
  bookingEnquiries,
  bookings,
  properties,
  propertyImages,
  pricingPlans,
  roomCategories,
  roomCategoryAmenities,
  rooms,
  tenants,
} from "@/db/schema";
import { slugify } from "@/lib/management-property-input";

const roomTypes = ["Standard", "Private", "Shared", "Dormitory", "Premium"] as const;
const occupancyTypes = [
  "Single",
  "Double",
  "Triple",
  "Four-sharing",
  "Five-sharing",
  "Custom",
] as const;
const furnishingTypes = ["Furnished", "Semi-furnished", "Unfurnished"] as const;

export const roomInputSchema = z.object({
  floor: z.string().trim().min(1).max(40),
  roomNumber: z.string().trim().min(1).max(40),
  roomType: z.enum(roomTypes),
  occupancyType: z.enum(occupancyTypes),
  occupancyCapacity: z.number().int().min(1).max(50),
  furnishing: z.enum(furnishingTypes),
  defaultMonthlyRentPerBed: z.number().finite().min(0.01).max(10_000_000),
  dailyRatePerBed: z.number().finite().min(0.01).max(10_000_000).nullable(),
  weeklyRatePerBed: z.number().finite().min(0.01).max(10_000_000).nullable(),
  longTermMonthlyRatePerBed: z.number().finite().min(0.01).max(10_000_000).nullable(),
  securityDeposit: z.number().finite().min(0).max(10_000_000),
  amenities: z.array(z.string().trim().min(1).max(60)).max(30),
  airConditioning: z.enum(["AC", "Non-AC"]),
  bathroomType: z.enum(["Attached", "Common"]),
  description: z.string().trim().max(1000),
  totalBeds: z.number().int().min(1).max(50),
  photos: z.array(z.string()).max(0).optional(),
}).strict().superRefine((value, context) => {
  if (value.occupancyCapacity > value.totalBeds) {
    context.addIssue({
      code: "custom",
      path: ["occupancyCapacity"],
      message: "Occupancy capacity cannot exceed the number of beds.",
    });
  }
  const expectedCapacity: Partial<Record<(typeof occupancyTypes)[number], number>> = {
    Single: 1,
    Double: 2,
    Triple: 3,
    "Four-sharing": 4,
    "Five-sharing": 5,
  };
  const fixedCapacity = expectedCapacity[value.occupancyType];
  if (fixedCapacity && value.occupancyCapacity !== fixedCapacity) {
    context.addIssue({
      code: "custom",
      path: ["occupancyCapacity"],
      message: "Choose Custom when the capacity differs from the sharing type.",
    });
  }
});

export type RoomInput = z.infer<typeof roomInputSchema>;

const occupancyToDatabase = {
  Single: "single",
  Double: "double",
  Triple: "triple",
  "Four-sharing": "four_sharing",
  "Five-sharing": "five_sharing",
  Custom: "custom",
} as const;

const furnishingToDatabase = {
  Furnished: "furnished",
  "Semi-furnished": "semi_furnished",
  Unfurnished: "unfurnished",
} as const;

export const bedStatusToDatabase = {
  Available: "available",
  Reserved: "reserved",
  Occupied: "occupied",
  "Under maintenance": "blocked",
} as const;

function occupancyFromDatabase(value: string) {
  switch (value) {
    case "single": return "Single";
    case "double": return "Double";
    case "triple": return "Triple";
    case "four_sharing": return "Four-sharing";
    case "five_sharing": return "Five-sharing";
    default: return "Custom";
  }
}

function furnishingFromDatabase(value: string) {
  switch (value) {
    case "furnished": return "Furnished";
    case "semi_furnished": return "Semi-furnished";
    default: return "Unfurnished";
  }
}

export function bedStatusFromDatabase(value: string) {
  switch (value) {
    case "reserved": return "Reserved";
    case "occupied": return "Occupied";
    case "blocked": return "Under maintenance";
    default: return "Available";
  }
}

function amountToPaise(value: number) {
  return Math.round(value * 100);
}

function amountFromPaise(value: number) {
  return value / 100;
}

function createManagementKey(input: RoomInput) {
  const signature = JSON.stringify({
    roomType: input.roomType,
    occupancyType: input.occupancyType,
    occupancyCapacity: input.occupancyCapacity,
    furnishing: input.furnishing,
    airConditioning: input.airConditioning,
    bathroomType: input.bathroomType,
    dailyRatePerBed: input.dailyRatePerBed,
    weeklyRatePerBed: input.weeklyRatePerBed,
    longTermMonthlyRatePerBed: input.longTermMonthlyRatePerBed,
    monthlyRent: amountToPaise(input.defaultMonthlyRentPerBed),
    securityDeposit: amountToPaise(input.securityDeposit),
    amenities: [...new Set(input.amenities)].sort(),
    description: input.description.trim(),
  });
  return createHash("sha256").update(signature).digest("hex");
}

export function roomPricingStatements(
  propertyId: string,
  categoryId: string,
  input: RoomInput,
  now: Date,
) {
  const db = getDatabase();
  const plans = [
    { cadence: "daily" as const, amount: input.dailyRatePerBed },
    { cadence: "weekly" as const, amount: input.weeklyRatePerBed },
    { cadence: "long_term" as const, amount: input.longTermMonthlyRatePerBed },
  ].filter((plan): plan is typeof plan & { amount: number } =>
    plan.amount !== null,
  );
  const deactivate = db
    .update(pricingPlans)
    .set({ isActive: false, updatedAt: now })
    .where(
      and(
        eq(pricingPlans.roomCategoryId, categoryId),
        inArray(pricingPlans.cadence, ["daily", "weekly", "long_term"]),
        eq(pricingPlans.isActive, true),
      ),
    );

  if (plans.length > 0) {
    return [
      deactivate,
      db.insert(pricingPlans).values(
        plans.map((plan) => ({
          propertyId,
          roomCategoryId: categoryId,
          cadence: plan.cadence,
          amountPaise: amountToPaise(plan.amount),
          securityDepositPaise: amountToPaise(input.securityDeposit),
          validFrom: null,
          validUntil: null,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        })),
      ),
    ];
  }

  return [deactivate];
}

export async function ensureRoomCategory(propertyId: string, input: RoomInput) {
  const now = new Date();
  const [category] = await getDatabase()
    .insert(roomCategories)
    .values({
      propertyId,
      name: input.roomType,
      occupancy: occupancyToDatabase[input.occupancyType],
      occupancyCapacity: input.occupancyCapacity,
      managementKey: createManagementKey(input),
      description: input.description.trim(),
      furnishing: furnishingToDatabase[input.furnishing],
      airConditioned: input.airConditioning === "AC",
      attachedBathroom: input.bathroomType === "Attached",
      monthlyRentPaise: amountToPaise(input.defaultMonthlyRentPerBed),
      securityDepositPaise: amountToPaise(input.securityDeposit),
      availability: "unknown",
      published: false,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [roomCategories.propertyId, roomCategories.managementKey],
      set: {
        name: input.roomType,
        occupancy: occupancyToDatabase[input.occupancyType],
        occupancyCapacity: input.occupancyCapacity,
        description: input.description.trim(),
        furnishing: furnishingToDatabase[input.furnishing],
        airConditioned: input.airConditioning === "AC",
        attachedBathroom: input.bathroomType === "Attached",
        monthlyRentPaise: amountToPaise(input.defaultMonthlyRentPerBed),
        securityDepositPaise: amountToPaise(input.securityDeposit),
        updatedAt: now,
      },
    })
    .returning({ id: roomCategories.id });

  if (!category) throw new Error("Could not save the room category.");
  return category.id;
}

export async function ensureRoomAmenities(categoryId: string, values: string[]) {
  const names = [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  if (names.length === 0) return [];

  const rows = names.map((name) => {
    const slug = slugify(name);
    if (!slug) throw new Error("Room amenity names must contain letters or numbers.");
    return { slug, name, category: "room" };
  });
  await getDatabase().insert(amenities).values(rows).onConflictDoNothing();
  const found = await getDatabase()
    .select({ id: amenities.id })
    .from(amenities)
    .where(inArray(amenities.slug, rows.map((row) => row.slug)));
  if (found.length !== rows.length) {
    throw new Error("Could not resolve every selected room amenity.");
  }
  return found.map((row) => ({ roomCategoryId: categoryId, amenityId: row.id }));
}

export async function loadManagementRooms(propertyId: string) {
  const db = getDatabase();
  const roomRows = await db
    .select({
      id: rooms.id,
      propertyId: rooms.propertyId,
      floor: rooms.floor,
      roomNumber: rooms.name,
      roomType: roomCategories.name,
      occupancy: roomCategories.occupancy,
      occupancyCapacity: roomCategories.occupancyCapacity,
      furnishing: roomCategories.furnishing,
      defaultMonthlyRentPaise: roomCategories.monthlyRentPaise,
      securityDepositPaise: roomCategories.securityDepositPaise,
      airConditioned: roomCategories.airConditioned,
      attachedBathroom: roomCategories.attachedBathroom,
      description: rooms.description,
      roomCategoryId: roomCategories.id,
      createdAt: rooms.createdAt,
    })
    .from(rooms)
    .innerJoin(roomCategories, eq(roomCategories.id, rooms.roomCategoryId))
    .where(eq(rooms.propertyId, propertyId))
    .orderBy(asc(rooms.name));

  if (roomRows.length === 0) return [];
  const roomIds = roomRows.map((room) => room.id);
  const categoryIds = [...new Set(roomRows.map((room) => room.roomCategoryId))];
  const [bedRows, amenityRows, imageRows, reservationRows, pricingRows] = await Promise.all([
    db
      .select({
        id: beds.id,
        roomId: beds.roomId,
        label: beds.label,
        status: beds.status,
        monthlyRentPaise: beds.monthlyRentPaise,
        createdAt: beds.createdAt,
      })
      .from(beds)
      .where(inArray(beds.roomId, roomIds))
      .orderBy(asc(beds.createdAt)),
    db
      .select({
        roomCategoryId: roomCategoryAmenities.roomCategoryId,
        name: amenities.name,
      })
      .from(roomCategoryAmenities)
      .innerJoin(amenities, eq(amenities.id, roomCategoryAmenities.amenityId))
      .where(inArray(roomCategoryAmenities.roomCategoryId, categoryIds))
      .orderBy(asc(amenities.name)),
    db
      .select({
        roomCategoryId: propertyImages.roomCategoryId,
        url: propertyImages.publicUrl,
      })
      .from(propertyImages)
      .where(inArray(propertyImages.roomCategoryId, categoryIds))
      .orderBy(asc(propertyImages.sortOrder)),
    db
      .select({
        bedId: bedReservations.bedId,
        status: bedReservations.status,
        moveInDate: bedReservations.moveInDate,
        expectedMoveOutDate: bedReservations.expectedMoveOutDate,
        bookingId: bookings.id,
        bookingName: bookingEnquiries.customerName,
        tenantId: tenants.id,
        tenantName: tenants.fullName,
      })
      .from(bedReservations)
      .innerJoin(bookings, eq(bookings.id, bedReservations.bookingId))
      .innerJoin(bookingEnquiries, eq(bookingEnquiries.id, bookings.enquiryId))
      .leftJoin(tenants, eq(tenants.bookingId, bookings.id))
      .where(
        and(
          eq(bedReservations.propertyId, propertyId),
          inArray(bedReservations.status, ["reserved", "checked_in"]),
        ),
      )
      .orderBy(asc(bedReservations.moveInDate)),
    db
      .select({
        roomCategoryId: pricingPlans.roomCategoryId,
        cadence: pricingPlans.cadence,
        amountPaise: pricingPlans.amountPaise,
        updatedAt: pricingPlans.updatedAt,
      })
      .from(pricingPlans)
      .where(
        and(
          inArray(pricingPlans.roomCategoryId, categoryIds),
          eq(pricingPlans.isActive, true),
          inArray(pricingPlans.cadence, ["daily", "weekly", "long_term"]),
        ),
      )
      .orderBy(sql`${pricingPlans.updatedAt} desc`),
  ]);

  const bedsByRoom = new Map<string, typeof bedRows>();
  const reservationsByBed = new Map<string, (typeof reservationRows)[number]>();
  const amenitiesByCategory = new Map<string, string[]>();
  const imagesByCategory = new Map<string, string[]>();
  const pricingByCategory = new Map<
    string,
    Partial<Record<"daily" | "weekly" | "long_term", number>>
  >();

  for (const bed of bedRows) {
    const roomBeds = bedsByRoom.get(bed.roomId) ?? [];
    roomBeds.push(bed);
    bedsByRoom.set(bed.roomId, roomBeds);
  }
  for (const reservation of reservationRows) {
    if (!reservationsByBed.has(reservation.bedId)) {
      reservationsByBed.set(reservation.bedId, reservation);
    }
  }
  for (const row of amenityRows) {
    if (!row.roomCategoryId) continue;
    const values = amenitiesByCategory.get(row.roomCategoryId) ?? [];
    values.push(row.name);
    amenitiesByCategory.set(row.roomCategoryId, values);
  }
  for (const row of imageRows) {
    if (!row.roomCategoryId) continue;
    const values = imagesByCategory.get(row.roomCategoryId) ?? [];
    values.push(row.url);
    imagesByCategory.set(row.roomCategoryId, values);
  }
  for (const row of pricingRows) {
    if (
      !row.roomCategoryId ||
      (row.cadence !== "daily" &&
        row.cadence !== "weekly" &&
        row.cadence !== "long_term") ||
      pricingByCategory.get(row.roomCategoryId)?.[row.cadence]
    ) {
      continue;
    }
    const values = pricingByCategory.get(row.roomCategoryId) ?? {};
    values[row.cadence] = amountFromPaise(row.amountPaise);
    pricingByCategory.set(row.roomCategoryId, values);
  }

  return roomRows.map((room) => {
    const roomBeds = bedsByRoom.get(room.id) ?? [];
    return {
      id: room.id,
      propertyId: room.propertyId,
      floor: room.floor,
      roomNumber: room.roomNumber,
      roomType: roomTypes.includes(room.roomType as (typeof roomTypes)[number])
        ? room.roomType as (typeof roomTypes)[number]
        : "Standard",
      occupancyType: occupancyFromDatabase(room.occupancy),
      occupancyCapacity: room.occupancyCapacity,
      furnishing: furnishingFromDatabase(room.furnishing),
      defaultMonthlyRentPerBed: amountFromPaise(room.defaultMonthlyRentPaise),
      dailyRatePerBed: pricingByCategory.get(room.roomCategoryId)?.daily ?? null,
      weeklyRatePerBed: pricingByCategory.get(room.roomCategoryId)?.weekly ?? null,
      longTermMonthlyRatePerBed: pricingByCategory.get(room.roomCategoryId)?.long_term ?? null,
      securityDeposit: amountFromPaise(room.securityDepositPaise ?? 0),
      amenities: amenitiesByCategory.get(room.roomCategoryId) ?? [],
      airConditioning: room.airConditioned ? "AC" : "Non-AC",
      bathroomType: room.attachedBathroom ? "Attached" : "Common",
      description: room.description,
      photos: imagesByCategory.get(room.roomCategoryId) ?? [],
      beds: roomBeds.map((bed) => {
        const reservation = reservationsByBed.get(bed.id);
        if (
          reservation &&
          ((reservation.status === "checked_in" && bed.status !== "occupied") ||
            (reservation.status === "reserved" && bed.status !== "reserved"))
        ) {
          throw new Error("A bed status does not match its active reservation.");
        }
        const status = reservation
          ? reservation.status === "checked_in" ? "Occupied" : "Reserved"
          : bedStatusFromDatabase(bed.status);
        if (bed.status === "occupied" && !reservation) {
          throw new Error("An occupied bed has no active reservation record.");
        }
        if (reservation?.status === "checked_in" && (!reservation.tenantId || !reservation.tenantName)) {
          throw new Error("A checked-in bed has no linked tenant record.");
        }
        return {
          id: bed.id,
          label: bed.label,
          status,
          monthlyRent: amountFromPaise(bed.monthlyRentPaise),
          tenantId: reservation?.tenantId ?? null,
          bookingId: reservation?.status === "reserved" ? reservation.bookingId : null,
          tenantName: reservation?.tenantName ?? reservation?.bookingName ?? null,
          moveInDate: reservation?.moveInDate ?? null,
          expectedMoveOutDate: reservation?.expectedMoveOutDate ?? null,
        };
      }),
      createdAt: room.createdAt.toISOString(),
    };
  });
}

export async function propertyBelongsToOrganization(
  propertyId: string,
  organizationId: string,
) {
  const [property] = await getDatabase()
    .select({ id: properties.id })
    .from(properties)
    .where(
      and(
        eq(properties.id, propertyId),
        eq(properties.organizationId, organizationId),
      ),
    )
    .limit(1);
  return Boolean(property);
}

export async function getPropertyInventoryStatus(
  propertyId: string,
  organizationId: string,
) {
  const [property] = await getDatabase()
    .select({ status: properties.status })
    .from(properties)
    .where(
      and(
        eq(properties.id, propertyId),
        eq(properties.organizationId, organizationId),
      ),
    )
    .limit(1);
  return property?.status ?? null;
}

export async function recalculateCategoryAvailability(categoryId: string) {
  const db = getDatabase();
  const [roomCount] = await db
    .select({ total: count() })
    .from(rooms)
    .where(and(eq(rooms.roomCategoryId, categoryId), eq(rooms.status, "active")));
  const [result] = await db
    .select({
      available: sql<number>`count(*) filter (where ${beds.status} = 'available')::int`,
    })
    .from(beds)
    .innerJoin(rooms, eq(rooms.id, beds.roomId))
    .where(and(eq(rooms.roomCategoryId, categoryId), eq(rooms.status, "active")));
  const hasAvailableBeds = (result?.available ?? 0) > 0;
  const hasActiveRooms = (roomCount?.total ?? 0) > 0;
  const now = new Date();
  await db
    .update(roomCategories)
    .set({
      published: hasActiveRooms,
      availability: hasAvailableBeds ? "verified_available" : "unavailable",
      availableFrom: hasAvailableBeds ? now.toISOString().slice(0, 10) : null,
      availabilityVerifiedAt: now,
      updatedAt: now,
    })
    .where(eq(roomCategories.id, categoryId));
}
