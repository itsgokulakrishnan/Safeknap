import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  bedReservations,
  beds,
  bookings,
  organizationAuditEvents,
  payments,
  properties,
  rooms,
  tenants,
} from "@/db/schema";
import { GET as listTenants } from "../route";
import {
  getOrganizationContext,
  hasManagementPermission,
  hasPropertyAccess,
  managementJson,
  managementOptions,
} from "@/lib/management-api";
import { recalculateCategoryAvailability } from "@/lib/management-room-input";

type RouteContext = { params: Promise<{ tenantId: string }> };
const managementStatuses = ["Active", "Upcoming", "Notice period", "Checked out", "Suspended"] as const;
const paymentTypes = [
  "Security deposit",
  "Additional deposit",
  "Deposit refund",
  "Deposit deduction",
  "Rent",
  "Initial payment",
  "Booking advance",
  "Adjustment",
  "Other",
] as const;
const profileSchema = z.object({
  profilePhoto: z.string().max(2000).nullable(),
  dateOfBirth: z.iso.date(),
  gender: z.string().trim().max(40),
  occupation: z.string().trim().max(100),
  companyOrCollege: z.string().trim().max(160),
  permanentAddress: z.string().trim().min(1).max(500),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  pincode: z.string().trim().regex(/^\d{4,10}$/),
  emergencyContactName: z.string().trim().min(1).max(100),
  emergencyRelationship: z.string().trim().min(1).max(60),
  emergencyMobile: z.string().trim().regex(/^[+0-9()\-\s]{8,20}$/),
  idProofType: z.enum(["Aadhaar", "Passport", "Driving licence", "Voter ID", "Other"]),
  idNumber: z.string().trim().min(1).max(100),
  documents: z.array(z.string().trim().min(1).max(2000)).max(20),
  additionalDocuments: z.array(z.string().trim().min(1).max(2000)).max(20),
  internalNotes: z.string().trim().max(2000),
}).strict();
const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("check_in"),
    date: z.iso.date(),
    depositReceived: z.number().finite().min(0).max(10_000_000),
    initialPayment: z.number().finite().min(0).max(10_000_000),
    agreementFile: z.string().max(2000).nullable(),
  }).strict(),
  z.object({
    action: z.literal("check_out"),
    date: z.iso.date(),
    outstandingRent: z.number().finite().min(0).max(10_000_000),
    deductions: z.number().finite().min(0).max(10_000_000),
    remarks: z.string().trim().max(1000),
  }).strict(),
  z.object({
    action: z.literal("cancel_upcoming"),
    date: z.iso.date(),
    remarks: z.string().trim().max(1000),
  }).strict(),
  z.object({ action: z.literal("status"), status: z.enum(managementStatuses) }).strict(),
  z.object({ action: z.literal("profile"), profile: profileSchema }).strict(),
  z.object({
    action: z.literal("record_payment"),
    payment: z.object({
      id: z.string().uuid(),
      type: z.enum(paymentTypes),
      amount: z.number().finite().positive().max(10_000_000),
      paidAt: z.iso.date(),
      period: z.string().trim().max(100),
      method: z.string().trim().min(1).max(100),
      receiptNumber: z.string().trim().max(100).optional(),
      referenceId: z.string().trim().max(200).nullable().optional(),
      notes: z.string().trim().max(500).optional(),
    }).strict(),
    outstandingBalance: z.number().finite().min(0).max(10_000_000),
  }).strict(),
  z.object({
    action: z.literal("void_payment"),
    paymentId: z.string().uuid(),
    outstandingBalance: z.number().finite().min(0).max(10_000_000),
  }).strict(),
]);

