import { and, count, desc, eq, exists, ilike, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  amenities,
  cities,
  localities,
  organizationAuditEvents,
  organizationPropertyAccess,
  properties,
  propertyAmenities,
  propertyImages,
  propertyLocations,
  rooms,
  beds,
} from "@/db/schema";
import {
  getOrganizationContext,
  hasManagementPermission,
  managementJson,
  managementOptions,
  type OrganizationContext,
} from "@/lib/management-api";
import {
  ensureLocationAndAmenities,
  ensureAmenityIds,
  mapFoodPlan,
  mapGenderPreference,
  mapType,
  propertyDraftInputSchema,
  slugify,
  splitLines,
} from "@/lib/management-property-input";

const statusSchema = z.enum([
  "draft",
  "pending_review",
  "approved",
  "rejected",
  "published",
  "unpublished",
  "suspended",
  "archived",
]);

function displayType(
  type: typeof properties.$inferSelect.accommodationType,
  gender: typeof properties.$inferSelect.genderPreference,
) {
  if (type === "co_living") return "Co-living";
  if (type === "hostel") return "Hostel";
  if (type === "serviced_apartment") return "Serviced Apartment";
  if (type === "guest_house") return "Guest House";
  if (gender === "men_only") return "Boys PG";
  if (gender === "women_only") return "Girls PG";
  return "Co-living";
}

