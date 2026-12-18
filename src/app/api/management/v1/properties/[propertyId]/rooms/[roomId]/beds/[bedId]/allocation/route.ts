import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  bedReservations,
  beds,
  bookingEnquiries,
  bookings,
  organizationAuditEvents,
  properties,
  rooms,
  tenants,
} from "@/db/schema";
import {
  getOrganizationContext,
  hasManagementPermission,
  hasPropertyAccess,
  managementJson,
  managementOptions,
  type OrganizationContext,
} from "@/lib/management-api";
import {
  propertyBelongsToOrganization,
  recalculateCategoryAvailability,
} from "@/lib/management-room-input";

type RouteContext = {
  params: Promise<{ propertyId: string; roomId: string; bedId: string }>;
};

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Use a valid calendar date.");

const reserveSchema = z.object({
  action: z.literal("reserve"),
  bookingId: z.string().uuid().optional(),
  tenantId: z.string().uuid().optional(),
  moveInDate: dateSchema,
  expectedMoveOutDate: dateSchema,
}).strict().refine(
  (value) => Boolean(value.bookingId) !== Boolean(value.tenantId),
  "Provide exactly one booking or tenant.",
);

const convertSchema = z.object({
  action: z.literal("convert_booking_to_tenant"),
  bookingId: z.string().uuid(),
  tenantId: z.string().uuid(),
  actualDate: dateSchema,
}).strict();

const postSchema = z.discriminatedUnion("action", [reserveSchema, convertSchema]);

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("check_in"),
    tenantId: z.string().uuid(),
    actualDate: dateSchema,
  }).strict(),
  z.object({
    action: z.literal("release"),
    tenantId: z.string().uuid().optional(),
    bookingId: z.string().uuid().optional(),
    actualDate: dateSchema.optional(),
  }).strict().refine(
    (value) => Boolean(value.tenantId) !== Boolean(value.bookingId),
    "Provide exactly one tenant or booking.",
  ),
  z.object({
    action: z.literal("reschedule"),
    bookingId: z.string().uuid(),
    moveInDate: dateSchema,
    expectedMoveOutDate: dateSchema,
  }).strict(),
]);

function isValidStay(moveInDate: string, expectedMoveOutDate: string) {
  return expectedMoveOutDate > moveInDate;
}

function allocationConflictMessage(error: unknown) {
  if (!error || typeof error !== "object" || !("code" in error)) return null;
  if (error.code === "23P01") {
    return "The bed is already reserved for overlapping dates.";
  }
  if (error.code === "23505") {
    return "This booking already has an allocation.";
  }
  return null;
}

async function checkAuthorization(
  request: Request,
  context: OrganizationContext,
  propertyId: string,
  resource: "bookings" | "tenants",
) {
  if (
    !(await hasManagementPermission(context, "roomsBeds", "Edit")) ||
    !(await hasManagementPermission(context, resource, "Edit"))
  ) {
    return managementJson(request, { message: "Bed allocation permission is required." }, 403);
  }
  if (
    !(await hasPropertyAccess(context, propertyId)) ||
    !(await propertyBelongsToOrganization(propertyId, context.organizationId))
  ) {
    return managementJson(request, { message: "Property access is denied." }, 404);
  }
  return null;
}

async function loadTarget(propertyId: string, roomId: string, bedId: string) {
  const [target] = await getDatabase()
    .select({
      bedId: beds.id,
      bedStatus: beds.status,
      roomId: rooms.id,
      roomCategoryId: rooms.roomCategoryId,
      propertyId: properties.id,
      organizationId: properties.organizationId,
    })
    .from(beds)
    .innerJoin(rooms, eq(rooms.id, beds.roomId))
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .where(
      and(
        eq(beds.id, bedId),
        eq(beds.roomId, roomId),
        eq(rooms.id, roomId),
        eq(rooms.propertyId, propertyId),
      ),
    )
    .limit(1);
  return target;
}

async function parseBody<TSchema extends z.ZodType>(
  request: Request,
  schema: TSchema,
): Promise<{ response: Response } | { data: z.infer<TSchema> }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { response: managementJson(request, { message: "Request body must be valid JSON." }, 400) };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      response: managementJson(
        request,
        { message: "Provide valid bed allocation details.", issues: parsed.error.issues },
        400,
      ),
    };
  }
  return { data: parsed.data };
}

