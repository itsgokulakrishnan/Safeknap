import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  bedReservations,
  beds,
  bookingEnquiries,
  bookings,
  organizationAuditEvents,
  organizationPropertyAccess,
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
  type OrganizationContext,
} from "@/lib/management-api";

const dateSchema = z.iso.date();
const onlineBookingSchema = z.object({
  enquiryId: z.string().uuid(),
}).strict();
const ownerBookingSchema = z.object({
  source: z.enum(["walk_in", "phone", "referral", "other"]),
  propertyId: z.string().uuid(),
  roomCategoryId: z.string().uuid().optional(),
  customerName: z.string().trim().min(2).max(100),
  customerEmail: z.email().max(254).transform((value) => value.toLowerCase()),
  customerPhone: z.string().trim().regex(/^[+\d\s().-]{8,20}$/),
  moveInDate: dateSchema,
  expectedMoveOutDate: dateSchema,
  monthlyRent: z.number().finite().min(0.01).max(10_000_000),
  securityDeposit: z.number().finite().min(0).max(10_000_000),
  message: z.string().trim().max(1000).optional(),
}).strict().refine(
  (value) => value.expectedMoveOutDate > value.moveInDate,
  { path: ["expectedMoveOutDate"], message: "Move-out date must be after move-in." },
);
const createBookingSchema = z.union([onlineBookingSchema, ownerBookingSchema]);

function sourceLabel(source: string) {
  switch (source) {
    case "walk_in": return "Walk-in";
    case "phone": return "Phone";
    case "referral": return "Referral";
    case "other": return "Other";
    default: return "Safeknap website";
  }
}

function auditTitle(action: string) {
  const titles: Record<string, string> = {
    owner_approved: "Enquiry approved",
    owner_booking_created: "Owner booking created",
    bed_assigned: "Bed assigned",
    information_requested: "Information requested",
    reject: "Enquiry rejected",
    cancel: "Booking cancelled",
    booking_confirmed: "Booking confirmed",
    upcoming_check_in_confirmed: "Upcoming check-in confirmed",
    booking_advance_recorded: "Booking advance recorded",
    checked_in_from_booking: "Tenant checked in",
    checked_out: "Tenant checked out",
    upcoming_allocation_cancelled: "Upcoming allocation cancelled",
  };
  return titles[action] ?? action.replaceAll("_", " ");
}

function auditDetail(details: unknown) {
  if (!details || typeof details !== "object") return "";
  if ("message" in details && typeof details.message === "string") return details.message;
  if ("reason" in details && typeof details.reason === "string") return details.reason;
  return "";
}

function bookingStatus(row: {
  enquiryStatus: string;
  bookingStatus: string | null;
  reservationStatus: string | null;
  tenantStatus: string | null;
  moveInDate: string;
}) {
  if (row.enquiryStatus === "rejected") return "Rejected";
  if (row.enquiryStatus === "withdrawn" || row.bookingStatus === "cancelled") return "Cancelled";
  if (row.bookingStatus === "completed" || row.tenantStatus === "Checked out") return "Completed";
  if (row.tenantStatus && row.tenantStatus !== "Upcoming") return "Checked In";
  if (row.enquiryStatus === "submitted" && !row.bookingStatus) return "New Enquiry";
  if (row.enquiryStatus === "owner_review") return "Pending Review";
  if (row.reservationStatus === "reserved") return "Awaiting Payment";
  if (row.enquiryStatus === "approved" && row.bookingStatus === "pending") return "Approved";
  if (row.bookingStatus === "confirmed") {
    return row.moveInDate > new Date().toISOString().slice(0, 10)
      ? "Upcoming Check-in"
      : "Confirmed";
  }
  return "Pending Review";
}

