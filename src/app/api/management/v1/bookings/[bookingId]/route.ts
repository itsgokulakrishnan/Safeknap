import { GET as listBookings } from "../route";
import { and, eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  bedReservations,
  beds,
  bookingEnquiries,
  bookings,
  organizationAuditEvents,
  payments,
  properties,
  roomCategories,
  rooms,
  tenants,
} from "@/db/schema";
import {
  getOrganizationContext,
  hasManagementPermission,
  hasPropertyAccess,
  managementJson,
  managementOptions,
} from "@/lib/management-api";
import {
  propertyBelongsToOrganization,
  recalculateCategoryAvailability,
} from "@/lib/management-room-input";

type RouteContext = { params: Promise<{ bookingId: string }> };
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("request_information"), message: z.string().trim().min(1).max(1000) }).strict(),
  z.object({ action: z.literal("reject"), reason: z.string().trim().min(1).max(1000) }).strict(),
  z.object({ action: z.literal("cancel"), reason: z.string().trim().min(1).max(1000) }).strict(),
  z.object({
    action: z.literal("assign"),
    propertyId: z.string().uuid(),
    roomId: z.string().uuid(),
    bedId: z.string().uuid(),
  }).strict(),
  z.object({ action: z.literal("confirm") }).strict(),
  z.object({ action: z.literal("upcoming") }).strict(),
  z.object({
    action: z.literal("record_advance"),
    amount: z.number().finite().min(0.01).max(10_000_000),
    note: z.string().trim().max(500),
    idempotencyKey: z.string().uuid(),
  }).strict(),
]);

export async function GET(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;
  if (!(await hasManagementPermission(result.context, "bookings", "View"))) {
    return managementJson(request, { message: "Booking view permission is required." }, 403);
  }
  const { bookingId } = await params;
  try {
    const [target] = await getDatabase()
      .select({ enquiryId: bookingEnquiries.id, propertyId: bookingEnquiries.propertyId })
      .from(bookingEnquiries)
      .innerJoin(properties, eq(properties.id, bookingEnquiries.propertyId))
      .leftJoin(bookings, eq(bookings.enquiryId, bookingEnquiries.id))
      .where(and(
        eq(properties.organizationId, result.context.organizationId),
        or(eq(bookings.id, bookingId), eq(bookingEnquiries.id, bookingId)),
      ))
      .limit(1);
    if (!target) return managementJson(request, { message: "Booking was not found." }, 404);

    const url = new URL(request.url);
    url.pathname = "/api/management/v1/bookings";
    url.search = new URLSearchParams({ bookingId }).toString();
    const listResponse = await listBookings(new Request(url, {
      headers: request.headers,
      method: "GET",
    }));
    if (!listResponse.ok) return listResponse;
    const body = await listResponse.json() as { items?: unknown[] };
    const booking = body.items?.[0];
    if (!booking) return managementJson(request, { message: "Booking was not found." }, 404);
    return managementJson(request, { booking });
  } catch (error) {
    console.error("Could not load management booking.", error);
    return managementJson(request, { message: "Could not load the booking." }, 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  return updateBooking(request, context);
}

export async function DELETE(request: Request, context: RouteContext) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return managementJson(request, { message: "Request body must be valid JSON." }, 400);
  }
  return updateBooking(
    new Request(request.url, {
      method: "PATCH",
      headers: request.headers,
      body: JSON.stringify({ ...(body as Record<string, unknown>), action: "cancel" }),
    }),
    context,
  );
}

