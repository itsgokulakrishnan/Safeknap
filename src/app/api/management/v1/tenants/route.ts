import { and, desc, eq, inArray, sql } from "drizzle-orm";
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

const paymentFrequencies = ["Monthly", "Quarterly", "Half-yearly", "Yearly"] as const;
const idProofTypes = ["Aadhaar", "Passport", "Driving licence", "Voter ID", "Other"] as const;
const tenantProfileSchema = z.object({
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
  idProofType: z.enum(idProofTypes),
  idNumber: z.string().trim().min(1).max(100),
  documents: z.array(z.string().trim().min(1).max(2000)).max(20),
  additionalDocuments: z.array(z.string().trim().min(1).max(2000)).max(20),
  internalNotes: z.string().trim().max(2000),
}).strict();
const tenantNameSchema = z.string().trim().min(2).max(100);
const phoneSchema = z.string().trim().regex(/^[+0-9()\-\s]{8,20}$/);
const allocationSchema = z.object({
  propertyId: z.string().uuid(),
  roomId: z.string().uuid(),
  bedId: z.string().uuid(),
  checkInDate: z.iso.date(),
  expectedCheckOutDate: z.iso.date(),
  monthlyRent: z.number().finite().min(0.01).max(10_000_000),
  securityDeposit: z.number().finite().min(0).max(10_000_000),
  paymentFrequency: z.enum(paymentFrequencies),
}).strict().refine(
  (value) => value.expectedCheckOutDate > value.checkInDate,
  { path: ["expectedCheckOutDate"], message: "Expected check-out must follow check-in." },
);
const walkInSchema = z.object({
  kind: z.literal("walk_in"),
  fullName: tenantNameSchema,
  mobile: phoneSchema,
  email: z.email().max(254).or(z.literal("")),
  profile: tenantProfileSchema,
  allocation: allocationSchema,
}).strict();
const bookingCheckInSchema = z.object({
  kind: z.literal("booking_check_in"),
  bookingId: z.string().uuid(),
  fullName: tenantNameSchema,
  mobile: phoneSchema,
  email: z.email().max(254).or(z.literal("")),
  profile: tenantProfileSchema,
  propertyId: z.string().uuid(),
  roomId: z.string().uuid(),
  bedId: z.string().uuid(),
  checkInDate: z.iso.date(),
  expectedCheckOutDate: z.iso.date(),
  monthlyRent: z.number().finite().min(0.01).max(10_000_000),
  securityDeposit: z.number().finite().min(0).max(10_000_000),
  bookingAdvance: z.number().finite().min(0).max(10_000_000),
  depositReceived: z.number().finite().min(0).max(10_000_000),
  initialPayment: z.number().finite().min(0).max(10_000_000),
  agreementFile: z.string().max(2000).nullable(),
}).strict().refine(
  (value) => value.expectedCheckOutDate > value.checkInDate,
  { path: ["expectedCheckOutDate"], message: "Expected check-out must follow check-in." },
);
const createTenantSchema = z.discriminatedUnion("kind", [walkInSchema, bookingCheckInSchema]);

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

function profileFields(profile: Record<string, unknown>) {
  return {
    profilePhoto: typeof profile.profilePhoto === "string" ? profile.profilePhoto : null,
    dateOfBirth: typeof profile.dateOfBirth === "string" ? profile.dateOfBirth : "",
    gender: typeof profile.gender === "string" ? profile.gender : "",
    occupation: typeof profile.occupation === "string" ? profile.occupation : "",
    companyOrCollege: typeof profile.companyOrCollege === "string" ? profile.companyOrCollege : "",
    permanentAddress: typeof profile.permanentAddress === "string" ? profile.permanentAddress : "",
    city: typeof profile.city === "string" ? profile.city : "",
    state: typeof profile.state === "string" ? profile.state : "",
    pincode: typeof profile.pincode === "string" ? profile.pincode : "",
    emergencyContactName: typeof profile.emergencyContactName === "string" ? profile.emergencyContactName : "",
    emergencyRelationship: typeof profile.emergencyRelationship === "string" ? profile.emergencyRelationship : "",
    emergencyMobile: typeof profile.emergencyMobile === "string" ? profile.emergencyMobile : "",
    idProofType: typeof profile.idProofType === "string" ? profile.idProofType : "Other",
    idNumber: typeof profile.idNumber === "string" ? profile.idNumber : "",
    documents: Array.isArray(profile.documents) ? profile.documents : [],
    additionalDocuments: Array.isArray(profile.additionalDocuments) ? profile.additionalDocuments : [],
    internalNotes: typeof profile.internalNotes === "string" ? profile.internalNotes : "",
    outstandingBalance: typeof profile.outstandingBalance === "number" ? profile.outstandingBalance : 0,
    checkInDetails: profile.checkInDetails ?? null,
    checkOutDetails: profile.checkOutDetails ?? null,
  };
}

