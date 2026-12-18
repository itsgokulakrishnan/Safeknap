import "server-only";
import {
  and,
  asc,
  countDistinct,
  desc,
  eq,
  exists,
  gte,
  gt,
  ilike,
  inArray,
  isNotNull,
  lt,
  lte,
  ne,
  not,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { getDatabase, isDatabaseConfigured } from "@/db";
import {
  amenities,
  bedReservations,
  beds,
  cities,
  localities,
  propertyAmenities,
  propertyAudiences,
  propertyImages,
  propertyLocations,
  properties,
  pricingPlans,
  roomCategories,
  rooms as inventoryRooms,
} from "@/db/schema";
import {
  getAccommodationTypes,
  getSelectedOccupancies,
  type ListingFilters,
} from "@/lib/listing-filters";
import { EARTH_RADIUS_KM, getCoordinateBounds } from "@/lib/distance";
import type { ResolvedDestination } from "@/lib/place-types";

const pageSize = 12;
const availabilityFreshnessMs = 7 * 24 * 60 * 60 * 1000;

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

export function bedAvailableForStayConditions(
  db: ReturnType<typeof getDatabase>,
  stayStart: string,
  stayEnd: string,
): SQL[] {
  return [
    or(
      eq(beds.status, "available"),
      and(
        inArray(beds.status, ["reserved", "occupied"]),
        exists(
          db
            .select({ id: bedReservations.id })
            .from(bedReservations)
            .where(
              and(
                eq(bedReservations.bedId, beds.id),
                inArray(bedReservations.status, ["reserved", "checked_in"]),
                or(
                  lte(bedReservations.expectedMoveOutDate, stayStart),
                  gte(bedReservations.moveInDate, stayEnd),
                ),
              ),
            ),
        ),
      ),
    )!,
    not(
      exists(
        db
          .select({ id: bedReservations.id })
          .from(bedReservations)
          .where(
            and(
              eq(bedReservations.bedId, beds.id),
              inArray(bedReservations.status, ["reserved", "checked_in"]),
              lt(bedReservations.moveInDate, stayEnd),
              gt(bedReservations.expectedMoveOutDate, stayStart),
            ),
          ),
      ),
    ),
  ];
}

function roomRateExpression(filters: ListingFilters): SQL {
  const cadence = filters.stayMode ?? "monthly";
  if (cadence === "monthly") {
    const today = new Date().toISOString().slice(0, 10);
    const stayStart = filters.moveInDate ?? today;
    const defaultEnd = new Date(`${stayStart}T00:00:00.000Z`);
    defaultEnd.setUTCDate(defaultEnd.getUTCDate() + 1);
    const stayEnd = filters.expectedMoveOutDate ?? defaultEnd.toISOString().slice(0, 10);
    return sql<number>`coalesce(
      (
        select min(${beds.monthlyRentPaise})
        from ${beds}
        inner join ${inventoryRooms} on ${inventoryRooms.id} = ${beds.roomId}
        where ${inventoryRooms.roomCategoryId} = ${roomCategories.id}
          and ${inventoryRooms.status} = 'active'
          and ${beds.status} = 'available'
          and not exists (
            select 1
            from ${bedReservations}
            where ${bedReservations.bedId} = ${beds.id}
              and ${bedReservations.status} in ('reserved', 'checked_in')
              and ${bedReservations.moveInDate} < ${stayEnd}
              and ${bedReservations.expectedMoveOutDate} > ${stayStart}
          )
      ),
      ${roomCategories.monthlyRentPaise}
    )`;
  }

  return sql<number>`(
    select min(${pricingPlans.amountPaise})
    from ${pricingPlans}
    where ${pricingPlans.propertyId} = ${roomCategories.propertyId}
      and (
        ${pricingPlans.roomCategoryId} = ${roomCategories.id}
        or ${pricingPlans.roomCategoryId} is null
      )
      and ${pricingPlans.cadence} = ${cadence}::pricing_cadence
      and ${pricingPlans.isActive} = true
      and (${pricingPlans.validFrom} is null or ${pricingPlans.validFrom} <= current_date)
      and (${pricingPlans.validUntil} is null or ${pricingPlans.validUntil} >= current_date)
  )`;
}

function roomFilterConditions(filters: ListingFilters): SQL[] {
  const today = new Date().toISOString().slice(0, 10);
  const stayStart = filters.moveInDate ?? today;
  const defaultEnd = new Date(`${stayStart}T00:00:00.000Z`);
  defaultEnd.setUTCDate(defaultEnd.getUTCDate() + 1);
  const stayEnd = filters.expectedMoveOutDate ?? defaultEnd.toISOString().slice(0, 10);
  const conditions: SQL[] = [
    eq(roomCategories.published, true),
    gte(roomCategories.availabilityVerifiedAt, new Date(Date.now() - availabilityFreshnessMs)),
    exists(
      getDatabase()
        .select({ id: beds.id })
        .from(beds)
        .innerJoin(inventoryRooms, eq(inventoryRooms.id, beds.roomId))
        .where(
          and(
            eq(inventoryRooms.roomCategoryId, roomCategories.id),
            eq(inventoryRooms.status, "active"),
            ...bedAvailableForStayConditions(getDatabase(), stayStart, stayEnd),
          ),
        ),
    ),
  ];
  const occupancies = getSelectedOccupancies(filters);
  const rate = roomRateExpression(filters);

  if (filters.stayMode && filters.stayMode !== "monthly") {
    conditions.push(isNotNull(rate));
  }

  if (filters.minRent !== undefined) {
    conditions.push(gte(rate, filters.minRent * 100));
  }

  if (filters.maxRent !== undefined) {
    conditions.push(lte(rate, filters.maxRent * 100));
  }

  if (occupancies.length > 0) {
    conditions.push(inArray(roomCategories.occupancy, occupancies));
  }

  if (filters.airConditioned !== undefined) {
    conditions.push(eq(roomCategories.airConditioned, filters.airConditioned));
  }

  if (filters.attachedBathroom !== undefined) {
    conditions.push(
      eq(roomCategories.attachedBathroom, filters.attachedBathroom),
    );
  }

  if (filters.furnishing) {
    conditions.push(eq(roomCategories.furnishing, filters.furnishing));
  }

  return conditions;
}

function distanceExpression(destination: ResolvedDestination) {
  const { latitude, longitude } = destination;
  return sql<number>`
    ${EARTH_RADIUS_KM} * 2 * asin(sqrt(least(1.0, greatest(0.0,
      power(sin(radians(${propertyLocations.latitude} - ${latitude}) / 2), 2)
      + cos(radians(${latitude}))
      * cos(radians(${propertyLocations.latitude}))
      * power(sin(radians(${propertyLocations.longitude} - ${longitude}) / 2), 2)
    ))))
  `;
}

function destinationFilterConditions(
  destination: ResolvedDestination,
  radiusKm: number,
): SQL[] {
  const bounds = getCoordinateBounds(destination, radiusKm);
  const conditions: SQL[] = [
    isNotNull(propertyLocations.latitude),
    isNotNull(propertyLocations.longitude),
    gte(propertyLocations.latitude, -90),
    lte(propertyLocations.latitude, 90),
    gte(propertyLocations.longitude, -180),
    lte(propertyLocations.longitude, 180),
    gte(propertyLocations.latitude, bounds.minLatitude),
    lte(propertyLocations.latitude, bounds.maxLatitude),
    lte(distanceExpression(destination), radiusKm),
  ];

  if (bounds.minLongitude <= -180) {
    conditions.push(
      or(
        lte(propertyLocations.longitude, bounds.maxLongitude),
        gte(propertyLocations.longitude, bounds.minLongitude + 360),
      )!,
    );
  } else if (bounds.maxLongitude >= 180) {
    conditions.push(
      or(
        gte(propertyLocations.longitude, bounds.minLongitude),
        lte(propertyLocations.longitude, bounds.maxLongitude - 360),
      )!,
    );
  } else {
    conditions.push(
      gte(propertyLocations.longitude, bounds.minLongitude),
      lte(propertyLocations.longitude, bounds.maxLongitude),
    );
  }

  return conditions;
}

function propertyFilterConditions(
  filters: ListingFilters,
  destination?: ResolvedDestination,
): SQL[] {
  const conditions: SQL[] = [eq(properties.status, "published")];

  if (destination) {
    conditions.push(
      ...destinationFilterConditions(
        destination,
        filters.distanceKm ?? 5,
      ),
    );
  } else if (!filters.destinationPlaceId) {
    conditions.push(ilike(cities.name, escapeLike(filters.city)));
  }

  if (filters.locality && !filters.destinationPlaceId) {
    conditions.push(
      ilike(localities.name, `%${escapeLike(filters.locality)}%`),
    );
  }

  const accommodationTypes = getAccommodationTypes(filters);
  if (accommodationTypes.length > 0) {
    conditions.push(
      inArray(properties.accommodationType, accommodationTypes),
    );
  }

  if (filters.gender) {
    conditions.push(eq(properties.genderPreference, filters.gender));
  }

  if (filters.audience) {
    conditions.push(
      exists(
        getDatabase()
          .select({ propertyId: propertyAudiences.propertyId })
          .from(propertyAudiences)
          .where(
            and(
              eq(propertyAudiences.propertyId, properties.id),
              eq(propertyAudiences.audience, filters.audience),
            ),
          ),
      ),
    );
  }

  if (filters.food === "included") {
    conditions.push(eq(properties.foodPlan, "included"));
  } else if (filters.food === "excluded") {
    conditions.push(ne(properties.foodPlan, "included"));
  }

  for (const amenitySlug of filters.amenities) {
    conditions.push(
      exists(
        getDatabase()
          .select({ id: propertyAmenities.amenityId })
          .from(propertyAmenities)
          .innerJoin(amenities, eq(amenities.id, propertyAmenities.amenityId))
          .where(
            and(
              eq(propertyAmenities.propertyId, properties.id),
              eq(amenities.slug, amenitySlug),
            ),
          ),
      ),
    );
  }

  return conditions;
}

export async function searchPublishedProperties(
  filters: ListingFilters,
  destination?: ResolvedDestination,
) {
  if (filters.destinationPlaceId && !destination) {
    return {
      items: [],
      total: 0,
      page: filters.page,
      pageSize,
      pageCount: 0,
      isDemo: false as const,
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      total: 0,
      page: filters.page,
      pageSize,
      pageCount: 0,
      isDemo: false as const,
    };
  }

  const db = getDatabase();
  const rate = roomRateExpression(filters);
  const matchedCategories = db
    .select({
      propertyId: roomCategories.propertyId,
      minRentPaise: sql<number>`min(${rate})`.as(
        "min_rent_paise",
      ),
      occupancies: sql<NonNullable<ListingFilters["occupancy"]>[]>`
        array_agg(distinct ${roomCategories.occupancy} order by ${roomCategories.occupancy})
      `.as("occupancies"),
      hasFreshVerifiedAvailability: sql<boolean>`bool_or(
        ${roomCategories.availability} = 'verified_available'
        and ${roomCategories.availabilityVerifiedAt} >= ${new Date(Date.now() - availabilityFreshnessMs)}
      )`.as("has_fresh_verified_availability"),
    })
    .from(roomCategories)
    .where(and(...roomFilterConditions(filters)))
    .groupBy(roomCategories.propertyId)
    .as("matched_categories");

  const propertyConditions = propertyFilterConditions(filters, destination);
  const distanceKm = destination
    ? distanceExpression(destination)
    : sql<number | null>`null`;
  const offset = (filters.page - 1) * pageSize;

  const [totalRow, items] = await Promise.all([
    db
      .select({ total: countDistinct(properties.id) })
      .from(properties)
      .innerJoin(propertyLocations, eq(propertyLocations.propertyId, properties.id))
      .innerJoin(localities, eq(localities.id, propertyLocations.localityId))
      .innerJoin(cities, eq(cities.id, localities.cityId))
      .innerJoin(matchedCategories, eq(matchedCategories.propertyId, properties.id))
      .where(and(...propertyConditions)),
    db
      .select({
        id: properties.id,
        slug: properties.slug,
        name: properties.name,
        summary: properties.shortDescription,
        genderPreference: properties.genderPreference,
        foodPlan: properties.foodPlan,
        featuredRank: properties.featuredRank,
        city: cities.name,
        locality: localities.name,
        latitude: propertyLocations.latitude,
        longitude: propertyLocations.longitude,
        distanceKm,
        minRentPaise: matchedCategories.minRentPaise,
        occupancies: matchedCategories.occupancies,
        hasFreshVerifiedAvailability:
          matchedCategories.hasFreshVerifiedAvailability,
        coverImage: propertyImages.publicUrl,
        coverImageAlt: propertyImages.altText,
      })
      .from(properties)
      .innerJoin(propertyLocations, eq(propertyLocations.propertyId, properties.id))
      .innerJoin(localities, eq(localities.id, propertyLocations.localityId))
      .innerJoin(cities, eq(cities.id, localities.cityId))
      .innerJoin(matchedCategories, eq(matchedCategories.propertyId, properties.id))
      .leftJoin(
        propertyImages,
        and(
          eq(propertyImages.propertyId, properties.id),
          eq(propertyImages.isCover, true),
        ),
      )
      .where(and(...propertyConditions))
      .orderBy(
        ...(filters.sort === "distance_asc" && destination
          ? [asc(distanceKm)]
          : filters.sort === "price_asc"
          ? [asc(matchedCategories.minRentPaise)]
          : filters.sort === "price_desc"
            ? [desc(matchedCategories.minRentPaise)]
            : filters.sort === "newest"
              ? [desc(properties.publishedAt)]
              : [
                  sql`${properties.featuredRank} desc nulls last`,
                  desc(properties.publishedAt),
                ]),
      )
      .limit(pageSize)
      .offset(offset),
  ]);

  const total = totalRow[0]?.total ?? 0;
  if (total === 0) {
    return {
      items: [],
      total,
      page: filters.page,
      pageSize,
      pageCount: 0,
      isDemo: false as const,
    };
  }

  const amenityRows =
    items.length > 0
      ? await db
          .select({
            propertyId: propertyAmenities.propertyId,
            name: amenities.name,
          })
          .from(propertyAmenities)
          .innerJoin(amenities, eq(amenities.id, propertyAmenities.amenityId))
          .where(inArray(propertyAmenities.propertyId, items.map((item) => item.id)))
          .orderBy(asc(amenities.name))
      : [];
  const amenitiesByProperty = new Map<string, string[]>();
  for (const row of amenityRows) {
    const amenityNames = amenitiesByProperty.get(row.propertyId) ?? [];
    amenityNames.push(row.name);
    amenitiesByProperty.set(row.propertyId, amenityNames);
  }

  return {
    items: items.map((item) => ({
      ...item,
      amenities: amenitiesByProperty.get(item.id) ?? [],
      isDemo: false as const,
    })),
    total,
    page: filters.page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
    isDemo: false as const,
  };
}

export async function getPublishedPropertyBySlug(
  slug: string,
  availabilityFilters?: Pick<
    ListingFilters,
    "moveInDate" | "expectedMoveOutDate" | "occupancy" | "occupancies"
  >,
) {
  if (!isDatabaseConfigured()) return null;

  const db = getDatabase();
  const stayStart =
    availabilityFilters?.moveInDate ?? new Date().toISOString().slice(0, 10);
  const defaultStayEnd = new Date(`${stayStart}T00:00:00.000Z`);
  defaultStayEnd.setUTCDate(defaultStayEnd.getUTCDate() + 1);
  const stayEnd =
    availabilityFilters?.expectedMoveOutDate ??
    defaultStayEnd.toISOString().slice(0, 10);
  const selectedOccupancies = availabilityFilters
    ? getSelectedOccupancies(availabilityFilters)
    : [];
  const [property] = await db
    .select({
      id: properties.id,
      slug: properties.slug,
      name: properties.name,
      shortDescription: properties.shortDescription,
      description: properties.description,
      genderPreference: properties.genderPreference,
      foodPlan: properties.foodPlan,
      checkInFrom: properties.checkInFrom,
      checkInUntil: properties.checkInUntil,
      checkOutTime: properties.checkOutTime,
      cancellationPolicy: properties.cancellationPolicy,
      additionalFacilities: properties.additionalFacilities,
      foodDetails: properties.foodDetails,
      minimumStayValue: properties.minimumStayValue,
      minimumStayUnit: properties.minimumStayUnit,
      houseRules: properties.houseRules,
      representativeName: properties.representativeName,
      publicEmail: properties.publicEmail,
      publicPhone: properties.publicPhone,
      addressLine1: propertyLocations.addressLine1,
      addressLine2: propertyLocations.addressLine2,
      landmark: propertyLocations.landmark,
      locality: localities.name,
      city: cities.name,
      state: cities.stateName,
      postalCode: propertyLocations.postalCode,
      latitude: propertyLocations.latitude,
      longitude: propertyLocations.longitude,
    })
    .from(properties)
    .innerJoin(propertyLocations, eq(propertyLocations.propertyId, properties.id))
    .innerJoin(localities, eq(localities.id, propertyLocations.localityId))
    .innerJoin(cities, eq(cities.id, localities.cityId))
    .where(and(eq(properties.slug, slug), eq(properties.status, "published")))
    .limit(1);

  if (!property) return null;

  const [rooms, images, propertyAmenityRows] = await Promise.all([
    db
      .select({
        id: roomCategories.id,
        name: roomCategories.name,
        occupancy: roomCategories.occupancy,
        occupancyCapacity: roomCategories.occupancyCapacity,
        furnishing: roomCategories.furnishing,
        airConditioned: roomCategories.airConditioned,
        attachedBathroom: roomCategories.attachedBathroom,
        monthlyRentPaise: sql<number>`coalesce(
          (
            select min(${beds.monthlyRentPaise})
            from ${beds}
            inner join ${inventoryRooms} on ${inventoryRooms.id} = ${beds.roomId}
            where ${inventoryRooms.roomCategoryId} = ${roomCategories.id}
              and ${inventoryRooms.status} = 'active'
              and ${beds.status} = 'available'
              and not exists (
                select 1
                from ${bedReservations}
                where ${bedReservations.bedId} = ${beds.id}
                  and ${bedReservations.status} in ('reserved', 'checked_in')
                  and ${bedReservations.moveInDate} < ${stayEnd}
                  and ${bedReservations.expectedMoveOutDate} > ${stayStart}
              )
          ),
          ${roomCategories.monthlyRentPaise}
        )`,
        dailyRatePaise: sql<number | null>`(
          select min(${pricingPlans.amountPaise})
          from ${pricingPlans}
          where ${pricingPlans.propertyId} = ${roomCategories.propertyId}
            and (${pricingPlans.roomCategoryId} = ${roomCategories.id} or ${pricingPlans.roomCategoryId} is null)
            and ${pricingPlans.cadence} = 'daily'
            and ${pricingPlans.isActive} = true
            and (${pricingPlans.validFrom} is null or ${pricingPlans.validFrom} <= current_date)
            and (${pricingPlans.validUntil} is null or ${pricingPlans.validUntil} >= current_date)
        )`,
        weeklyRatePaise: sql<number | null>`(
          select min(${pricingPlans.amountPaise})
          from ${pricingPlans}
          where ${pricingPlans.propertyId} = ${roomCategories.propertyId}
            and (${pricingPlans.roomCategoryId} = ${roomCategories.id} or ${pricingPlans.roomCategoryId} is null)
            and ${pricingPlans.cadence} = 'weekly'
            and ${pricingPlans.isActive} = true
            and (${pricingPlans.validFrom} is null or ${pricingPlans.validFrom} <= current_date)
            and (${pricingPlans.validUntil} is null or ${pricingPlans.validUntil} >= current_date)
        )`,
        longTermRatePaise: sql<number | null>`(
          select min(${pricingPlans.amountPaise})
          from ${pricingPlans}
          where ${pricingPlans.propertyId} = ${roomCategories.propertyId}
            and (${pricingPlans.roomCategoryId} = ${roomCategories.id} or ${pricingPlans.roomCategoryId} is null)
            and ${pricingPlans.cadence} = 'long_term'
            and ${pricingPlans.isActive} = true
            and (${pricingPlans.validFrom} is null or ${pricingPlans.validFrom} <= current_date)
            and (${pricingPlans.validUntil} is null or ${pricingPlans.validUntil} >= current_date)
        )`,
        securityDepositPaise: roomCategories.securityDepositPaise,
        availability: roomCategories.availability,
        availableFrom: roomCategories.availableFrom,
        availabilityVerifiedAt: roomCategories.availabilityVerifiedAt,
      })
      .from(roomCategories)
      .where(
        and(
          eq(roomCategories.propertyId, property.id),
          eq(roomCategories.published, true),
          gte(
            roomCategories.availabilityVerifiedAt,
            new Date(Date.now() - availabilityFreshnessMs),
          ),
          exists(
            db
              .select({ id: beds.id })
              .from(beds)
              .innerJoin(inventoryRooms, eq(inventoryRooms.id, beds.roomId))
              .where(
                and(
                  eq(inventoryRooms.roomCategoryId, roomCategories.id),
                  eq(inventoryRooms.status, "active"),
                  ...bedAvailableForStayConditions(db, stayStart, stayEnd),
                ),
              ),
          ),
          ...(selectedOccupancies.length > 0
            ? [inArray(roomCategories.occupancy, selectedOccupancies)]
            : []),
        ),
      )
      .orderBy(asc(roomCategories.monthlyRentPaise)),
    db
      .select({
        id: propertyImages.id,
        url: propertyImages.publicUrl,
        alt: propertyImages.altText,
        sortOrder: propertyImages.sortOrder,
        isCover: propertyImages.isCover,
        roomCategoryId: propertyImages.roomCategoryId,
      })
      .from(propertyImages)
      .where(eq(propertyImages.propertyId, property.id))
      .orderBy(desc(propertyImages.isCover), asc(propertyImages.sortOrder)),
    db
      .select({
        slug: amenities.slug,
        name: amenities.name,
        category: amenities.category,
      })
      .from(propertyAmenities)
      .innerJoin(amenities, eq(amenities.id, propertyAmenities.amenityId))
      .where(eq(propertyAmenities.propertyId, property.id))
      .orderBy(asc(amenities.category), asc(amenities.name)),
  ]);

  return {
    ...property,
    rooms,
    images,
    amenities: propertyAmenityRows,
    isDemo: false as const,
  };
}