async function updateBooking(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;
  const { bookingId } = await params;
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return managementJson(request, { message: "Request body must be valid JSON." }, 400);
  }
  const parsed = actionSchema.safeParse(input);
  if (!parsed.success) {
    return managementJson(request, {
      message: "Provide a valid booking operation.",
      issues: parsed.error.issues,
    }, 400);
  }
  const body = parsed.data;
  try {
    if (!(await hasManagementPermission(result.context, "bookings", "Edit"))) {
      return managementJson(request, { message: "Booking edit permission is required." }, 403);
    }
    const [target] = await getDatabase()
      .select({
        id: sql<string>`coalesce(${bookings.id}, ${bookingEnquiries.id})`,
        bookingId: bookings.id,
        enquiryId: bookingEnquiries.id,
        propertyId: bookingEnquiries.propertyId,
        roomCategoryId: sql<string | null>`coalesce(${bookings.roomCategoryId}, ${bookingEnquiries.roomCategoryId})`,
        status: bookings.status,
        enquiryStatus: bookingEnquiries.status,
        moveInDate: sql<string>`coalesce(${bookings.moveInDate}, ${bookingEnquiries.moveInDate})`,
        expectedMoveOutDate: sql<string | null>`coalesce(${bookings.expectedMoveOutDate}, ${bookingEnquiries.expectedMoveOutDate})`,
      })
      .from(bookingEnquiries)
      .innerJoin(properties, eq(properties.id, bookingEnquiries.propertyId))
      .leftJoin(bookings, eq(bookings.enquiryId, bookingEnquiries.id))
      .where(and(
        eq(properties.organizationId, result.context.organizationId),
        or(eq(bookings.id, bookingId), eq(bookingEnquiries.id, bookingId)),
      ))
      .limit(1);
    if (!target || !(await hasPropertyAccess(result.context, target.propertyId))) {
      return managementJson(request, { message: "Booking access is denied." }, 404);
    }
    if (
      !target.bookingId &&
      ["assign", "confirm", "upcoming", "record_advance"].includes(body.action)
    ) {
      return managementJson(request, { message: "Create or approve the booking before this operation." }, 409);
    }
    if (body.action === "assign") {
      if (!(await hasManagementPermission(result.context, "roomsBeds", "Edit"))) {
        return managementJson(request, { message: "Room and bed edit permission is required." }, 403);
      }
      if (
        body.propertyId !== target.propertyId ||
        !(await propertyBelongsToOrganization(body.propertyId, result.context.organizationId)) ||
        !(await hasPropertyAccess(result.context, body.propertyId))
      ) {
        return managementJson(request, { message: "The booking cannot be assigned outside its property." }, 404);
      }
      if (target.status !== "pending" || target.enquiryStatus !== "approved") {
        return managementJson(request, { message: "Approve the enquiry before assigning a bed." }, 409);
      }
      if (!target.expectedMoveOutDate || target.expectedMoveOutDate <= target.moveInDate) {
        return managementJson(request, { message: "This booking has an invalid stay period." }, 409);
      }
      const db = getDatabase();
      const now = new Date();
      const allocation = await db.execute(sql`
        with eligible_booking as (
          select b.id
          from ${bookings} b
          inner join ${bookingEnquiries} e on e.id = b.enquiry_id
          where b.id = ${target.id}::uuid
            and b.property_id = ${target.propertyId}::uuid
            and b.status = 'pending'
            and e.status = 'approved'
            and not exists (
              select 1 from ${bedReservations} br
              where br.booking_id = b.id
                and br.status in ('reserved', 'checked_in')
            )
          for update of b
        ),
        eligible_bed as (
          select b.id, r.room_category_id
          from ${beds} b
          inner join ${rooms} r on r.id = b.room_id
          inner join ${roomCategories} rc on rc.id = r.room_category_id
          where b.id = ${body.bedId}::uuid
            and r.id = ${body.roomId}::uuid
            and r.property_id = ${body.propertyId}::uuid
            and r.status = 'active'
            and b.status = 'available'
            and (${target.roomCategoryId}::uuid is null or rc.id = ${target.roomCategoryId}::uuid)
          for update of b
        ),
        inserted_reservation as (
          insert into ${bedReservations} (
            property_id, room_id, bed_id, booking_id,
            move_in_date, expected_move_out_date, status, created_at, updated_at
          )
          select
            ${body.propertyId}::uuid, ${body.roomId}::uuid, eb.id, ${target.id}::uuid,
            ${target.moveInDate}::date, ${target.expectedMoveOutDate}::date,
            'reserved', ${now}, ${now}
          from eligible_booking cross join eligible_bed eb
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
            'booking', ${target.id}::text, 'bed_assigned',
            ${JSON.stringify({ propertyId: body.propertyId, roomId: body.roomId, bedId: body.bedId })}::jsonb
          from updated_bed
          returning id
        )
        select id from updated_bed cross join audit
      `);
      if (allocation.rows.length === 0) {
        return managementJson(request, { message: "The bed or booking changed. Refresh and choose an available bed." }, 409);
      }
      const categoryId = (await db
        .select({ roomCategoryId: rooms.roomCategoryId })
        .from(rooms)
        .where(eq(rooms.id, body.roomId))
        .limit(1))[0]?.roomCategoryId;
      if (categoryId) await recalculateCategoryAvailability(categoryId);
      return managementJson(request, { ok: true });
    }

    if (body.action === "request_information") {
      const updated = await getDatabase().execute(sql`
        with changed as (
          update ${bookingEnquiries}
          set status = 'owner_review',
              owner_response = ${body.message},
              status_updated_at = now(),
              updated_at = now()
          where id = ${target.enquiryId}::uuid
            and status in ('submitted', 'owner_review', 'approved')
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'booking', ${target.id}::text, 'information_requested',
            ${JSON.stringify({ message: body.message })}::jsonb
          from changed
          returning id
        )
        select id from changed cross join audit
      `);
      if (updated.rows.length === 0) {
        return managementJson(request, { message: "This booking can no longer request information." }, 409);
      }
      return managementJson(request, { ok: true });
    }

    if (body.action === "reject" || body.action === "cancel") {
      const nextEnquiryStatus = body.action === "reject" ? "rejected" : "withdrawn";
      const updated = await getDatabase().execute(sql`
        with eligible as (
          select e.id as enquiry_id, b.id as booking_id
          from ${bookingEnquiries} e
          inner join ${properties} p on p.id = e.property_id
          left join ${bookings} b on b.enquiry_id = e.id
          where e.id = ${target.enquiryId}::uuid
            and p.organization_id = ${result.context.organizationId}::uuid
            and e.status in ('submitted', 'owner_review', 'approved')
            and (
              b.id is null or (
                b.status in ('pending', 'confirmed')
                and not exists (
                  select 1 from ${tenants} t
                  where t.booking_id = b.id
                    and t.management_status <> 'Checked out'
                )
              )
            )
          for update of e
        ),
        updated_booking as (
          update ${bookings}
          set status = 'cancelled', updated_at = now()
          where id in (select booking_id from eligible where booking_id is not null)
            and status in ('pending', 'confirmed')
          returning id, enquiry_id
        ),
        released_reservation as (
          update ${bedReservations}
          set status = 'cancelled', updated_at = now()
          where booking_id in (select id from updated_booking)
            and status = 'reserved'
          returning bed_id
        ),
        updated_enquiry as (
          update ${bookingEnquiries}
          set status = ${nextEnquiryStatus}::enquiry_status,
              owner_response = ${body.reason},
              status_updated_at = now(),
              updated_at = now()
          where id in (
            select eligible.enquiry_id
            from eligible
            where eligible.booking_id is null
               or eligible.booking_id in (select id from updated_booking)
          )
          returning id
        ),
        updated_beds as (
          update ${beds} b
          set status = case
            when exists (
              select 1 from ${bedReservations} br
              where br.bed_id = b.id and br.status = 'checked_in'
            ) then 'occupied'::bed_status
            when exists (
              select 1 from ${bedReservations} br
              where br.bed_id = b.id and br.status = 'reserved'
            ) then 'reserved'::bed_status
            else 'available'::bed_status
          end,
          updated_at = now()
          where b.id in (select bed_id from released_reservation)
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'booking', ${target.id}::text, ${body.action},
            ${JSON.stringify({ reason: body.reason })}::jsonb
          from updated_enquiry
          returning id
        )
        select id from updated_enquiry cross join audit
      `);
      if (updated.rows.length === 0) {
        return managementJson(request, { message: "This enquiry or booking is no longer eligible for rejection or cancellation." }, 409);
      }
      return managementJson(request, { ok: true });
    }

    if (body.action === "confirm") {
      const updated = await getDatabase().execute(sql`
        with eligible as (
          select b.id, b.enquiry_id
          from ${bookings} b
          inner join ${bookingEnquiries} e on e.id = b.enquiry_id
          where b.id = ${target.id}::uuid
            and b.status = 'pending'
            and e.status = 'approved'
            and exists (
              select 1 from ${bedReservations} br
              where br.booking_id = b.id and br.status = 'reserved'
            )
          for update of b
        ),
        updated_booking as (
          update ${bookings}
          set status = 'confirmed', owner_approved_at = now(), updated_at = now()
          where id in (select id from eligible)
          returning id, enquiry_id
        ),
        updated_enquiry as (
          update ${bookingEnquiries}
          set status = 'approved', status_updated_at = now(), updated_at = now()
          where id in (select enquiry_id from updated_booking)
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'booking', ${target.id}::text, 'booking_confirmed', '{}'::jsonb
          from updated_enquiry
          returning id
        )
        select id from updated_enquiry cross join audit
      `);
      if (updated.rows.length === 0) {
        return managementJson(request, { message: "Approve and assign an available bed before confirming." }, 409);
      }
      return managementJson(request, { ok: true });
    }

    if (body.action === "upcoming") {
      if (target.status !== "confirmed" || target.moveInDate <= new Date().toISOString().slice(0, 10)) {
        return managementJson(request, { message: "Only a confirmed booking with a future check-in can be marked upcoming." }, 409);
      }
      await getDatabase().insert(organizationAuditEvents).values({
        organizationId: result.context.organizationId,
        actorUserId: result.context.user.id,
        resourceType: "booking",
        resourceId: target.id,
        action: "upcoming_check_in_confirmed",
        details: { moveInDate: target.moveInDate },
      });
      return managementJson(request, { ok: true });
    }

    const amountPaise = Math.round(body.amount * 100);
    const recorded = await getDatabase().execute(sql`
      with eligible as (
        select b.id
        from ${bookings} b
        where b.id = ${target.id}::uuid
          and b.status = 'pending'
          and exists (
            select 1 from ${bedReservations} br
            where br.booking_id = b.id and br.status = 'reserved'
          )
      ),
      inserted_payment as (
        insert into ${payments} (
          booking_id, provider, idempotency_key, amount_paise,
          currency, status, created_at, updated_at
        )
        select
          id, 'management_booking_advance', ${body.idempotencyKey},
          ${amountPaise}, 'INR', 'captured', now(), now()
        from eligible
        on conflict (idempotency_key) do nothing
        returning id, booking_id
      ),
      audit as (
        insert into ${organizationAuditEvents} (
          organization_id, actor_user_id, resource_type, resource_id, action, details
        )
        select
          ${result.context.organizationId}::uuid, ${result.context.user.id},
          'booking', ${target.id}::text, 'booking_advance_recorded',
          ${JSON.stringify({ amountPaise, note: body.note })}::jsonb
        from inserted_payment
        returning id
      )
      select inserted_payment.id
      from inserted_payment
      cross join audit
    `);
    if (recorded.rows.length === 0) {
      const [existing] = await getDatabase()
        .select({ id: payments.id })
        .from(payments)
        .where(eq(payments.idempotencyKey, body.idempotencyKey))
        .limit(1);
      if (existing) return managementJson(request, { ok: true, paymentId: existing.id });
      return managementJson(request, { message: "Record an advance only after an approved bed assignment." }, 409);
    }
    return managementJson(request, { ok: true, paymentId: recorded.rows[0].id }, 201);
  } catch (error) {
    if (
      error && typeof error === "object" && "code" in error &&
      (error.code === "23P01" || error.code === "23505")
    ) {
      return managementJson(request, { message: "This booking or bed allocation conflicts with an existing record." }, 409);
    }
    console.error("Could not update management booking.", error);
    return managementJson(request, { message: "Could not update the booking." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