export async function POST(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  const { propertyId, roomId, bedId } = await params;
  try {
    const parsedBody = await parseBody(request, postSchema);
    if ("response" in parsedBody) return parsedBody.response;
    const body = parsedBody.data;
    if (body.action === "reserve" && !isValidStay(body.moveInDate, body.expectedMoveOutDate)) {
      return managementJson(request, { message: "Check-out must be after check-in." }, 400);
    }

    const authorization = await checkAuthorization(
      request,
      result.context,
      propertyId,
      body.action === "reserve" ? (body.tenantId ? "tenants" : "bookings") : "tenants",
    );
    if (authorization) return authorization;
    if (
      body.action === "convert_booking_to_tenant" &&
      !(await hasManagementPermission(result.context, "bookings", "Edit"))
    ) {
      return managementJson(request, { message: "Booking edit permission is required." }, 403);
    }

    const target = await loadTarget(propertyId, roomId, bedId);
    if (!target) return managementJson(request, { message: "Bed was not found." }, 404);
    const db = getDatabase();
    const now = new Date();

    if (body.action === "reserve") {
      const [booking] = body.tenantId
        ? await db
            .select({
              id: bookings.id,
              status: bookings.status,
              roomCategoryId: bookings.roomCategoryId,
              moveInDate: bookings.moveInDate,
              expectedMoveOutDate: bookings.expectedMoveOutDate,
              enquiryStatus: bookingEnquiries.status,
              tenantId: tenants.id,
              tenantMoveOutDate: tenants.moveOutDate,
            })
            .from(tenants)
            .innerJoin(bookings, eq(bookings.id, tenants.bookingId))
            .innerJoin(bookingEnquiries, eq(bookingEnquiries.id, bookings.enquiryId))
            .where(and(eq(tenants.id, body.tenantId), eq(bookings.propertyId, propertyId)))
            .limit(1)
        : await db
            .select({
              id: bookings.id,
              status: bookings.status,
              roomCategoryId: bookings.roomCategoryId,
              moveInDate: bookings.moveInDate,
              expectedMoveOutDate: bookings.expectedMoveOutDate,
              enquiryStatus: bookingEnquiries.status,
              tenantId: sql<string | null>`null`,
              tenantMoveOutDate: sql<string | null>`null`,
            })
            .from(bookings)
            .innerJoin(bookingEnquiries, eq(bookingEnquiries.id, bookings.enquiryId))
            .where(and(eq(bookings.id, body.bookingId!), eq(bookings.propertyId, propertyId)))
            .limit(1);

      if (
        !booking ||
        !(
          booking.status === "confirmed" ||
          (booking.status === "pending" && booking.enquiryStatus === "approved")
        ) ||
        !booking.expectedMoveOutDate
      ) {
        return managementJson(request, { message: "An owner-approved booking with a complete stay is required." }, 409);
      }
      if (booking.roomCategoryId && booking.roomCategoryId !== target.roomCategoryId) {
        return managementJson(request, { message: "The booking is for a different room category." }, 409);
      }
      if (body.tenantId && booking.tenantMoveOutDate) {
        return managementJson(request, { message: "The tenant has already checked out." }, 409);
      }
      if (
        booking.moveInDate !== body.moveInDate ||
        booking.expectedMoveOutDate !== body.expectedMoveOutDate
      ) {
        return managementJson(request, { message: "Reservation dates must match the confirmed booking." }, 409);
      }
      if (target.bedStatus !== "available") {
        return managementJson(request, { message: "The bed is not available for reservation." }, 409);
      }

      try {
        const eligibleTenantCte = body.tenantId
          ? sql`
            eligible_tenant as (
              select id
              from ${tenants}
              where id = ${body.tenantId}::uuid
                and booking_id = ${booking.id}::uuid
                and move_out_date is null
              for update
            ),
          `
          : sql``;
        const eligibleTenantJoin = body.tenantId
          ? sql`cross join eligible_tenant`
          : sql``;
        const inserted = await db.execute(sql`
          with eligible_bed as (
            select id
            from ${beds}
            where id = ${bedId}::uuid
              and room_id = ${roomId}::uuid
              and status = 'available'
            for update
          ),
          eligible_booking as (
            select id
            from ${bookings}
            where id = ${booking.id}::uuid
              and property_id = ${propertyId}::uuid
              and (
                status = 'confirmed'
                or (
                  status = 'pending'
                  and exists (
                    select 1 from ${bookingEnquiries}
                    where id = ${bookings.enquiryId}
                      and status = 'approved'
                  )
                )
              )
              and move_in_date = ${body.moveInDate}::date
              and expected_move_out_date = ${body.expectedMoveOutDate}::date
            for update
          ),
          ${eligibleTenantCte}
          inserted_reservation as (
            insert into ${bedReservations} (
              property_id, room_id, bed_id, booking_id,
              move_in_date, expected_move_out_date, status, created_at, updated_at
            )
            select
              ${propertyId}::uuid, ${roomId}::uuid, ${bedId}::uuid, ${booking.id}::uuid,
              ${body.moveInDate}::date, ${body.expectedMoveOutDate}::date,
              'reserved'::bed_reservation_status, ${now}, ${now}
            from eligible_bed
            cross join eligible_booking
            ${eligibleTenantJoin}
            returning bed_id
          ),
          updated_bed as (
            update ${beds}
            set status = 'reserved', updated_at = ${now}
            where id in (select bed_id from inserted_reservation)
            returning id
          ),
          audit as (
            insert into ${organizationAuditEvents} (
              organization_id, actor_user_id, resource_type, resource_id, action, details
            )
            select
              ${result.context.organizationId}::uuid, ${result.context.user.id},
              'bed', ${bedId}, 'reservation_created',
              ${JSON.stringify({ propertyId, roomId, bookingId: booking.id })}::jsonb
            from updated_bed
            returning id
          )
          select updated_bed.id
          from updated_bed
          cross join audit
        `);
        if (inserted.rows.length === 0) {
          return managementJson(request, { message: "The bed is no longer available for reservation." }, 409);
        }
        await recalculateCategoryAvailability(target.roomCategoryId);
      } catch (error) {
        const conflict = allocationConflictMessage(error);
        if (conflict) return managementJson(request, { message: conflict }, 409);
        throw error;
      }
      return managementJson(request, { ok: true }, 201);
    }

    const [booking] = await db
      .select({
        id: bookings.id,
        status: bookings.status,
        roomCategoryId: bookings.roomCategoryId,
        moveInDate: bookings.moveInDate,
        expectedMoveOutDate: bookings.expectedMoveOutDate,
        customerName: bookingEnquiries.customerName,
        customerEmail: bookingEnquiries.customerEmail,
        customerPhone: bookingEnquiries.customerPhone,
        userId: bookings.userId,
      })
      .from(bookings)
      .innerJoin(bookingEnquiries, eq(bookingEnquiries.id, bookings.enquiryId))
      .where(and(eq(bookings.id, body.bookingId), eq(bookings.propertyId, propertyId)))
      .limit(1);
    if (
      !booking ||
      booking.status !== "confirmed" ||
      (booking.roomCategoryId && booking.roomCategoryId !== target.roomCategoryId) ||
      !booking.expectedMoveOutDate ||
      body.actualDate < booking.moveInDate ||
      body.actualDate >= booking.expectedMoveOutDate
    ) {
      return managementJson(request, { message: "The booking is not eligible for check-in on that date." }, 409);
    }
    const [reservation] = await db
      .select({
        id: bedReservations.id,
        status: bedReservations.status,
        moveInDate: bedReservations.moveInDate,
        expectedMoveOutDate: bedReservations.expectedMoveOutDate,
      })
      .from(bedReservations)
      .where(
        and(
          eq(bedReservations.propertyId, propertyId),
          eq(bedReservations.roomId, roomId),
          eq(bedReservations.bedId, bedId),
          eq(bedReservations.bookingId, booking.id),
          eq(bedReservations.status, "reserved"),
        ),
      )
      .limit(1);
    if (
      !reservation ||
      reservation.moveInDate !== booking.moveInDate ||
      reservation.expectedMoveOutDate !== booking.expectedMoveOutDate ||
      target.bedStatus !== "reserved"
    ) {
      return managementJson(request, { message: "The booking does not hold this bed reservation." }, 409);
    }
    const [existingTenant] = await db
      .select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.bookingId, booking.id))
      .limit(1);
    if (existingTenant) {
      return managementJson(request, { message: "This booking already has a tenant record." }, 409);
    }

    const checkedIn = await db.execute(sql`
      with eligible_booking as (
        select id
        from ${bookings}
        where id = ${booking.id}::uuid
          and property_id = ${propertyId}::uuid
          and status = 'confirmed'
        for update
      ),
      updated_reservation as (
        update ${bedReservations}
        set status = 'checked_in', updated_at = ${now}
        where id = ${reservation.id}::uuid
          and status = 'reserved'
          and exists (select 1 from eligible_booking)
          and not exists (
            select 1 from ${tenants}
            where booking_id = ${booking.id}::uuid
          )
        returning booking_id
      ),
      inserted_tenant as (
        insert into ${tenants} (
          id, booking_id, user_id, full_name, email, phone,
          move_in_date, created_at, updated_at
        )
        select
          ${body.tenantId}::uuid, ${booking.id}::uuid, ${booking.userId},
          ${booking.customerName}, ${booking.customerEmail}, ${booking.customerPhone},
          ${body.actualDate}::date, ${now}, ${now}
        from updated_reservation
        returning id
      ),
      updated_bed as (
        update ${beds}
        set status = 'occupied', updated_at = ${now}
        where id = ${bedId}::uuid
          and room_id = ${roomId}::uuid
          and exists (select 1 from inserted_tenant)
        returning id
      ),
      audit as (
        insert into ${organizationAuditEvents} (
          organization_id, actor_user_id, resource_type, resource_id, action, details
        )
        select
          ${result.context.organizationId}::uuid, ${result.context.user.id},
          'bed', ${bedId}, 'booking_checked_in',
          ${JSON.stringify({ propertyId, roomId, bookingId: booking.id, tenantId: body.tenantId })}::jsonb
        from updated_bed
        returning id
      )
      select updated_bed.id
      from updated_bed
      cross join audit
    `);
    if (checkedIn.rows.length === 0) {
      return managementJson(request, { message: "The booking could not be checked in; reload and try again." }, 409);
    }
    return managementJson(request, { ok: true, tenantId: body.tenantId }, 201);
  } catch (error) {
    const conflict = allocationConflictMessage(error);
    if (conflict) return managementJson(request, { message: conflict }, 409);
    console.error("Could not allocate management bed.", error);
    return managementJson(request, { message: "Could not allocate the bed." }, 500);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  const { propertyId, roomId, bedId } = await params;
  try {
    const parsedBody = await parseBody(request, patchSchema);
    if ("response" in parsedBody) return parsedBody.response;
    const body = parsedBody.data;
    if (
      body.action === "reschedule" &&
      !isValidStay(body.moveInDate, body.expectedMoveOutDate)
    ) {
      return managementJson(request, { message: "Check-out must be after check-in." }, 400);
    }
    const resource =
      body.action === "check_in" || (body.action === "release" && body.tenantId)
        ? "tenants"
        : "bookings";
    const authorization = await checkAuthorization(request, result.context, propertyId, resource);
    if (authorization) return authorization;

    const target = await loadTarget(propertyId, roomId, bedId);
    if (!target) return managementJson(request, { message: "Bed was not found." }, 404);
    const db = getDatabase();
    const now = new Date();

    if (body.action === "check_in") {
      const [tenant] = await db
        .select({
          id: tenants.id,
          bookingId: bookings.id,
          bookingStatus: bookings.status,
          roomCategoryId: bookings.roomCategoryId,
          moveInDate: bookings.moveInDate,
          expectedMoveOutDate: bookings.expectedMoveOutDate,
          moveOutDate: tenants.moveOutDate,
        })
        .from(tenants)
        .innerJoin(bookings, eq(bookings.id, tenants.bookingId))
        .where(and(eq(tenants.id, body.tenantId), eq(bookings.propertyId, propertyId)))
        .limit(1);
      if (
        !tenant ||
        tenant.bookingStatus !== "confirmed" ||
        (tenant.roomCategoryId && tenant.roomCategoryId !== target.roomCategoryId) ||
        tenant.moveOutDate ||
        !tenant.expectedMoveOutDate ||
        body.actualDate < tenant.moveInDate ||
        body.actualDate >= tenant.expectedMoveOutDate
      ) {
        return managementJson(request, { message: "The tenant is not eligible for check-in on that date." }, 409);
      }
      const [reservation] = await db
        .select({ id: bedReservations.id })
        .from(bedReservations)
        .where(
          and(
            eq(bedReservations.propertyId, propertyId),
            eq(bedReservations.roomId, roomId),
            eq(bedReservations.bedId, bedId),
            eq(bedReservations.bookingId, tenant.bookingId),
            eq(bedReservations.status, "reserved"),
          ),
        )
        .limit(1);
      if (!reservation || target.bedStatus !== "reserved") {
        return managementJson(request, { message: "The tenant does not hold this bed reservation." }, 409);
      }
      const checkedIn = await db.execute(sql`
        with eligible_booking as (
          select id
          from ${bookings}
          where id = ${tenant.bookingId}::uuid
            and property_id = ${propertyId}::uuid
            and status = 'confirmed'
          for update
        ),
        updated_reservation as (
          update ${bedReservations}
          set status = 'checked_in', updated_at = ${now}
          where id = ${reservation.id}::uuid
            and status = 'reserved'
            and exists (select 1 from eligible_booking)
          returning booking_id
        ),
        updated_tenant as (
          update ${tenants}
          set move_in_date = ${body.actualDate}::date, updated_at = ${now}
          where id = ${tenant.id}::uuid
            and move_out_date is null
            and exists (
              select 1 from updated_reservation
              where booking_id = ${tenant.bookingId}::uuid
            )
          returning id
        ),
        updated_bed as (
          update ${beds}
          set status = 'occupied', updated_at = ${now}
          where id = ${bedId}::uuid
            and room_id = ${roomId}::uuid
            and exists (select 1 from updated_tenant)
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'bed', ${bedId}, 'tenant_checked_in',
            ${JSON.stringify({ propertyId, roomId, bookingId: tenant.bookingId, tenantId: tenant.id })}::jsonb
          from updated_bed
          returning id
        )
        select updated_bed.id
        from updated_bed
        cross join audit
      `);
      if (checkedIn.rows.length === 0) {
        return managementJson(request, { message: "The tenant could not be checked in; reload and try again." }, 409);
      }
      await recalculateCategoryAvailability(target.roomCategoryId);
      return managementJson(request, { ok: true });
    }

    if (body.action === "release") {
      const [reservation] = body.tenantId
        ? await db
            .select({
              id: bedReservations.id,
              bookingId: bookings.id,
              status: bedReservations.status,
              tenantId: tenants.id,
            })
            .from(tenants)
            .innerJoin(bookings, eq(bookings.id, tenants.bookingId))
            .innerJoin(bedReservations, eq(bedReservations.bookingId, bookings.id))
            .where(
              and(
                eq(tenants.id, body.tenantId),
                eq(bookings.propertyId, propertyId),
                eq(bedReservations.roomId, roomId),
                eq(bedReservations.bedId, bedId),
                inArray(bedReservations.status, ["reserved", "checked_in"]),
              ),
            )
            .limit(1)
        : await db
            .select({
              id: bedReservations.id,
              bookingId: bookings.id,
              status: bedReservations.status,
              tenantId: sql<string | null>`null`,
            })
            .from(bedReservations)
            .innerJoin(bookings, eq(bookings.id, bedReservations.bookingId))
            .where(
              and(
                eq(bedReservations.bookingId, body.bookingId!),
                eq(bookings.propertyId, propertyId),
                eq(bedReservations.roomId, roomId),
                eq(bedReservations.bedId, bedId),
                inArray(bedReservations.status, ["reserved", "checked_in"]),
              ),
            )
            .limit(1);
      if (!reservation) {
        return managementJson(request, { message: "No active reservation exists for this bed." }, 409);
      }
      if (reservation.status === "checked_in" && body.bookingId) {
        return managementJson(request, { message: "Release a checked-in bed through its tenant record." }, 409);
      }
      const status = reservation.status === "checked_in" ? "checked_out" : "cancelled";
      const released = await db.execute(sql`
        with updated_reservation as (
          update ${bedReservations}
          set status = ${status}::bed_reservation_status, updated_at = ${now}
          where id = ${reservation.id}::uuid
            and status = ${reservation.status}::bed_reservation_status
          returning booking_id
        ),
        updated_tenant as (
          update ${tenants}
          set move_out_date = ${body.actualDate ?? now.toISOString().slice(0, 10)}::date,
              updated_at = ${now}
          where id = ${reservation.tenantId}::uuid
            and move_out_date is null
            and exists (select 1 from updated_reservation)
          returning id
        ),
        updated_booking as (
          update ${bookings}
          set status = ${reservation.status === "checked_in" ? "completed" : "cancelled"}::booking_status,
              updated_at = ${now}
          where id = ${reservation.bookingId}::uuid
            and status = 'confirmed'
            and exists (select 1 from updated_reservation)
          returning id
        ),
        updated_bed as (
          update ${beds}
          set status = case
            when exists (
              select 1 from ${bedReservations}
              where bed_id = ${bedId}::uuid
                and id <> ${reservation.id}::uuid
                and status = 'checked_in'
            ) then 'occupied'::bed_status
            when exists (
              select 1 from ${bedReservations}
              where bed_id = ${bedId}::uuid
                and id <> ${reservation.id}::uuid
                and status = 'reserved'
            ) then 'reserved'::bed_status
            else 'available'::bed_status
          end,
          updated_at = ${now}
          where id = ${bedId}::uuid
            and room_id = ${roomId}::uuid
            and exists (select 1 from updated_reservation)
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'bed', ${bedId},
            ${reservation.status === "checked_in" ? "tenant_checked_out" : "reservation_cancelled"},
            ${JSON.stringify({ propertyId, roomId, bookingId: reservation.bookingId, tenantId: reservation.tenantId })}::jsonb
          from updated_bed
          returning id
        )
        select id from updated_bed cross join audit
      `);
      if (released.rows.length === 0) {
        return managementJson(request, { message: "The allocation changed before it could be released; reload and try again." }, 409);
      }
      await recalculateCategoryAvailability(target.roomCategoryId);
      return managementJson(request, { ok: true });
    }

    if (body.action === "reschedule") {
      const [reservation] = await db
        .select({ id: bedReservations.id, status: bedReservations.status })
        .from(bedReservations)
        .innerJoin(bookings, eq(bookings.id, bedReservations.bookingId))
        .where(
          and(
            eq(bedReservations.bookingId, body.bookingId),
            eq(bookings.propertyId, propertyId),
            eq(bedReservations.roomId, roomId),
            eq(bedReservations.bedId, bedId),
            eq(bedReservations.status, "reserved"),
            eq(bookings.status, "confirmed"),
          ),
        )
        .limit(1);
      if (!reservation) {
        return managementJson(request, { message: "The confirmed booking does not hold this bed." }, 409);
      }
      try {
        const updated = await db.execute(sql`
          with eligible_booking as (
            select id, enquiry_id
            from ${bookings}
            where id = ${body.bookingId}::uuid
              and property_id = ${propertyId}::uuid
              and status = 'confirmed'
            for update
          ),
          updated_reservation as (
            update ${bedReservations}
            set move_in_date = ${body.moveInDate}::date,
                expected_move_out_date = ${body.expectedMoveOutDate}::date,
                updated_at = ${now}
            where id = ${reservation.id}::uuid
              and booking_id = ${body.bookingId}::uuid
              and status = 'reserved'
              and exists (select 1 from eligible_booking)
            returning booking_id
          ),
          updated_booking as (
            update ${bookings}
            set move_in_date = ${body.moveInDate}::date,
                expected_move_out_date = ${body.expectedMoveOutDate}::date,
                updated_at = ${now}
            where id = ${body.bookingId}::uuid
              and status = 'confirmed'
              and exists (select 1 from updated_reservation)
            returning enquiry_id
          ),
          updated_enquiry as (
            update ${bookingEnquiries}
            set move_in_date = ${body.moveInDate}::date,
                expected_move_out_date = ${body.expectedMoveOutDate}::date,
                updated_at = ${now}
            where id in (select enquiry_id from updated_booking)
            returning id
          ),
          audit as (
            insert into ${organizationAuditEvents} (
              organization_id, actor_user_id, resource_type, resource_id, action, details
            )
            select
              ${result.context.organizationId}::uuid, ${result.context.user.id},
              'booking', ${body.bookingId}, 'booking_rescheduled',
              ${JSON.stringify({ propertyId, roomId, bedId, moveInDate: body.moveInDate, expectedMoveOutDate: body.expectedMoveOutDate })}::jsonb
            from updated_enquiry
            returning id
          )
          select id from updated_enquiry cross join audit
        `);
        if (updated.rows.length === 0) {
          return managementJson(request, { message: "The booking could not be rescheduled; reload and try again." }, 409);
        }
      } catch (error) {
        const conflict = allocationConflictMessage(error);
        if (conflict) return managementJson(request, { message: conflict }, 409);
        throw error;
      }
      await recalculateCategoryAvailability(target.roomCategoryId);
      return managementJson(request, { ok: true });
    }

    return managementJson(request, { message: "Unsupported allocation action." }, 400);
  } catch (error) {
    console.error("Could not update management bed allocation.", error);
    return managementJson(request, { message: "Could not update the bed allocation." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
