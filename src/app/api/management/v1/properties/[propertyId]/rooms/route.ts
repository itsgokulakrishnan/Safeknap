import { and, eq, ilike } from "drizzle-orm";
import { getDatabase } from "@/db";
import {
  beds,
  organizationAuditEvents,
  roomCategories,
  roomCategoryAmenities,
  rooms,
} from "@/db/schema";
import {
  getOrganizationContext,
  hasManagementPermission,
  hasPropertyAccess,
  managementJson,
  managementOptions,
} from "@/lib/management-api";
import {
  ensureRoomAmenities,
  ensureRoomCategory,
  getPropertyInventoryStatus,
  loadManagementRooms,
  propertyBelongsToOrganization,
  recalculateCategoryAvailability,
  roomPricingStatements,
  roomInputSchema,
} from "@/lib/management-room-input";

type RouteContext = { params: Promise<{ propertyId: string }> };

function bedLabel(roomNumber: string, index: number) {
  const suffix = String.fromCharCode(65 + (index % 26));
  const cycle = Math.floor(index / 26) + 1;
  return `${roomNumber}-${cycle > 1 ? cycle : ""}${suffix}`;
}

export async function GET(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  const { propertyId } = await params;
  try {
    if (!(await hasManagementPermission(result.context, "roomsBeds", "View"))) {
      return managementJson(request, { message: "Room view permission is required." }, 403);
    }
    if (
      !(await hasPropertyAccess(result.context, propertyId)) ||
      !(await propertyBelongsToOrganization(propertyId, result.context.organizationId))
    ) {
      return managementJson(request, { message: "Property access is denied." }, 404);
    }
    return managementJson(request, { items: await loadManagementRooms(propertyId) });
  } catch (error) {
    console.error("Could not load management rooms.", error);
    return managementJson(request, { message: "Could not load rooms." }, 500);
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  const { propertyId } = await params;
  try {
    if (!(await hasManagementPermission(result.context, "roomsBeds", "Create"))) {
      return managementJson(request, { message: "Room creation permission is required." }, 403);
    }
    if (
      !(await hasPropertyAccess(result.context, propertyId)) ||
      !(await propertyBelongsToOrganization(propertyId, result.context.organizationId))
    ) {
      return managementJson(request, { message: "Property access is denied." }, 404);
    }
    if (
      (await getPropertyInventoryStatus(propertyId, result.context.organizationId)) ===
      "archived"
    ) {
      return managementJson(request, { message: "Archived properties cannot receive new rooms." }, 409);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return managementJson(request, { message: "Request body must be valid JSON." }, 400);
    }
    const parsed = roomInputSchema.safeParse(body);
    if (!parsed.success) {
      return managementJson(
        request,
        { message: "Check the room details.", issues: parsed.error.issues },
        400,
      );
    }

    const db = getDatabase();
    const duplicate = await db
      .select({ id: rooms.id })
      .from(rooms)
      .where(
        and(
          eq(rooms.propertyId, propertyId),
          ilike(rooms.name, parsed.data.roomNumber.trim()),
        ),
      )
      .limit(1);
    if (duplicate.length > 0) {
      return managementJson(request, { message: "That room number already exists at this property." }, 409);
    }

    const categoryId = await ensureRoomCategory(propertyId, parsed.data);
    const amenityValues = await ensureRoomAmenities(categoryId, parsed.data.amenities);
    const roomId = crypto.randomUUID();
    const now = new Date();
    const bedsToCreate = Array.from({ length: parsed.data.totalBeds }, (_, index) => ({
      id: crypto.randomUUID(),
      roomId,
      label: bedLabel(parsed.data.roomNumber.trim(), index),
      monthlyRentPaise: Math.round(parsed.data.defaultMonthlyRentPerBed * 100),
      securityDepositPaise: Math.round(parsed.data.securityDeposit * 100),
      status: "available" as const,
      createdAt: now,
      updatedAt: now,
    }));

    const roomInsert = db.insert(rooms).values({
        id: roomId,
        propertyId,
        roomCategoryId: categoryId,
        name: parsed.data.roomNumber.trim(),
        floor: parsed.data.floor.trim(),
        description: parsed.data.description.trim(),
        status: "active",
        createdAt: now,
        updatedAt: now,
      });
    const bedInsert = db.insert(beds).values(bedsToCreate);
    const removeAmenities = db
      .delete(roomCategoryAmenities)
      .where(eq(roomCategoryAmenities.roomCategoryId, categoryId));
    const publishCategory = db
        .update(roomCategories)
        .set({
          published: true,
          availability: "verified_available",
          availableFrom: now.toISOString().slice(0, 10),
          availabilityVerifiedAt: now,
          updatedAt: now,
        })
        .where(eq(roomCategories.id, categoryId));
    const audit = db.insert(organizationAuditEvents).values({
        organizationId: result.context.organizationId,
        actorUserId: result.context.user.id,
        resourceType: "room",
        resourceId: roomId,
        action: "created",
        details: {
          propertyId,
          roomNumber: parsed.data.roomNumber.trim(),
          bedCount: parsed.data.totalBeds,
        },
      });
    if (amenityValues.length > 0) {
      await db.batch([
        roomInsert,
        bedInsert,
        removeAmenities,
        db.insert(roomCategoryAmenities).values(amenityValues),
        publishCategory,
        ...roomPricingStatements(propertyId, categoryId, parsed.data, now),
        audit,
      ]);
    } else {
      await db.batch([
        roomInsert,
        bedInsert,
        removeAmenities,
        publishCategory,
        ...roomPricingStatements(propertyId, categoryId, parsed.data, now),
        audit,
      ]);
    }
    await recalculateCategoryAvailability(categoryId);

    const items = await loadManagementRooms(propertyId);
    const room = items.find((item) => item.id === roomId);
    if (!room) {
      return managementJson(request, { message: "The room was saved, but could not be reloaded." }, 500);
    }
    return managementJson(request, { room }, 201);
  } catch (error) {
    console.error("Could not create management room.", error);
    return managementJson(request, { message: "Could not save the room." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