function escapedSearch(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

async function loadProperties(
  context: OrganizationContext,
  search: string,
  status: typeof properties.$inferSelect.status | null,
  page: number,
) {
  const db = getDatabase();
  const conditions = [eq(properties.organizationId, context.organizationId)];

  if (context.role !== "owner") {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(organizationPropertyAccess)
          .where(
            and(
              eq(organizationPropertyAccess.organizationId, context.organizationId),
              eq(organizationPropertyAccess.membershipId, context.membershipId),
              eq(organizationPropertyAccess.propertyId, properties.id),
            ),
          ),
      ),
    );
  }

  if (search) {
    const pattern = `%${escapedSearch(search)}%`;
    conditions.push(
      or(
        ilike(properties.name, pattern),
        ilike(localities.name, pattern),
        ilike(cities.name, pattern),
      )!,
    );
  }

  if (status) {
    conditions.push(eq(properties.status, status));
  }

  const where = and(...conditions);
  const pageSize = 50;
  const [totalRow, rows] = await Promise.all([
    db.select({ total: count() }).from(properties)
      .leftJoin(propertyLocations, eq(propertyLocations.propertyId, properties.id))
      .leftJoin(localities, eq(localities.id, propertyLocations.localityId))
      .leftJoin(cities, eq(cities.id, localities.cityId))
      .where(where),
    db
      .select({
        id: properties.id,
        slug: properties.slug,
        name: properties.name,
        type: properties.accommodationType,
        genderPreference: properties.genderPreference,
        status: properties.status,
        address: propertyLocations.addressLine1,
        addressLine2: propertyLocations.addressLine2,
        landmark: propertyLocations.landmark,
        locality: localities.name,
        city: cities.name,
        state: cities.stateName,
        pincode: propertyLocations.postalCode,
        phone: properties.publicPhone,
        email: properties.publicEmail,
        description: properties.description,
        shortDescription: properties.shortDescription,
        cancellationPolicy: properties.cancellationPolicy,
        rejectionReason: properties.rejectionReason,
        foodPlan: properties.foodPlan,
        foodDetails: properties.foodDetails,
        checkInTime: properties.checkInFrom,
        checkInUntil: properties.checkInUntil,
        checkOutTime: properties.checkOutTime,
        minimumStayValue: properties.minimumStayValue,
        minimumStayUnit: properties.minimumStayUnit,
        latitude: propertyLocations.latitude,
        longitude: propertyLocations.longitude,
        facilities: properties.additionalFacilities,
        rules: properties.houseRules,
        createdAt: properties.createdAt,
        rooms: sql<number>`(
          select count(*)::int from ${rooms}
          where ${rooms.propertyId} = ${properties.id}
            and ${rooms.status} = 'active'
        )`,
        beds: sql<number>`(
          select count(*)::int
          from ${beds}
          inner join ${rooms} on ${rooms.id} = ${beds.roomId}
          where ${rooms.propertyId} = ${properties.id}
            and ${rooms.status} = 'active'
        )`,
        occupiedBeds: sql<number>`(
          select count(*)::int
          from ${beds}
          inner join ${rooms} on ${rooms.id} = ${beds.roomId}
          where ${rooms.propertyId} = ${properties.id}
            and ${rooms.status} = 'active'
            and ${beds.status} = 'occupied'
        )`,
      })
      .from(properties)
      .leftJoin(propertyLocations, eq(propertyLocations.propertyId, properties.id))
      .leftJoin(localities, eq(localities.id, propertyLocations.localityId))
      .leftJoin(cities, eq(cities.id, localities.cityId))
      .where(where)
      .orderBy(desc(properties.updatedAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  if (rows.length === 0) {
    return { items: [], total: totalRow[0]?.total ?? 0, page, pageSize };
  }

  const propertyIds = rows.map((row) => row.id);
  const [amenityRows, imageRows] = await Promise.all([
    db
      .select({
        propertyId: propertyAmenities.propertyId,
        name: amenities.name,
      })
      .from(propertyAmenities)
      .innerJoin(amenities, eq(amenities.id, propertyAmenities.amenityId))
      .where(inArray(propertyAmenities.propertyId, propertyIds)),
    db
      .select({
        propertyId: propertyImages.propertyId,
        id: propertyImages.id,
        url: propertyImages.publicUrl,
        altText: propertyImages.altText,
        sortOrder: propertyImages.sortOrder,
        isCover: propertyImages.isCover,
      })
      .from(propertyImages)
      .where(inArray(propertyImages.propertyId, propertyIds))
      .orderBy(propertyImages.sortOrder),
  ]);

  const amenitiesByProperty = new Map<string, string[]>();
  const imagesByProperty = new Map<
    string,
    Array<{
      id: string;
      url: string;
      altText: string;
      sortOrder: number;
      isCover: boolean;
    }>
  >();
  for (const row of amenityRows) {
    const value = amenitiesByProperty.get(row.propertyId) ?? [];
    value.push(row.name);
    amenitiesByProperty.set(row.propertyId, value);
  }
  for (const row of imageRows) {
    const value = imagesByProperty.get(row.propertyId) ?? [];
    value.push(row);
    imagesByProperty.set(row.propertyId, value);
  }

  return {
    items: rows.map((row) => ({
      ...row,
      type: displayType(row.type, row.genderPreference),
      foodAvailability:
        row.foodDetails ||
        (row.foodPlan === "not_available"
          ? "No food"
          : row.foodPlan === "available_at_extra_cost"
            ? "Meals available at extra cost"
            : "Meals included"),
      status: row.status === "published" ? "Active" : "Inactive",
      publicationStatus: row.status,
      rules: row.rules.join("\n"),
      checkInTime: row.checkInTime?.slice(0, 5) ?? "",
      checkInUntil: row.checkInUntil?.slice(0, 5) ?? "",
      checkOutTime: row.checkOutTime?.slice(0, 5) ?? "",
      phone: row.phone ?? "",
      email: row.email ?? "",
      address: row.address ?? "",
      addressLine2: row.addressLine2 ?? "",
      landmark: row.landmark ?? "",
      locality: row.locality ?? "",
      city: row.city ?? "",
      state: row.state ?? "",
      pincode: row.pincode ?? "",
      description: row.description ?? "",
      facilities: row.facilities ?? "",
      amenities: amenitiesByProperty.get(row.id) ?? [],
      images: imagesByProperty.get(row.id) ?? [],
      rejectionReason: row.rejectionReason,
    })),
    total: totalRow[0]?.total ?? 0,
    page,
    pageSize,
  };
}

export async function GET(request: Request) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  try {
    if (!(await hasManagementPermission(result.context, "properties", "View"))) {
      return managementJson(request, { message: "Property view permission is required." }, 403);
    }

    const url = new URL(request.url);
    const search = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
    const statusValue = url.searchParams.get("status");
    const parsedStatus = statusValue ? statusSchema.safeParse(statusValue) : null;
    if (parsedStatus && !parsedStatus.success) {
      return managementJson(request, { message: "Choose a valid property status." }, 400);
    }

    const pageValue = url.searchParams.get("page");
    const rawPage = pageValue === null ? 1 : Number(pageValue);
    if (!Number.isSafeInteger(rawPage) || rawPage < 1) {
      return managementJson(request, { message: "Page must be a positive integer." }, 400);
    }

    const status = parsedStatus?.success ? parsedStatus.data : null;
    const page = Math.min(rawPage, 1000);
    const data = await loadProperties(result.context, search, status, page);
    return managementJson(request, data);
  } catch (error) {
    console.error("Could not load management properties.", error);
    return managementJson(request, { message: "Could not load properties." }, 500);
  }
}

export async function POST(request: Request) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;
  if (!(await hasManagementPermission(result.context, "properties", "Create"))) {
    return managementJson(request, { message: "Property creation permission is required." }, 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return managementJson(request, { message: "Request body must be valid JSON." }, 400);
  }

  const parsed = propertyDraftInputSchema.safeParse(body);
  if (!parsed.success) {
    return managementJson(
      request,
      { message: "Check the property details.", issues: parsed.error.issues },
      400,
    );
  }

  const genderPreference = mapGenderPreference(
    parsed.data.type,
    parsed.data.genderPreference,
  );
  if (!genderPreference) {
    return managementJson(
      request,
      { message: "Choose an audience preference for this accommodation type." },
      400,
    );
  }

  try {
    const db = getDatabase();
    const propertyId = crypto.randomUUID();
    const now = new Date();
    const hasCompleteLocation = Boolean(
      parsed.data.address &&
      parsed.data.locality &&
      parsed.data.city &&
      parsed.data.state &&
      parsed.data.pincode,
    );
    const { localityId, amenityIds } = hasCompleteLocation
      ? await ensureLocationAndAmenities(parsed.data)
      : {
          localityId: null,
          amenityIds: await ensureAmenityIds(parsed.data.amenities),
        };
    const propertyValues = {
      id: propertyId,
      organizationId: result.context.organizationId,
      slug: `${slugify(parsed.data.name) || "property"}-${propertyId.slice(0, 8)}`,
      name: parsed.data.name,
      shortDescription:
        parsed.data.shortDescription || parsed.data.description.slice(0, 240),
      description: parsed.data.description,
      accommodationType: mapType(parsed.data.type),
      genderPreference,
      foodPlan: mapFoodPlan(parsed.data.foodAvailability),
      foodDetails: parsed.data.foodAvailability,
      checkInFrom: parsed.data.checkInTime,
      checkOutTime: parsed.data.checkOutTime,
      cancellationPolicy: parsed.data.cancellationPolicy ?? "",
      additionalFacilities: parsed.data.facilities,
      houseRules: splitLines(parsed.data.rules),
      publicEmail: parsed.data.email || null,
      publicPhone: parsed.data.phone || null,
      status: "draft" as const,
      minimumStayMonths: parsed.data.minimumStayUnit === "months"
        ? parsed.data.minimumStayValue
        : 1,
      minimumStayValue: parsed.data.minimumStayValue,
      minimumStayUnit: parsed.data.minimumStayUnit,
      createdAt: now,
      updatedAt: now,
    };
    const locationValues = localityId ? {
      propertyId,
      addressLine1: parsed.data.address,
      addressLine2: parsed.data.addressLine2 || null,
      landmark: parsed.data.landmark || null,
      locality: parsed.data.locality,
      city: parsed.data.city,
      state: parsed.data.state,
      localityId,
      postalCode: parsed.data.pincode,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      updatedAt: now,
    } : null;
    const auditValues = {
      organizationId: result.context.organizationId,
      actorUserId: result.context.user.id,
      resourceType: "property",
      resourceId: propertyId,
      action: "created",
      details: { status: "draft" },
    };
    const propertyInsert = db.insert(properties).values(propertyValues);
    const locationInsert = locationValues
      ? db.insert(propertyLocations).values(locationValues)
      : null;
    const amenityInsert = amenityIds.length
      ? db.insert(propertyAmenities).values(
          amenityIds.map((amenityId) => ({ propertyId, amenityId })),
        )
      : null;
    const auditInsert = db.insert(organizationAuditEvents).values(auditValues);

    if (locationInsert && amenityInsert) {
      await db.batch([propertyInsert, locationInsert, amenityInsert, auditInsert]);
    } else if (locationInsert) {
      await db.batch([propertyInsert, locationInsert, auditInsert]);
    } else if (amenityInsert) {
      await db.batch([propertyInsert, amenityInsert, auditInsert]);
    } else {
      await db.batch([propertyInsert, auditInsert]);
    }

    const data = await loadProperties(result.context, "", null, 1);
    const created = data.items.find((property) => property.id === propertyId);
    if (!created) {
      return managementJson(
        request,
        { message: "The property was saved, but could not be reloaded." },
        500,
      );
    }
    return managementJson(request, { property: created }, 201);
  } catch (error) {
    console.error("Could not create management property.", error);
    return managementJson(request, { message: "Could not save the property." }, 500);
  }
}

export function OPTIONS(request: Request) {
  return managementOptions(request);
}
