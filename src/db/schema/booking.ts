import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./identity";
import { beds, properties, roomCategories, rooms } from "./properties";

export const enquiryStatus = pgEnum("enquiry_status", [
  "submitted",
  "owner_review",
  "approved",
  "rejected",
  "withdrawn",
]);

export const bookingStatus = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
]);

export const bedReservationStatus = pgEnum("bed_reservation_status", [
  "reserved",
  "checked_in",
  "cancelled",
  "checked_out",
]);

export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "authorized",
  "captured",
  "failed",
  "partially_refunded",
  "refunded",
]);

export const refundStatus = pgEnum("refund_status", [
  "pending",
  "succeeded",
  "failed",
]);

export const reviewStatus = pgEnum("review_status", [
  "pending",
  "published",
  "rejected",
]);

export const bookingEnquiries = pgTable(
  "booking_enquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reference: text("reference").notNull(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "restrict" }),
    roomCategoryId: uuid("room_category_id").references(() => roomCategories.id, {
      onDelete: "set null",
    }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    source: text("source").notNull().default("website"),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone").notNull(),
    message: text("message"),
    moveInDate: date("move_in_date").notNull(),
    expectedMoveOutDate: date("expected_move_out_date"),
    stayMonths: integer("stay_months").notNull(),
    requestedRoomName: text("requested_room_name"),
    requestedMonthlyRentPaise: integer("requested_monthly_rent_paise"),
    status: enquiryStatus("status").notNull().default("submitted"),
    statusUpdatedAt: timestamp("status_updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ownerResponse: text("owner_response"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("booking_enquiries_reference_unique").on(table.reference),
    index("booking_enquiries_property_status_idx").on(table.propertyId, table.status),
    index("booking_enquiries_user_created_idx").on(table.userId, table.createdAt),
    foreignKey({
      name: "booking_enquiries_property_room_category_fk",
      columns: [table.propertyId, table.roomCategoryId],
      foreignColumns: [roomCategories.propertyId, roomCategories.id],
    }),
    check(
      "booking_enquiries_stay_months_check",
      sql`${table.stayMonths} between 1 and 36`,
    ),
    check(
      "booking_enquiries_source_check",
      sql`${table.source} in ('website', 'walk_in', 'phone', 'referral', 'other')`,
    ),
  ],
);

export const enquiryRateLimits = pgTable(
  "enquiry_rate_limits",
  {
    subjectHash: text("subject_hash").primaryKey(),
    windowStartedAt: timestamp("window_started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    attemptCount: integer("attempt_count").notNull().default(1),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("enquiry_rate_limits_attempt_count_check", sql`${table.attemptCount} > 0`),
  ],
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enquiryId: uuid("enquiry_id")
      .notNull()
      .references(() => bookingEnquiries.id, { onDelete: "restrict" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "restrict" }),
    roomCategoryId: uuid("room_category_id").references(() => roomCategories.id, {
      onDelete: "set null",
    }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    status: bookingStatus("status").notNull().default("pending"),
    moveInDate: date("move_in_date").notNull(),
    expectedMoveOutDate: date("expected_move_out_date"),
    monthlyRentPaise: integer("monthly_rent_paise").notNull(),
    securityDepositPaise: integer("security_deposit_paise"),
    currency: text("currency").notNull().default("INR"),
    ownerApprovedAt: timestamp("owner_approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("bookings_enquiry_unique").on(table.enquiryId),
    uniqueIndex("bookings_property_id_id_unique").on(table.propertyId, table.id),
    index("bookings_property_status_idx").on(table.propertyId, table.status),
    index("bookings_user_created_idx").on(table.userId, table.createdAt),
    foreignKey({
      name: "bookings_property_room_category_fk",
      columns: [table.propertyId, table.roomCategoryId],
      foreignColumns: [roomCategories.propertyId, roomCategories.id],
    }),
    check(
      "bookings_owner_approval_check",
      sql`${table.status} <> 'confirmed' or ${table.ownerApprovedAt} is not null`,
    ),
    check("bookings_monthly_rent_check", sql`${table.monthlyRentPaise} > 0`),
    check(
      "bookings_deposit_check",
      sql`${table.securityDepositPaise} is null or ${table.securityDepositPaise} >= 0`,
    ),
  ],
);

export const bedReservations = pgTable(
  "bed_reservations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    propertyId: uuid("property_id").notNull(),
    roomId: uuid("room_id").notNull(),
    bedId: uuid("bed_id").notNull(),
    bookingId: uuid("booking_id").notNull(),
    moveInDate: date("move_in_date").notNull(),
    expectedMoveOutDate: date("expected_move_out_date").notNull(),
    status: bedReservationStatus("status").notNull().default("reserved"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("bed_reservations_booking_unique").on(table.bookingId),
    foreignKey({
      name: "bed_reservations_booking_property_fk",
      columns: [table.propertyId, table.bookingId],
      foreignColumns: [bookings.propertyId, bookings.id],
    }),
    foreignKey({
      name: "bed_reservations_room_property_fk",
      columns: [table.propertyId, table.roomId],
      foreignColumns: [rooms.propertyId, rooms.id],
    }),
    foreignKey({
      name: "bed_reservations_bed_room_fk",
      columns: [table.roomId, table.bedId],
      foreignColumns: [beds.roomId, beds.id],
    }),
    check(
      "bed_reservations_date_range_check",
      sql`${table.expectedMoveOutDate} > ${table.moveInDate}`,
    ),
    index("bed_reservations_bed_dates_idx").on(
      table.bedId,
      table.moveInDate,
      table.expectedMoveOutDate,
    ),
    index("bed_reservations_property_status_idx").on(
      table.propertyId,
      table.status,
    ),
  ],
);

export const tenants = pgTable(
  "tenants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    moveInDate: date("move_in_date").notNull(),
    moveOutDate: date("move_out_date"),
    managementStatus: text("management_status").notNull().default("Upcoming"),
    managementProfile: jsonb("management_profile")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("tenants_booking_unique").on(table.bookingId),
    index("tenants_user_idx").on(table.userId),
    check(
      "tenants_management_status_check",
      sql`${table.managementStatus} in ('Active', 'Upcoming', 'Notice period', 'Checked out', 'Suspended')`,
    ),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    provider: text("provider").notNull(),
    providerPaymentId: text("provider_payment_id"),
    idempotencyKey: text("idempotency_key").notNull(),
    amountPaise: integer("amount_paise").notNull(),
    currency: text("currency").notNull().default("INR"),
    status: paymentStatus("status").notNull().default("pending"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("payments_idempotency_unique").on(table.idempotencyKey),
    uniqueIndex("payments_provider_id_unique").on(table.provider, table.providerPaymentId),
    index("payments_booking_status_idx").on(table.bookingId, table.status),
    check("payments_amount_check", sql`${table.amountPaise} > 0`),
  ],
);

export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "restrict" }),
    providerRefundId: text("provider_refund_id"),
    amountPaise: integer("amount_paise").notNull(),
    reason: text("reason"),
    status: refundStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("refunds_provider_id_unique").on(table.providerRefundId),
    index("refunds_payment_idx").on(table.paymentId),
    check("refunds_amount_check", sql`${table.amountPaise} > 0`),
  ],
);

export const favourites = pgTable(
  "favourites",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("favourites_user_property_unique").on(table.userId, table.propertyId),
    index("favourites_property_idx").on(table.propertyId),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "restrict" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    rating: integer("rating").notNull(),
    title: text("title"),
    body: text("body").notNull(),
    status: reviewStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("reviews_booking_unique").on(table.bookingId),
    index("reviews_property_status_idx").on(table.propertyId, table.status),
    foreignKey({
      name: "reviews_property_booking_fk",
      columns: [table.propertyId, table.bookingId],
      foreignColumns: [bookings.propertyId, bookings.id],
    }),
    check("reviews_rating_check", sql`${table.rating} between 1 and 5`),
  ],
);