export async function GET(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;
  if (!(await hasManagementPermission(result.context, "tenants", "View"))) {
    return managementJson(request, { message: "Tenant view permission is required." }, 403);
  }
  const { tenantId } = await params;
  try {
    const url = new URL(request.url);
    url.pathname = "/api/management/v1/tenants";
    url.search = new URLSearchParams({ tenantId }).toString();
    const response = await listTenants(new Request(url, {
      headers: request.headers,
      method: "GET",
    }));
    if (!response.ok) return response;
    const body = await response.json() as { items?: unknown[] };
    const tenant = body.items?.[0];
    if (!tenant) return managementJson(request, { message: "Tenant was not found." }, 404);
    return managementJson(request, { tenant });
  } catch (error) {
    console.error("Could not load management tenant.", error);
    return managementJson(request, { message: "Could not load the tenant." }, 500);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;
  const { tenantId } = await params;
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return managementJson(request, { message: "Request body must be valid JSON." }, 400);
  }
  const parsed = actionSchema.safeParse(input);
  if (!parsed.success) {
    return managementJson(request, {
      message: "Provide a valid tenant operation.",
      issues: parsed.error.issues,
    }, 400);
  }
  const body = parsed.data;
  try {
    const db = getDatabase();
    const [target] = await db
      .select({
        id: tenants.id,
        bookingId: bookings.id,
        propertyId: bookings.propertyId,
        categoryId: bookings.roomCategoryId,
        bookingStatus: bookings.status,
        tenantStatus: tenants.managementStatus,
        moveInDate: tenants.moveInDate,
        moveOutDate: tenants.moveOutDate,
        profile: tenants.managementProfile,
      })
      .from(tenants)
      .innerJoin(bookings, eq(bookings.id, tenants.bookingId))
      .innerJoin(properties, eq(properties.id, bookings.propertyId))
      .where(and(
        eq(tenants.id, tenantId),
        eq(properties.organizationId, result.context.organizationId),
      ))
      .limit(1);
    if (!target || !(await hasPropertyAccess(result.context, target.propertyId))) {
      return managementJson(request, { message: "Tenant access is denied." }, 404);
    }
    if (!(await hasManagementPermission(result.context, "tenants", "Edit"))) {
      return managementJson(request, { message: "Tenant edit permission is required." }, 403);
    }
    const now = new Date();
    const today = now.toISOString().slice(0, 10);

    if (body.action === "profile") {
      const updated = await db.execute(sql`
        with changed as (
          update ${tenants} t
          set management_profile = t.management_profile || ${JSON.stringify(body.profile)}::jsonb,
              updated_at = ${now}
          from ${bookings} b
          inner join ${properties} p on p.id = b.property_id
          where t.id = ${tenantId}::uuid
            and b.id = t.booking_id
            and b.property_id = ${target.propertyId}::uuid
            and p.organization_id = ${result.context.organizationId}::uuid
          returning t.id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'tenant', ${tenantId}, 'profile_updated', '{}'::jsonb
          from changed
          returning id
        )
        select changed.id from changed cross join audit
      `);
      if (updated.rows.length === 0) return managementJson(request, { message: "Tenant profile was not updated." }, 409);
      return managementJson(request, { ok: true });
    }

    if (body.action === "status") {
      const allowed =
        (target.tenantStatus === "Active" && ["Notice period", "Suspended"].includes(body.status)) ||
        (target.tenantStatus === "Notice period" && ["Active", "Suspended"].includes(body.status)) ||
        (target.tenantStatus === "Suspended" && ["Active", "Notice period"].includes(body.status));
      if (!allowed) {
        return managementJson(request, { message: `Tenant status cannot change from ${target.tenantStatus} to ${body.status}.` }, 409);
      }
      const updated = await db.execute(sql`
        with changed as (
          update ${tenants} t
          set management_status = ${body.status},
              updated_at = ${now}
          from ${bookings} b
          inner join ${properties} p on p.id = b.property_id
          where t.id = ${tenantId}::uuid
            and t.booking_id = b.id
            and b.property_id = ${target.propertyId}::uuid
            and p.organization_id = ${result.context.organizationId}::uuid
            and t.management_status = ${target.tenantStatus}
          returning t.id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'tenant', ${tenantId}, 'status_updated',
            ${JSON.stringify({ status: body.status })}::jsonb
          from changed
          returning id
        )
        select changed.id from changed cross join audit
      `);
      if (updated.rows.length === 0) return managementJson(request, { message: "Tenant status changed concurrently; reload and retry." }, 409);
      return managementJson(request, { ok: true });
    }

    if (body.action === "record_payment") {
      if (!(await hasManagementPermission(result.context, "paymentRecording", "Create"))) {
        return managementJson(request, { message: "Payment recording permission is required." }, 403);
      }
      const payment = body.payment;
      const inserted = await db.execute(sql`
        with eligible_tenant as (
          select t.id, t.booking_id
          from ${tenants} t
          inner join ${bookings} b on b.id = t.booking_id
          inner join ${properties} p on p.id = b.property_id
          where t.id = ${tenantId}::uuid
            and b.property_id = ${target.propertyId}::uuid
            and p.organization_id = ${result.context.organizationId}::uuid
          for update of t
        ),
        inserted_payment as (
          insert into ${payments} (
            booking_id, provider, provider_payment_id, idempotency_key,
            amount_paise, currency, status, metadata, created_at, updated_at
          )
          select
            booking_id, 'management_tenant_payment', ${payment.referenceId ?? null},
            ${payment.id}, ${Math.round(payment.amount * 100)}, 'INR',
            'captured',
            ${JSON.stringify({
              type: payment.type,
              period: payment.period,
              method: payment.method,
              receiptNumber: payment.receiptNumber ?? null,
              referenceId: payment.referenceId ?? null,
              notes: payment.notes ?? "",
            })}::jsonb,
            ${new Date(`${payment.paidAt}T00:00:00.000Z`)}, ${now}
          from eligible_tenant
          on conflict (idempotency_key) do nothing
          returning id, booking_id
        ),
        updated_tenant as (
          update ${tenants}
          set management_profile = management_profile ||
              jsonb_build_object('outstandingBalance', ${body.outstandingBalance}),
              updated_at = ${now}
          where id = ${tenantId}::uuid
            and exists (select 1 from inserted_payment)
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'tenant', ${tenantId}, 'payment_recorded',
            ${JSON.stringify({ paymentId: payment.id, type: payment.type, amount: payment.amount })}::jsonb
          from updated_tenant
          returning id
        )
        select inserted_payment.id
        from inserted_payment
        inner join updated_tenant on true
        cross join audit
      `);
      if (inserted.rows.length === 0) {
        const [existing] = await db.select({ id: payments.id })
          .from(payments)
          .where(eq(payments.idempotencyKey, payment.id))
          .limit(1);
        if (existing) return managementJson(request, { ok: true, paymentId: existing.id });
        return managementJson(request, { message: "The tenant payment could not be recorded." }, 409);
      }
      return managementJson(request, { ok: true, paymentId: inserted.rows[0].id }, 201);
    }

    if (body.action === "void_payment") {
      if (!(await hasManagementPermission(result.context, "paymentRecording", "Edit"))) {
        return managementJson(request, { message: "Payment edit permission is required." }, 403);
      }
      const voided = await db.execute(sql`
        with changed as (
          update ${payments} p
          set status = 'failed', updated_at = ${now}
          from ${tenants} t
          where p.idempotency_key = ${body.paymentId}
            and p.booking_id = t.booking_id
            and t.id = ${tenantId}::uuid
            and p.provider = 'management_tenant_payment'
            and p.status = 'captured'
          returning p.id
        ),
        updated_tenant as (
          update ${tenants}
          set management_profile = management_profile ||
              jsonb_build_object('outstandingBalance', ${body.outstandingBalance}),
              updated_at = ${now}
          where id = ${tenantId}::uuid
            and exists (select 1 from changed)
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'tenant', ${tenantId}, 'payment_voided',
            ${JSON.stringify({ paymentId: body.paymentId })}::jsonb
          from updated_tenant
          returning id
        )
        select changed.id from changed cross join audit
      `);
      if (voided.rows.length === 0) return managementJson(request, { message: "The payment could not be voided." }, 409);
      return managementJson(request, { ok: true });
    }

    if (body.action === "check_in") {
      if (!(await hasManagementPermission(result.context, "roomsBeds", "Edit"))) {
        return managementJson(request, { message: "Room and bed edit permission is required." }, 403);
      }
      if (body.date > today || body.date < target.moveInDate) {
        return managementJson(request, { message: "Check-in date must be between the scheduled date and today." }, 400);
      }
      const checkedIn = await db.execute(sql`
        with eligible as (
          select t.id, t.booking_id, br.id as reservation_id, br.bed_id, r.room_category_id
          from ${tenants} t
          inner join ${bookings} b on b.id = t.booking_id
          inner join ${properties} p on p.id = b.property_id
          inner join ${bedReservations} br on br.booking_id = b.id
          inner join ${rooms} r on r.id = br.room_id
          where t.id = ${tenantId}::uuid
            and t.management_status = 'Upcoming'
            and t.move_out_date is null
            and b.status = 'confirmed'
            and br.status = 'reserved'
            and br.property_id = ${target.propertyId}::uuid
            and ${body.date}::date >= br.move_in_date
            and ${body.date}::date < br.expected_move_out_date
            and p.organization_id = ${result.context.organizationId}::uuid
          for update of t, b, br
        ),
        changed_reservation as (
          update ${bedReservations}
          set status = 'checked_in', updated_at = ${now}
          where id in (select reservation_id from eligible)
          returning booking_id, bed_id
        ),
        changed_tenant as (
          update ${tenants}
          set move_in_date = ${body.date}::date,
              management_status = 'Active',
              management_profile = management_profile || ${JSON.stringify({
                checkInDetails: {
                  date: body.date,
                  depositReceived: body.depositReceived,
                  initialPayment: body.initialPayment,
                  agreementFile: body.agreementFile,
                },
              })}::jsonb,
              updated_at = ${now}
          where id = ${tenantId}::uuid
            and exists (select 1 from changed_reservation)
          returning booking_id
        ),
        inserted_payments as (
          insert into ${payments} (
            booking_id, provider, idempotency_key, amount_paise,
            currency, status, metadata, created_at, updated_at
          )
          select
            ${target.bookingId}::uuid, 'management_tenant_payment',
            concat('tenant-checkin:', ${tenantId}, ':', payment.kind),
            payment.amount, 'INR', 'captured',
            jsonb_build_object('type', payment.label, 'period', 'Move-in', 'method', 'Recorded by owner'),
            ${now}, ${now}
          from (values
            ('deposit', 'Security deposit', ${Math.round(body.depositReceived * 100)}),
            ('initial', 'Initial payment', ${Math.round(body.initialPayment * 100)})
          ) as payment(kind, label, amount)
          where payment.amount > 0 and exists (select 1 from changed_tenant)
          on conflict (idempotency_key) do nothing
          returning id
        ),
        changed_bed as (
          update ${beds}
          set status = 'occupied', updated_at = ${now}
          where id in (select bed_id from changed_reservation)
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'tenant', ${tenantId}, 'checked_in',
            ${JSON.stringify({ bookingId: target.bookingId, date: body.date })}::jsonb
          from changed_tenant
          inner join changed_bed on true
          returning id
        )
        select id from changed_tenant cross join audit
      `);
      if (checkedIn.rows.length === 0) return managementJson(request, { message: "Tenant is no longer eligible for check-in." }, 409);
      const [activeRoom] = await db.select({ categoryId: rooms.roomCategoryId })
        .from(bedReservations)
        .innerJoin(rooms, eq(rooms.id, bedReservations.roomId))
        .where(and(eq(bedReservations.bookingId, target.bookingId), eq(bedReservations.status, "checked_in")))
        .limit(1);
      if (activeRoom) await recalculateCategoryAvailability(activeRoom.categoryId);
      return managementJson(request, { ok: true });
    }

    if (body.action === "check_out" || body.action === "cancel_upcoming") {
      if (!(await hasManagementPermission(result.context, "roomsBeds", "Edit"))) {
        return managementJson(request, { message: "Room and bed edit permission is required." }, 403);
      }
      if (body.date > today || body.date < target.moveInDate) {
        return managementJson(request, { message: "Enter a valid date between move-in and today." }, 400);
      }
      if (body.action === "cancel_upcoming" && target.tenantStatus !== "Upcoming") {
        return managementJson(request, { message: "Only an upcoming tenant allocation can be cancelled." }, 409);
      }
      if (body.action === "check_out" && !["Active", "Notice period", "Suspended"].includes(target.tenantStatus)) {
        return managementJson(request, { message: "Only a checked-in tenant can be checked out." }, 409);
      }
      const checkoutValues = body.action === "check_out"
        ? (() => {
            const depositReceived =
              typeof target.profile.checkInDetails === "object" &&
              target.profile.checkInDetails !== null &&
              "depositReceived" in target.profile.checkInDetails &&
              typeof target.profile.checkInDetails.depositReceived === "number"
                ? target.profile.checkInDetails.depositReceived
                : 0;
            const refundableDeposit = Math.max(0, depositReceived - body.outstandingRent - body.deductions);
            const additionalDue = Math.max(0, body.outstandingRent + body.deductions - depositReceived);
            return {
              outstandingBalance: additionalDue,
              details: {
                date: body.date,
                outstandingRent: body.outstandingRent,
                deductions: body.deductions,
                refundableDeposit,
                additionalDue,
                remarks: body.remarks,
              },
            };
          })()
        : {
            outstandingBalance: 0,
            details: {
              date: body.date,
              outstandingRent: 0,
              deductions: 0,
              refundableDeposit: 0,
              additionalDue: 0,
              remarks: body.remarks.trim() || "Upcoming allocation cancelled before check-in.",
            },
          };
      const released = await db.execute(sql`
        with eligible as (
          select t.id, t.booking_id, br.id as reservation_id, br.bed_id, br.status
          from ${tenants} t
          inner join ${bookings} b on b.id = t.booking_id
          inner join ${properties} p on p.id = b.property_id
          inner join ${bedReservations} br on br.booking_id = b.id
          where t.id = ${tenantId}::uuid
            and t.management_status = ${target.tenantStatus}
            and b.status = 'confirmed'
            and br.status in ('reserved', 'checked_in')
            and br.property_id = ${target.propertyId}::uuid
            and p.organization_id = ${result.context.organizationId}::uuid
          for update of t, b, br
        ),
        changed_reservation as (
          update ${bedReservations}
          set status = case
            when ${body.action} = 'check_out' then 'checked_out'::bed_reservation_status
            else 'cancelled'::bed_reservation_status
          end,
          updated_at = ${now}
          where id in (select reservation_id from eligible)
          returning booking_id, bed_id
        ),
        changed_tenant as (
          update ${tenants}
          set move_out_date = ${body.date}::date,
              management_status = 'Checked out',
              management_profile = management_profile || ${JSON.stringify({
                ...checkoutValues,
                checkOutDetails: checkoutValues.details,
              })}::jsonb,
              updated_at = ${now}
          where id = ${tenantId}::uuid
            and exists (select 1 from changed_reservation)
          returning booking_id
        ),
        changed_booking as (
          update ${bookings}
          set status = case
            when ${body.action} = 'check_out' then 'completed'::booking_status
            else 'cancelled'::booking_status
          end,
          updated_at = ${now}
          where id = ${target.bookingId}::uuid
            and exists (select 1 from changed_tenant)
          returning id
        ),
        changed_bed as (
          update ${beds} b
          set status = case
            when exists (
              select 1 from ${bedReservations} br
              where br.bed_id = b.id
                and br.id not in (select reservation_id from eligible)
                and br.status = 'checked_in'
            ) then 'occupied'::bed_status
            when exists (
              select 1 from ${bedReservations} br
              where br.bed_id = b.id
                and br.id not in (select reservation_id from eligible)
                and br.status = 'reserved'
            ) then 'reserved'::bed_status
            else 'available'::bed_status
          end,
          updated_at = ${now}
          where b.id in (select bed_id from changed_reservation)
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'tenant', ${tenantId},
            ${body.action === "check_out" ? "checked_out" : "upcoming_allocation_cancelled"},
            ${JSON.stringify({ bookingId: target.bookingId, date: body.date })}::jsonb
          from changed_tenant
          inner join changed_booking on true
          inner join changed_bed on true
          returning id
        )
        select id from changed_tenant cross join audit
      `);
      if (released.rows.length === 0) return managementJson(request, { message: "Tenant allocation changed before it could be released." }, 409);
      if (target.categoryId) await recalculateCategoryAvailability(target.categoryId);
      return managementJson(request, { ok: true });
    }

    return managementJson(request, { message: "Unsupported tenant operation." }, 400);
  } catch (error) {
    if (
      error && typeof error === "object" && "code" in error &&
      (error.code === "23P01" || error.code === "23505")
    ) {
      return managementJson(request, { message: "This tenant operation conflicts with an existing record." }, 409);
    }
    console.error("Could not update management tenant.", error);
    return managementJson(request, { message: "Could not update the tenant." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