export async function GET(request: Request) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;
  try {
    if (!(await hasManagementPermission(result.context, "tenants", "View"))) {
      return managementJson(request, { message: "Tenant view permission is required." }, 403);
    }
    const url = new URL(request.url);
    const requestedTenantId = url.searchParams.get("tenantId");
    const requestedPropertyId = url.searchParams.get("propertyId");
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
        id: tenants.id,
        bookingId: bookings.id,
        propertyId: bookings.propertyId,
        customerId: tenants.userId,
        fullName: tenants.fullName,
        mobile: tenants.phone,
        email: tenants.email,
        managementStatus: tenants.managementStatus,
        managementProfile: tenants.managementProfile,
        createdAt: tenants.createdAt,
        bookingMoveInDate: bookings.moveInDate,
        bookingExpectedMoveOutDate: bookings.expectedMoveOutDate,
        monthlyRentPaise: bookings.monthlyRentPaise,
        securityDepositPaise: bookings.securityDepositPaise,
        reservationStatus: bedReservations.status,
        roomId: bedReservations.roomId,
        bedId: bedReservations.bedId,
        reservationMoveInDate: bedReservations.moveInDate,
        reservationExpectedMoveOutDate: bedReservations.expectedMoveOutDate,
        roomNumber: rooms.name,
        bedLabel: beds.label,
      })
      .from(tenants)
      .innerJoin(bookings, eq(bookings.id, tenants.bookingId))
      .innerJoin(properties, eq(properties.id, bookings.propertyId))
      .leftJoin(
        bedReservations,
        and(
          eq(bedReservations.bookingId, bookings.id),
          inArray(bedReservations.status, ["reserved", "checked_in"]),
        ),
      )
      .leftJoin(rooms, eq(rooms.id, bedReservations.roomId))
      .leftJoin(beds, eq(beds.id, bedReservations.bedId))
      .where(and(
        eq(properties.organizationId, result.context.organizationId),
        inArray(properties.id, propertyIds),
        requestedTenantId ? eq(tenants.id, requestedTenantId) : undefined,
      ))
      .orderBy(desc(tenants.createdAt))
      .limit(250);

    const bookingIds = rows.map((row) => row.bookingId);
    const paymentsRows = bookingIds.length > 0
      ? await db
          .select({
            id: payments.id,
            bookingId: payments.bookingId,
            amountPaise: payments.amountPaise,
            provider: payments.provider,
            providerPaymentId: payments.providerPaymentId,
            idempotencyKey: payments.idempotencyKey,
            metadata: payments.metadata,
            createdAt: payments.createdAt,
          })
          .from(payments)
          .where(and(
            inArray(payments.bookingId, bookingIds),
            eq(payments.status, "captured"),
            inArray(payments.provider, ["management_manual", "management_booking_advance", "management_tenant_payment"]),
          ))
          .orderBy(desc(payments.createdAt))
      : [];
    const historyRows = bookingIds.length > 0
      ? await db
          .select({
            bookingId: bedReservations.bookingId,
            propertyId: bedReservations.propertyId,
            roomId: bedReservations.roomId,
            bedId: bedReservations.bedId,
            moveInDate: bedReservations.moveInDate,
            expectedMoveOutDate: bedReservations.expectedMoveOutDate,
            status: bedReservations.status,
            roomNumber: rooms.name,
            bedLabel: beds.label,
          })
          .from(bedReservations)
          .innerJoin(rooms, eq(rooms.id, bedReservations.roomId))
          .innerJoin(beds, eq(beds.id, bedReservations.bedId))
          .where(and(
            inArray(bedReservations.bookingId, bookingIds),
            inArray(bedReservations.status, ["cancelled", "checked_out"]),
          ))
          .orderBy(desc(bedReservations.updatedAt))
      : [];

    const paymentMap = new Map<string, typeof paymentsRows>();
    for (const payment of paymentsRows) {
      const current = paymentMap.get(payment.bookingId) ?? [];
      current.push(payment);
      paymentMap.set(payment.bookingId, current);
    }
    const historyMap = new Map<string, typeof historyRows>();
    for (const item of historyRows) {
      const current = historyMap.get(item.bookingId) ?? [];
      current.push(item);
      historyMap.set(item.bookingId, current);
    }
    const items = rows.map((row) => {
      const profile = profileFields(row.managementProfile);
      const allocation = row.reservationStatus
        ? {
            propertyId: row.propertyId,
            roomId: row.roomId!,
            bedId: row.bedId!,
            checkInDate: row.reservationMoveInDate!,
            expectedCheckOutDate: row.reservationExpectedMoveOutDate!,
            monthlyRent: row.monthlyRentPaise / 100,
            securityDeposit: (row.securityDepositPaise ?? 0) / 100,
            paymentFrequency:
              row.managementProfile.paymentFrequency &&
              paymentFrequencies.includes(row.managementProfile.paymentFrequency as typeof paymentFrequencies[number])
                ? row.managementProfile.paymentFrequency
                : "Monthly",
          }
        : null;
      return {
        id: row.id,
        sourceBookingId: row.bookingId,
        fullName: row.fullName,
        profilePhoto: profile.profilePhoto,
        mobile: row.mobile,
        email: row.email,
        dateOfBirth: profile.dateOfBirth,
        gender: profile.gender,
        occupation: profile.occupation,
        companyOrCollege: profile.companyOrCollege,
        permanentAddress: profile.permanentAddress,
        city: profile.city,
        state: profile.state,
        pincode: profile.pincode,
        emergencyContactName: profile.emergencyContactName,
        emergencyRelationship: profile.emergencyRelationship,
        emergencyMobile: profile.emergencyMobile,
        idProofType: profile.idProofType,
        idNumber: profile.idNumber,
        documents: profile.documents,
        additionalDocuments: profile.additionalDocuments,
        currentAllocation: allocation,
        internalNotes: profile.internalNotes,
        status: row.managementStatus,
        payments: (paymentMap.get(row.bookingId) ?? []).map((payment) => {
          const metadata = payment.metadata;
          return {
            id: payment.id,
            type: typeof metadata.type === "string"
              ? metadata.type
              : payment.provider === "management_booking_advance" ? "Booking advance" : "Other",
            amount: payment.amountPaise / 100,
            paidAt: payment.createdAt.toISOString().slice(0, 10),
            period: typeof metadata.period === "string" ? metadata.period : "",
            method: typeof metadata.method === "string" ? metadata.method : "Recorded by owner",
            receiptNumber: typeof metadata.receiptNumber === "string" ? metadata.receiptNumber : payment.id,
            referenceId: typeof metadata.referenceId === "string" ? metadata.referenceId : payment.providerPaymentId,
            notes: typeof metadata.notes === "string" ? metadata.notes : "",
          };
        }),
        outstandingBalance: profile.outstandingBalance,
        allocationHistory: (historyMap.get(row.bookingId) ?? []).map((history) => ({
          propertyId: history.propertyId,
          roomId: history.roomId,
          bedId: history.bedId,
          checkInDate: history.moveInDate,
          expectedCheckOutDate: history.expectedMoveOutDate,
          monthlyRent: row.monthlyRentPaise / 100,
          securityDeposit: (row.securityDepositPaise ?? 0) / 100,
          paymentFrequency: "Monthly",
          roomNumber: history.roomNumber,
          bedNumber: history.bedLabel,
          checkedOutDate: history.expectedMoveOutDate,
          kind: history.status === "cancelled" ? "Cancelled reservation" : "Stay",
        })),
        checkInDetails: profile.checkInDetails,
        checkOutDetails: profile.checkOutDetails,
        createdAt: row.createdAt.toISOString(),
      };
    });
    return managementJson(request, { items });
  } catch (error) {
    console.error("Could not load management tenants.", error);
    return managementJson(request, { message: "Could not load tenants." }, 500);
  }
}