async function permittedPropertyIds(context: OrganizationContext) {
  const db = getDatabase();
  if (context.role === "owner") {
    return (await db
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.organizationId, context.organizationId))).map((row) => row.id);
  }
  return (await db
    .select({ id: organizationPropertyAccess.propertyId })
    .from(organizationPropertyAccess)
    .where(and(
      eq(organizationPropertyAccess.organizationId, context.organizationId),
      eq(organizationPropertyAccess.membershipId, context.membershipId),
    ))).map((row) => row.id);
}

export async function GET(request: Request) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;
  try {
    if (!(await hasManagementPermission(result.context, "bookings", "View"))) {
      return managementJson(request, { message: "Booking view permission is required." }, 403);
    }

    const url = new URL(request.url);
    const requestedPropertyId = url.searchParams.get("propertyId");
    const requestedBookingId = url.searchParams.get("bookingId");
    const ids = await permittedPropertyIds(result.context);
    const propertyIds = requestedPropertyId
      ? ids.includes(requestedPropertyId) &&
          (await hasPropertyAccess(result.context, requestedPropertyId))
        ? [requestedPropertyId]
        : []
      : ids;
    if (propertyIds.length === 0) return managementJson(request, { items: [] });

    const db = getDatabase();
    const rows = await db
      .select({
        enquiryId: bookingEnquiries.id,
        bookingId: bookings.id,
        customerName: bookingEnquiries.customerName,
        contactNumber: bookingEnquiries.customerPhone,
        email: bookingEnquiries.customerEmail,
        propertyId: bookingEnquiries.propertyId,
        preferredRoomType: bookingEnquiries.requestedRoomName,
        requestedRoomCategoryId: bookingEnquiries.roomCategoryId,
        requestedMonthlyRentPaise: bookingEnquiries.requestedMonthlyRentPaise,
        enquiryMessage: bookingEnquiries.message,
        source: bookingEnquiries.source,
        enquiryStatus: bookingEnquiries.status,
        bookingStatus: bookings.status,
        moveInDate: bookingEnquiries.moveInDate,
        expectedMoveOutDate: bookingEnquiries.expectedMoveOutDate,
        enquiryStayMonths: bookingEnquiries.stayMonths,
        bookingMoveInDate: bookings.moveInDate,
        bookingExpectedMoveOutDate: bookings.expectedMoveOutDate,
        monthlyRentPaise: bookings.monthlyRentPaise,
        securityDepositPaise: bookings.securityDepositPaise,
        createdAt: bookingEnquiries.createdAt,
        reservationStatus: bedReservations.status,
        assignedRoomId: bedReservations.roomId,
        assignedBedId: bedReservations.bedId,
        bedLabel: beds.label,
        tenantId: tenants.id,
        tenantStatus: tenants.managementStatus,
        bookingAdvance: sql<number>`coalesce((
          select sum(${payments.amountPaise}) / 100.0
          from ${payments}
          where ${payments.bookingId} = ${bookings.id}
            and ${payments.provider} = 'management_booking_advance'
            and ${payments.status} = 'captured'
        ), 0)::float`,
      })
      .from(bookingEnquiries)
      .innerJoin(properties, eq(properties.id, bookingEnquiries.propertyId))
      .leftJoin(bookings, eq(bookings.enquiryId, bookingEnquiries.id))
      .leftJoin(
        bedReservations,
        and(
          eq(bedReservations.bookingId, bookings.id),
          inArray(bedReservations.status, ["reserved", "checked_in"]),
        ),
      )
      .leftJoin(rooms, eq(rooms.id, bedReservations.roomId))
      .leftJoin(beds, eq(beds.id, bedReservations.bedId))
      .leftJoin(tenants, eq(tenants.bookingId, bookings.id))
      .where(and(
        eq(properties.organizationId, result.context.organizationId),
        inArray(bookingEnquiries.propertyId, propertyIds),
        requestedBookingId
          ? or(
              eq(bookingEnquiries.id, requestedBookingId),
              eq(bookings.id, requestedBookingId),
            )
          : undefined,
      ))
      .orderBy(desc(bookingEnquiries.createdAt))
      .limit(250);

    const resourceIds = rows.flatMap((row) =>
      [row.bookingId, row.enquiryId].filter((id): id is string => id !== null),
    );
    const auditRows = resourceIds.length
      ? await db
          .select({
            id: organizationAuditEvents.id,
            resourceId: organizationAuditEvents.resourceId,
            action: organizationAuditEvents.action,
            details: organizationAuditEvents.details,
            occurredAt: organizationAuditEvents.occurredAt,
          })
          .from(organizationAuditEvents)
          .where(and(
            eq(organizationAuditEvents.organizationId, result.context.organizationId),
            eq(organizationAuditEvents.resourceType, "booking"),
            inArray(organizationAuditEvents.resourceId, resourceIds),
          ))
          .orderBy(desc(organizationAuditEvents.occurredAt))
          .limit(1000)
      : [];
    const timelineByResource = new Map<string, typeof auditRows>();
    for (const event of auditRows) {
      if (!event.resourceId) continue;
      const current = timelineByResource.get(event.resourceId) ?? [];
      current.push(event);
      timelineByResource.set(event.resourceId, current);
    }

    const items = rows.map((row) => ({
      id: row.bookingId ?? row.enquiryId,
      enquiryId: row.enquiryId,
      customerName: row.customerName,
      contactNumber: row.contactNumber,
      email: row.email,
      propertyId: row.propertyId,
      preferredRoomType: row.preferredRoomType ?? "",
      preferredBed: row.bedLabel ?? "",
      stayDurationMonths:
        row.expectedMoveOutDate ?? row.bookingExpectedMoveOutDate
          ? Math.max(
              1,
              Math.ceil(
                (Date.parse(`${row.expectedMoveOutDate ?? row.bookingExpectedMoveOutDate}T00:00:00Z`) -
                  Date.parse(`${row.moveInDate}T00:00:00Z`)) /
                  (30 * 24 * 60 * 60 * 1000),
              ),
            )
          : row.enquiryStayMonths,
      checkInDate: row.bookingMoveInDate ?? row.moveInDate,
      expectedCheckOutDate: row.bookingExpectedMoveOutDate ?? row.expectedMoveOutDate ?? "",
      monthlyRent: (row.monthlyRentPaise ?? row.requestedMonthlyRentPaise ?? 0) / 100,
      securityDeposit: (row.securityDepositPaise ?? 0) / 100,
      specialRequests: row.enquiryMessage ?? "",
      source: sourceLabel(row.source),
      status: bookingStatus({
        enquiryStatus: row.enquiryStatus,
        bookingStatus: row.bookingStatus,
        reservationStatus: row.reservationStatus,
        tenantStatus: row.tenantStatus,
        moveInDate: row.bookingMoveInDate ?? row.moveInDate,
      }),
      assignedRoomId: row.assignedRoomId,
      assignedBedId: row.assignedBedId,
      bookingAdvance: row.bookingAdvance,
      tenantId: row.tenantId,
      createdAt: row.createdAt.toISOString(),
      timeline: [...(timelineByResource.get(row.bookingId ?? "") ?? []),
        ...(timelineByResource.get(row.enquiryId) ?? [])]
        .sort((left, right) => right.occurredAt.getTime() - left.occurredAt.getTime())
        .map((event) => ({
          id: event.id,
          title: auditTitle(event.action),
          detail: auditDetail(event.details),
          occurredAt: event.occurredAt.toISOString(),
        })),
    }));
    return managementJson(request, { items });
  } catch (error) {
    console.error("Could not load management bookings.", error);
    return managementJson(request, { message: "Could not load bookings." }, 500);
  }
}

