import { and, eq, ilike, inArray, ne, sql } from "drizzle-orm";
import { getDatabase } from "@/db";
import {
  bedReservations,
  beds,
  organizationAuditEvents,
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

type RouteContext = { params: Promise<{ propertyId: string; roomId: string }> };
function bedLabel(roomNumber: string, index: number) {
  const suffix = String.fromCharCode(65 + (index % 26));
  const cycle = Math.floor(index / 26) + 1;
  return `${roomNumber}-${cycle > 1 ? cycle : ""}${suffix}`;
}

export async function GET(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  const { propertyId, roomId } = await params;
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
    const room = (await loadManagementRooms(propertyId)).find((item) => item.id === roomId);
    if (!room) return managementJson(request, { message: "Room was not found." }, 404);
    return managementJson(request, { room });
  } catch (error) {
    console.error("Could not load management room.", error);
    return managementJson(request, { message: "Could not load the room." }, 500);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  const { propertyId, roomId } = await params;
  try {
    if (!(await hasManagementPermission(result.context, "roomsBeds", "Edit"))) {
      return managementJson(request, { message: "Room edit permission is required." }, 403);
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
      return managementJson(request, { message: "Archived properties cannot be edited." }, 409);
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
    const [existing] = await db
      .select({
        id: rooms.id,
        roomCategoryId: rooms.roomCategoryId,
        status: rooms.status,
      })
      .from(rooms)
      .where(and(eq(rooms.id, roomId), eq(rooms.propertyId, propertyId)))
      .limit(1);
    if (!existing) return managementJson(request, { message: "Room was not found." }, 404);

    const [duplicate] = await db
      .select({ id: rooms.id })
      .from(rooms)
      .where(
        and(
          eq(rooms.propertyId, propertyId),
          ne(rooms.id, roomId),
          ilike(rooms.name, parsed.data.roomNumber.trim()),
        ),
      )
      .limit(1);
    if (duplicate) {
      return managementJson(request, { message: "That room number already exists at this property." }, 409);
    }

    const currentBeds = await db
      .select({
        id: beds.id,
        label: beds.label,
        status: beds.status,
      })
      .from(beds)
      .where(eq(beds.roomId, roomId))
      .orderBy(beds.createdAt);
    const removeBeds = currentBeds.slice(parsed.data.totalBeds);
    if (removeBeds.some((bed) => bed.status !== "available")) {
      return managementJson(
        request,
        { message: "Only available beds can be removed from a room." },
        409,
      );
    }
    const allocatedCount = currentBeds.filter((bed) =>
      bed.status === "occupied" || bed.status === "reserved",
    ).length;
    if (parsed.data.occupancyCapacity < allocatedCount) {
      return managementJson(
        request,
        { message: "Room capacity cannot be less than its allocated beds." },
        409,
      );
    }

    if (removeBeds.length > 0) {
      const activeReservations = await db
        .select({ id: bedReservations.id })
        .from(bedReservations)
        .where(
          and(
            eq(bedReservations.roomId, roomId),
            inArray(bedReservations.bedId, removeBeds.map((bed) => bed.id)),
            inArray(bedReservations.status, ["reserved", "checked_in"]),
          ),
        )
        .limit(1);
      if (activeReservations.length > 0) {
        return managementJson(request, { message: "A bed with an active reservation cannot be removed." }, 409);
      }
    }

    const categoryId = await ensureRoomCategory(propertyId, parsed.data);
    const amenityValues = await ensureRoomAmenities(categoryId, parsed.data.amenities);
    const now = new Date();
    const bedsToAdd = Array.from(
      { length: Math.max(0, parsed.data.totalBeds - currentBeds.length) },
      (_, index) => {
        const absoluteIndex = currentBeds.length + index;
        const suffix = String.fromCharCode(65 + (absoluteIndex % 26));
        const cycle = Math.floor(absoluteIndex / 26) + 1;
        return {
          id: crypto.randomUUID(),
          roomId,
          label: `${parsed.data.roomNumber.trim()}-${cycle > 1 ? cycle : ""}${suffix}`,
          monthlyRentPaise: Math.round(parsed.data.defaultMonthlyRentPerBed * 100),
          securityDepositPaise: Math.round(parsed.data.securityDeposit * 100),
          status: "available" as const,
          createdAt: now,
          updatedAt: now,
        };
      },
    );
    const updatedBeds = currentBeds.filter(
      (bed) => !removeBeds.some((removed) => removed.id === bed.id),
    );
    const bedLabels = sql`case ${beds.id} ${sql.join(
      updatedBeds.map((bed, index) =>
        sql`when ${bed.id} then ${bedLabel(parsed.data.roomNumber.trim(), index)}`,
      ),
      sql` `,
    )} else ${beds.label} end`;
    const deleteRemovedBeds = db
      .delete(beds)
      .where(inArray(beds.id, removeBeds.map((bed) => bed.id)));
    const updateRoom = db
      .update(rooms)
      .set({
        roomCategoryId: categoryId,
        name: parsed.data.roomNumber.trim(),
        floor: parsed.data.floor.trim(),
        description: parsed.data.description.trim(),
        updatedAt: now,
      })
      .where(and(eq(rooms.id, roomId), eq(rooms.propertyId, propertyId)));
    const updateBedLabels = db
      .update(beds)
      .set({ label: bedLabels, updatedAt: now })
      .where(inArray(beds.id, updatedBeds.map((bed) => bed.id)));
    const updateAvailableBedRent = db
      .update(beds)
      .set({
        monthlyRentPaise: Math.round(parsed.data.defaultMonthlyRentPerBed * 100),
        securityDepositPaise: Math.round(parsed.data.securityDeposit * 100),
        updatedAt: now,
      })
      .where(and(eq(beds.roomId, roomId), eq(beds.status, "available")));
    const removeAmenities = db
      .delete(roomCategoryAmenities)
      .where(eq(roomCategoryAmenities.roomCategoryId, categoryId));
    const audit = db.insert(organizationAuditEvents).values({
        organizationId: result.context.organizationId,
        actorUserId: result.context.user.id,
        resourceType: "room",
        resourceId: roomId,
        action: "updated",
        details: {
          propertyId,
          previousRoomCategoryId: existing.roomCategoryId,
          roomCategoryId: categoryId,
          removedBeds: removeBeds.length,
          addedBeds: bedsToAdd.length,
        },
      });

    if (bedsToAdd.length > 0 && amenityValues.length > 0) {
      await db.batch([
        deleteRemovedBeds,
        updateRoom,
        updateBedLabels,
        updateAvailableBedRent,
        db.insert(beds).values(bedsToAdd),
        removeAmenities,
        db.insert(roomCategoryAmenities).values(amenityValues),
        ...roomPricingStatements(propertyId, categoryId, parsed.data, now),
        audit,
      ]);
    } else if (bedsToAdd.length > 0) {
      await db.batch([
        deleteRemovedBeds,
        updateRoom,
        updateBedLabels,
        updateAvailableBedRent,
        db.insert(beds).values(bedsToAdd),
        removeAmenities,
        ...roomPricingStatements(propertyId, categoryId, parsed.data, now),
        audit,
      ]);
    } else if (amenityValues.length > 0) {
      await db.batch([
        deleteRemovedBeds,
        updateRoom,
        updateBedLabels,
        updateAvailableBedRent,
        removeAmenities,
        db.insert(roomCategoryAmenities).values(amenityValues),
        ...roomPricingStatements(propertyId, categoryId, parsed.data, now),
        audit,
      ]);
    } else {
      await db.batch([
        deleteRemovedBeds,
        updateRoom,
        updateBedLabels,
        updateAvailableBedRent,
        removeAmenities,
        ...roomPricingStatements(propertyId, categoryId, parsed.data, now),
        audit,
      ]);
    }
    await Promise.all([
      recalculateCategoryAvailability(existing.roomCategoryId),
      recalculateCategoryAvailability(categoryId),
    ]);

    const room = (await loadManagementRooms(propertyId)).find((item) => item.id === roomId);
    return room
      ? managementJson(request, { room })
      : managementJson(request, { message: "The room was saved, but could not be reloaded." }, 500);
  } catch (error) {
    console.error("Could not update management room.", error);
    return managementJson(request, { message: "Could not save the room." }, 500);
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  const { propertyId, roomId } = await params;
  try {
    if (!(await hasManagementPermission(result.context, "roomsBeds", "Delete"))) {
      return managementJson(request, { message: "Room deletion permission is required." }, 403);
    }
    if (
      !(await hasPropertyAccess(result.context, propertyId)) ||
      !(await propertyBelongsToOrganization(propertyId, result.context.organizationId))
    ) {
      return managementJson(request, { message: "Property access is denied." }, 404);
    }

    const db = getDatabase();
    const [room] = await db
      .select({ id: rooms.id, roomCategoryId: rooms.roomCategoryId })
      .from(rooms)
      .where(and(eq(rooms.id, roomId), eq(rooms.propertyId, propertyId)))
      .limit(1);
    if (!room) return managementJson(request, { message: "Room was not found." }, 404);

    const assigned = await db
      .select({ id: beds.id })
      .from(beds)
      .where(and(eq(beds.roomId, roomId), ne(beds.status, "available")))
      .limit(1);
    if (assigned.length > 0) {
      return managementJson(
        request,
        { message: "A room with reserved, occupied, or maintenance beds cannot be archived." },
        409,
      );
    }

    const now = new Date();
    await db.batch([
      db
        .update(rooms)
        .set({ status: "inactive", updatedAt: now })
        .where(and(eq(rooms.id, roomId), eq(rooms.propertyId, propertyId))),
      db.insert(organizationAuditEvents).values({
        organizationId: result.context.organizationId,
        actorUserId: result.context.user.id,
        resourceType: "room",
        resourceId: roomId,
        action: "archived",
        details: { propertyId },
      }),
    ]);
    await recalculateCategoryAvailability(room.roomCategoryId);
    return managementJson(request, { archived: true });
  } catch (error) {
    console.error("Could not archive management room.", error);
    return managementJson(request, { message: "Could not archive the room." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
