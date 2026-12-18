import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  bedReservations,
  beds,
  organizationAuditEvents,
  roomCategories,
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
  bedStatusToDatabase,
  propertyBelongsToOrganization,
  recalculateCategoryAvailability,
  bedStatusFromDatabase,
} from "@/lib/management-room-input";

type RouteContext = {
  params: Promise<{ propertyId: string; roomId: string; bedId: string }>;
};

const bedUpdateSchema = z.union([
  z.object({ status: z.enum(["Available", "Under maintenance"]) }).strict(),
  z.object({
    monthlyRent: z.number().finite().min(0.01).max(10_000_000),
  }).strict(),
]);

export async function PATCH(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  const { propertyId, roomId, bedId } = await params;
  try {
    if (!(await hasManagementPermission(result.context, "roomsBeds", "Edit"))) {
      return managementJson(request, { message: "Bed edit permission is required." }, 403);
    }
    if (
      !(await hasPropertyAccess(result.context, propertyId)) ||
      !(await propertyBelongsToOrganization(propertyId, result.context.organizationId))
    ) {
      return managementJson(request, { message: "Property access is denied." }, 404);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return managementJson(request, { message: "Request body must be valid JSON." }, 400);
    }
    const parsed = bedUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return managementJson(
        request,
        { message: "Provide a valid bed status or rent amount.", issues: parsed.error.issues },
        400,
      );
    }

    const db = getDatabase();
    const [bed] = await db
      .select({
        id: beds.id,
        status: beds.status,
        monthlyRentPaise: beds.monthlyRentPaise,
        roomCategoryId: rooms.roomCategoryId,
      })
      .from(beds)
      .innerJoin(rooms, eq(rooms.id, beds.roomId))
      .innerJoin(roomCategories, eq(roomCategories.id, rooms.roomCategoryId))
      .where(
        and(
          eq(beds.id, bedId),
          eq(beds.roomId, roomId),
          eq(rooms.id, roomId),
          eq(rooms.propertyId, propertyId),
        ),
      )
      .limit(1);
    if (!bed) return managementJson(request, { message: "Bed was not found." }, 404);

    const now = new Date();
    if ("monthlyRent" in parsed.data) {
      if (bed.status !== "available") {
        return managementJson(
          request,
          { message: "Rent can only be changed on an available bed." },
          409,
        );
      }
      const monthlyRentPaise = Math.round(parsed.data.monthlyRent * 100);
      await db.batch([
        db
          .update(beds)
          .set({ monthlyRentPaise, updatedAt: now })
          .where(and(eq(beds.id, bedId), eq(beds.roomId, roomId))),
        db.insert(organizationAuditEvents).values({
          organizationId: result.context.organizationId,
          actorUserId: result.context.user.id,
          resourceType: "bed",
          resourceId: bedId,
          action: "rent_updated",
          details: {
            propertyId,
            roomId,
            previousRentPaise: bed.monthlyRentPaise,
            monthlyRentPaise,
          },
        }),
      ]);
    } else {
      const nextStatus = bedStatusToDatabase[parsed.data.status];
      if (bed.status === nextStatus) {
        return managementJson(request, { message: "The bed already has that status." }, 409);
      }
      const validTransition =
        (bed.status === "available" && nextStatus === "blocked") ||
        (bed.status === "reserved" &&
          (nextStatus === "available" || nextStatus === "blocked")) ||
        (bed.status === "blocked" && nextStatus === "available");
      if (!validTransition) {
        return managementJson(request, { message: "That bed status transition is not allowed." }, 409);
      }

      if (bed.status === "reserved") {
        const [reservation] = await db
          .select({ id: bedReservations.id })
          .from(bedReservations)
          .where(
            and(
              eq(bedReservations.bedId, bedId),
              inArray(bedReservations.status, ["reserved", "checked_in"]),
            ),
          )
          .limit(1);
        if (reservation) {
          return managementJson(
            request,
            { message: "Release this bed through its linked booking or tenant workflow." },
            409,
          );
        }
      }

      await db.batch([
        db
          .update(beds)
          .set({ status: nextStatus, updatedAt: now })
          .where(and(eq(beds.id, bedId), eq(beds.roomId, roomId))),
        db.insert(organizationAuditEvents).values({
          organizationId: result.context.organizationId,
          actorUserId: result.context.user.id,
          resourceType: "bed",
          resourceId: bedId,
          action: "status_updated",
          details: { propertyId, roomId, previousStatus: bed.status, status: nextStatus },
        }),
      ]);
      await recalculateCategoryAvailability(bed.roomCategoryId);
    }

    const [updated] = await db
      .select({ id: beds.id, label: beds.label, status: beds.status, monthlyRentPaise: beds.monthlyRentPaise })
      .from(beds)
      .where(and(eq(beds.id, bedId), eq(beds.roomId, roomId)))
      .limit(1);
    if (!updated) {
      return managementJson(request, { message: "The bed was updated, but could not be reloaded." }, 500);
    }
    return managementJson(request, {
      bed: {
        id: updated.id,
        label: updated.label,
        status: bedStatusFromDatabase(updated.status),
        monthlyRent: updated.monthlyRentPaise / 100,
      },
    });
  } catch (error) {
    console.error("Could not update management bed.", error);
    return managementJson(request, { message: "Could not update the bed." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