export async function POST(request: Request) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;
  try {
    let input: unknown;
    try {
      input = await request.json();
    } catch {
      return managementJson(request, { message: "Request body must be valid JSON." }, 400);
    }
    const parsedBody = createBookingSchema.safeParse(input);
    if (!parsedBody.success) {
      return managementJson(request, {
        message: "Provide an existing enquiry or valid owner-entered booking details.",
        issues: parsedBody.error.issues,
      }, 400);
    }

    const requiredPermission = "enquiryId" in parsedBody.data ? "Edit" : "Create";
    if (!(await hasManagementPermission(result.context, "bookings", requiredPermission))) {
      return managementJson(
        request,
        { message: `Booking ${requiredPermission.toLowerCase()} permission is required.` },
        403,
      );
    }

    const db = getDatabase();
    const now = new Date();
    if ("enquiryId" in parsedBody.data) {
      const online = parsedBody.data;
      const [enquiry] = await db
        .select({
          id: bookingEnquiries.id,
          propertyId: bookingEnquiries.propertyId,
          roomCategoryId: bookingEnquiries.roomCategoryId,
          status: bookingEnquiries.status,
        })
        .from(bookingEnquiries)
        .innerJoin(properties, eq(properties.id, bookingEnquiries.propertyId))
        .where(and(
          eq(bookingEnquiries.id, online.enquiryId),
          eq(properties.organizationId, result.context.organizationId),
        ))
        .limit(1);
      if (!enquiry || !(await hasPropertyAccess(result.context, enquiry.propertyId))) {
        return managementJson(request, { message: "Enquiry access is denied." }, 404);
      }
      if (["rejected", "withdrawn"].includes(enquiry.status)) {
        return managementJson(request, { message: "This enquiry is no longer active." }, 409);
      }
      const [existing] = await db
        .select({ id: bookings.id })
        .from(bookings)
        .where(eq(bookings.enquiryId, enquiry.id))
        .limit(1);
      if (existing) return managementJson(request, { id: existing.id, enquiryId: enquiry.id }, 200);

      const created = await db.execute(sql`
        with available_enquiry as (
          select
            e.id, e.property_id, e.room_category_id, e.user_id,
            e.move_in_date, e.expected_move_out_date,
            coalesce(e.requested_monthly_rent_paise, rc.monthly_rent_paise) as rent_paise,
            rc.security_deposit_paise
          from ${bookingEnquiries} e
          inner join ${properties} p
            on p.id = e.property_id
           and p.organization_id = ${result.context.organizationId}::uuid
          left join ${roomCategories} rc
            on rc.id = e.room_category_id
           and rc.property_id = e.property_id
          where e.id = ${enquiry.id}::uuid
            and e.status in ('submitted', 'owner_review', 'approved')
            and e.expected_move_out_date > e.move_in_date
            and not exists (
              select 1 from ${bookings} b where b.enquiry_id = e.id
            )
        ),
        inserted_booking as (
          insert into ${bookings} (
            enquiry_id, property_id, room_category_id, user_id,
            move_in_date, expected_move_out_date, monthly_rent_paise,
            security_deposit_paise, status, created_at, updated_at
          )
          select
            id, property_id, room_category_id, user_id, move_in_date,
            expected_move_out_date, rent_paise, security_deposit_paise,
            'pending', ${now}, ${now}
          from available_enquiry
          where rent_paise > 0
          on conflict (enquiry_id) do nothing
          returning id, enquiry_id
        ),
        approved_enquiry as (
          update ${bookingEnquiries}
          set status = 'approved', status_updated_at = ${now}, updated_at = ${now}
          where id in (select enquiry_id from inserted_booking)
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'booking', inserted_booking.id::text, 'owner_approved',
            ${JSON.stringify({ enquiryId: enquiry.id })}::jsonb
          from inserted_booking
          inner join approved_enquiry on true
          returning id
        )
        select inserted_booking.id, inserted_booking.enquiry_id
        from inserted_booking
        cross join audit
      `);
      if (created.rows.length === 0) {
        const [existingBooking] = await db
          .select({ id: bookings.id })
          .from(bookings)
          .where(eq(bookings.enquiryId, enquiry.id))
          .limit(1);
        if (existingBooking) {
          return managementJson(request, {
            id: existingBooking.id,
            enquiryId: enquiry.id,
          });
        }
        return managementJson(request, {
          message: "The enquiry has no valid room price, is no longer active, or was just linked to a booking.",
        }, 409);
      }
      return managementJson(request, {
        id: created.rows[0].id,
        enquiryId: created.rows[0].enquiry_id,
      }, 201);
    }

    const body = parsedBody.data;
    if (!(await hasPropertyAccess(result.context, body.propertyId))) {
      return managementJson(request, { message: "Property access is denied." }, 404);
    }
    const stayMonths = Math.max(
      1,
      Math.ceil(
        (Date.parse(`${body.expectedMoveOutDate}T00:00:00Z`) -
          Date.parse(`${body.moveInDate}T00:00:00Z`)) /
          (30 * 24 * 60 * 60 * 1000),
      ),
    );
    if (body.expectedMoveOutDate <= body.moveInDate || stayMonths > 36) {
      return managementJson(request, { message: "Enter a valid stay of 36 months or less." }, 400);
    }
    const reference = `OWN-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
    const created = await db.execute(sql`
      with eligible_property as (
        select p.id
        from ${properties} p
        where p.id = ${body.propertyId}::uuid
          and p.organization_id = ${result.context.organizationId}::uuid
      ),
      eligible_category as (
        select rc.id, rc.monthly_rent_paise, rc.security_deposit_paise
        from ${roomCategories} rc
        where rc.property_id = ${body.propertyId}::uuid
          and (${body.roomCategoryId ?? null}::uuid is null or rc.id = ${body.roomCategoryId ?? null}::uuid)
        limit 1
      ),
      inserted_enquiry as (
        insert into ${bookingEnquiries} (
          reference, property_id, room_category_id, customer_name,
          customer_email, customer_phone, message, move_in_date,
          expected_move_out_date, stay_months, requested_room_name,
          requested_monthly_rent_paise, status, source, status_updated_at,
          created_at, updated_at
        )
        select
          ${reference}, p.id, c.id, ${body.customerName}, ${body.customerEmail},
          ${body.customerPhone}, ${body.message ?? null}, ${body.moveInDate}::date,
          ${body.expectedMoveOutDate}::date, ${stayMonths}, null,
          ${Math.round(body.monthlyRent * 100)}, 'approved', ${body.source},
          ${now}, ${now}, ${now}
        from eligible_property p
        left join eligible_category c on true
        where ${body.roomCategoryId ?? null}::uuid is null or c.id is not null
        returning id, property_id, room_category_id
      ),
      inserted_booking as (
        insert into ${bookings} (
          enquiry_id, property_id, room_category_id, move_in_date,
          expected_move_out_date, monthly_rent_paise, security_deposit_paise,
          status, owner_approved_at, created_at, updated_at
        )
        select
          e.id, e.property_id, e.room_category_id, ${body.moveInDate}::date,
          ${body.expectedMoveOutDate}::date, ${Math.round(body.monthlyRent * 100)},
          ${Math.round(body.securityDeposit * 100)}, 'pending', ${now}, ${now}, ${now}
        from inserted_enquiry e
        returning id, enquiry_id, property_id
      ),
      audit as (
        insert into ${organizationAuditEvents} (
          organization_id, actor_user_id, resource_type, resource_id, action, details
        )
        select
          ${result.context.organizationId}::uuid, ${result.context.user.id},
          'booking', id::text, 'owner_booking_created',
          ${JSON.stringify({ source: body.source })}::jsonb
        from inserted_booking
        returning id
      )
      select inserted_booking.id, inserted_booking.enquiry_id
      from inserted_booking
      cross join audit
    `);
    if (created.rows.length === 0) {
      return managementJson(request, { message: "Could not create the booking. Confirm the property and room category." }, 409);
    }
    return managementJson(request, {
      id: created.rows[0].id,
      enquiryId: created.rows[0].enquiry_id,
    }, 201);
  } catch (error) {
    console.error("Could not create management booking.", error);
    return managementJson(request, { message: "Could not create the booking." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