export async function POST(request: Request) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;
  try {
    if (!(await hasManagementPermission(result.context, "tenants", "Create"))) {
      return managementJson(request, { message: "Tenant create permission is required." }, 403);
    }
    let input: unknown;
    try {
      input = await request.json();
    } catch {
      return managementJson(request, { message: "Request body must be valid JSON." }, 400);
    }
    const parsed = createTenantSchema.safeParse(input);
    if (!parsed.success) {
      return managementJson(request, {
        message: "Provide valid tenant profile and allocation details.",
        issues: parsed.error.issues,
      }, 400);
    }
    const body = parsed.data;
    const db = getDatabase();
    const now = new Date();
    const tenantId = crypto.randomUUID();

    if (body.kind === "walk_in") {
      const { allocation } = body;
      if (
        !(await hasManagementPermission(result.context, "bookings", "Create")) ||
        !(await hasManagementPermission(result.context, "roomsBeds", "Edit"))
      ) {
        return managementJson(request, { message: "Booking and bed allocation permissions are required." }, 403);
      }
      if (
        !(await hasPropertyAccess(result.context, allocation.propertyId)) ||
        allocation.checkInDate < new Date().toISOString().slice(0, 10)
      ) {
        return managementJson(request, { message: "Property access is denied or the check-in date is in the past." }, 403);
      }
      const months = Math.max(1, Math.ceil(
        (Date.parse(`${allocation.expectedCheckOutDate}T00:00:00Z`) -
          Date.parse(`${allocation.checkInDate}T00:00:00Z`)) /
          (30 * 24 * 60 * 60 * 1000),
      ));
      if (months > 36) return managementJson(request, { message: "Stay cannot exceed 36 months." }, 400);
      const reference = `WALK-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
      const resultRows = await db.execute(sql`
        with eligible_bed as (
          select
            b.id as bed_id, r.id as room_id, r.property_id, r.room_category_id,
            b.monthly_rent_paise, b.security_deposit_paise
          from ${beds} b
          inner join ${rooms} r on r.id = b.room_id
          inner join ${properties} p on p.id = r.property_id
          where b.id = ${allocation.bedId}::uuid
            and r.id = ${allocation.roomId}::uuid
            and r.property_id = ${allocation.propertyId}::uuid
            and r.status = 'active'
            and b.status = 'available'
            and p.organization_id = ${result.context.organizationId}::uuid
          for update of b
        ),
        inserted_enquiry as (
          insert into ${bookingEnquiries} (
            reference, property_id, room_category_id, customer_name,
            customer_email, customer_phone, message, move_in_date,
            expected_move_out_date, stay_months, requested_monthly_rent_paise,
            status, source, status_updated_at, created_at, updated_at
          )
          select
            ${reference}, eligible_bed.property_id, eligible_bed.room_category_id,
            ${body.fullName}, ${body.email.toLowerCase()}, ${body.mobile},
            'Owner-entered walk-in tenant', ${allocation.checkInDate}::date,
            ${allocation.expectedCheckOutDate}::date, ${months},
            ${Math.round(allocation.monthlyRent * 100)}, 'approved', 'walk_in',
            ${now}, ${now}, ${now}
          from eligible_bed
          returning id, property_id, room_category_id
        ),
        inserted_booking as (
          insert into ${bookings} (
            enquiry_id, property_id, room_category_id, move_in_date,
            expected_move_out_date, monthly_rent_paise, security_deposit_paise,
            status, owner_approved_at, created_at, updated_at
          )
          select
            e.id, e.property_id, e.room_category_id,
            ${allocation.checkInDate}::date, ${allocation.expectedCheckOutDate}::date,
            ${Math.round(allocation.monthlyRent * 100)}, ${Math.round(allocation.securityDeposit * 100)},
            'confirmed', ${now}, ${now}, ${now}
          from inserted_enquiry e
          returning id, property_id
        ),
        inserted_reservation as (
          insert into ${bedReservations} (
            property_id, room_id, bed_id, booking_id,
            move_in_date, expected_move_out_date, status, created_at, updated_at
          )
          select
            e.property_id, ${allocation.roomId}::uuid, ${allocation.bedId}::uuid, b.id,
            ${allocation.checkInDate}::date, ${allocation.expectedCheckOutDate}::date,
            'reserved', ${now}, ${now}
          from inserted_enquiry e
          inner join inserted_booking b on b.property_id = e.property_id
          returning booking_id
        ),
        inserted_tenant as (
          insert into ${tenants} (
            id, booking_id, full_name, email, phone, move_in_date,
            management_status, management_profile, created_at, updated_at
          )
          select
            ${tenantId}::uuid, b.id, ${body.fullName}, ${body.email.toLowerCase()},
            ${body.mobile}, ${allocation.checkInDate}::date, 'Upcoming',
            ${JSON.stringify({
              ...body.profile,
              paymentFrequency: allocation.paymentFrequency,
              outstandingBalance: 0,
              checkInDetails: null,
              checkOutDetails: null,
            })}::jsonb,
            ${now}, ${now}
          from inserted_booking b
          inner join inserted_reservation r on r.booking_id = b.id
          returning id, booking_id
        ),
        updated_bed as (
          update ${beds}
          set status = 'reserved', updated_at = ${now}
          where id = ${allocation.bedId}::uuid
            and room_id = ${allocation.roomId}::uuid
            and exists (select 1 from inserted_tenant)
          returning id
        ),
        audit as (
          insert into ${organizationAuditEvents} (
            organization_id, actor_user_id, resource_type, resource_id, action, details
          )
          select
            ${result.context.organizationId}::uuid, ${result.context.user.id},
            'tenant', id::text, 'walk_in_tenant_created',
            ${JSON.stringify({ bookingId: tenantId, propertyId: allocation.propertyId })}::jsonb
          from inserted_tenant
          inner join updated_bed on true
          returning id
        )
        select inserted_tenant.id, inserted_tenant.booking_id
        from inserted_tenant cross join audit
      `);
      if (resultRows.rows.length === 0) {
        return managementJson(request, { message: "The selected bed is no longer available." }, 409);
      }
      return managementJson(request, { tenantId, bookingId: resultRows.rows[0].booking_id }, 201);
    }

    if (
      !(await hasManagementPermission(result.context, "bookings", "Edit")) ||
      !(await hasManagementPermission(result.context, "roomsBeds", "Edit"))
    ) {
      return managementJson(request, { message: "Booking and bed allocation permissions are required." }, 403);
    }
    if (
      !(await hasPropertyAccess(result.context, body.propertyId)) ||
      body.checkInDate > new Date().toISOString().slice(0, 10)
    ) {
      return managementJson(request, { message: "Property access is denied or the check-in date is in the future." }, 403);
    }
    const checkIn = await db.execute(sql`
      with eligible_booking as (
        select b.id, b.user_id, b.property_id, b.room_category_id,
               b.move_in_date, b.expected_move_out_date,
               e.id as enquiry_id
        from ${bookings} b
        inner join ${bookingEnquiries} e on e.id = b.enquiry_id
        inner join ${properties} p on p.id = b.property_id
        where b.id = ${body.bookingId}::uuid
          and b.property_id = ${body.propertyId}::uuid
          and p.organization_id = ${result.context.organizationId}::uuid
          and b.status = 'confirmed'
          and e.status = 'approved'
          and b.move_in_date = ${body.checkInDate}::date
          and b.expected_move_out_date = ${body.expectedCheckOutDate}::date
      ),
      eligible_reservation as (
        select br.id, br.bed_id
        from ${bedReservations} br
        inner join eligible_booking b on b.id = br.booking_id
        inner join ${rooms} r on r.id = br.room_id and r.property_id = br.property_id
        where br.property_id = ${body.propertyId}::uuid
          and br.room_id = ${body.roomId}::uuid
          and br.bed_id = ${body.bedId}::uuid
          and br.status = 'reserved'
          and ${body.checkInDate}::date >= br.move_in_date
          and ${body.checkInDate}::date < br.expected_move_out_date
          and (${body.securityDeposit}::numeric >= 0)
      ),
      inserted_tenant as (
        insert into ${tenants} (
          id, booking_id, user_id, full_name, email, phone, move_in_date,
          management_status, management_profile, created_at, updated_at
        )
        select
          ${tenantId}::uuid, b.id, b.user_id, ${body.fullName}, ${body.email.toLowerCase()},
          ${body.mobile}, ${body.checkInDate}::date, 'Active',
          ${JSON.stringify({
            ...body.profile,
            paymentFrequency: "Monthly",
            outstandingBalance: 0,
            checkInDetails: {
              date: body.checkInDate,
              depositReceived: body.depositReceived,
              initialPayment: body.initialPayment,
              agreementFile: body.agreementFile,
            },
            checkOutDetails: null,
          })}::jsonb,
          ${now}, ${now}
        from eligible_booking b
        inner join eligible_reservation r on true
        returning id, booking_id
      ),
      updated_reservation as (
        update ${bedReservations}
        set status = 'checked_in', updated_at = ${now}
        where id in (select id from eligible_reservation)
          and exists (select 1 from inserted_tenant)
        returning bed_id, booking_id
      ),
      inserted_payments as (
        insert into ${payments} (
          booking_id, provider, idempotency_key, amount_paise,
          currency, status, metadata, created_at, updated_at
        )
        select
          ${body.bookingId}::uuid, 'management_tenant_payment',
          concat('tenant-checkin:', ${tenantId}, ':', payment.kind),
          payment.amount, 'INR', 'captured',
          jsonb_build_object('type', payment.label, 'period', 'Move-in', 'method', 'Recorded by owner'),
          ${now}, ${now}
        from (values
          ('deposit', 'Security deposit', ${Math.round(body.depositReceived * 100)}),
          ('initial', 'Initial payment', ${Math.round(body.initialPayment * 100)})
        ) as payment(kind, label, amount)
        where payment.amount > 0
          and exists (select 1 from inserted_tenant)
        returning id
      ),
      updated_bed as (
        update ${beds}
        set status = 'occupied', updated_at = ${now}
        where id = ${body.bedId}::uuid
          and room_id = ${body.roomId}::uuid
          and exists (select 1 from updated_reservation)
        returning id
      ),
      audit as (
        insert into ${organizationAuditEvents} (
          organization_id, actor_user_id, resource_type, resource_id, action, details
        )
        select
          ${result.context.organizationId}::uuid, ${result.context.user.id},
          'tenant', id::text, 'checked_in_from_booking',
          ${JSON.stringify({ bookingId: body.bookingId, propertyId: body.propertyId })}::jsonb
        from inserted_tenant
        inner join updated_bed on true
        returning id
      )
      select inserted_tenant.id from inserted_tenant cross join audit
    `);
    if (checkIn.rows.length === 0) {
      return managementJson(request, { message: "The confirmed booking no longer holds the selected bed." }, 409);
    }
    return managementJson(request, { tenantId, bookingId: body.bookingId }, 201);
  } catch (error) {
    if (
      error && typeof error === "object" && "code" in error &&
      (error.code === "23P01" || error.code === "23505")
    ) {
      return managementJson(request, { message: "The booking, tenant, or bed allocation conflicts with an existing record." }, 409);
    }
    console.error("Could not create management tenant.", error);
    return managementJson(request, { message: "Could not create the tenant." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
