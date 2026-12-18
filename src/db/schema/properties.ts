import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  real,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { localities } from "./locations";
import { organizationMemberships, ownerOrganizations } from "./organizations";

export const propertyStatus = pgEnum("property_status", [
  "draft",
  "pending_review",
  "approved",
  "rejected",
  "published",
  "unpublished",
  "suspended",
  "archived",
]);

export const genderPreference = pgEnum("gender_preference", [
  "men_only",
  "women_only",
  "co_living",
]);

export const accommodationType = pgEnum("accommodation_type", [
  "co_living",
  "pg_accommodation",
  "hostel",
  "serviced_apartment",
  "guest_house",
]);

export const foodPlan = pgEnum("food_plan", [
  "included",
  "available_at_extra_cost",
  "not_available",
]);

export const occupancyType = pgEnum("occupancy_type", [
  "single",
  "double",
  "triple",
  "four_sharing",
  "five_sharing",
  "custom",
]);

export const furnishingType = pgEnum("furnishing_type", [
  "furnished",
  "semi_furnished",
  "unfurnished",
]);

export const roomAvailability = pgEnum("room_availability", [
  "unknown",
  "verified_available",
  "unavailable",
]);

export const roomStatus = pgEnum("room_status", [
  "active",
  "inactive",
  "maintenance",
]);

export const bedStatus = pgEnum("bed_status", [
  "available",
  "reserved",
  "occupied",
  "blocked",
]);

export const pricingCadence = pgEnum("pricing_cadence", [
  "monthly",
  "weekly",
  "daily",
  "long_term",
]);

export const minimumStayUnit = pgEnum("minimum_stay_unit", [
  "nights",
  "months",
]);

export const propertyAudienceType = pgEnum("property_audience_type", [
  "student",
  "working_professional",
]);

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => ownerOrganizations.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    shortDescription: text("short_description").notNull(),
    description: text("description").notNull(),
    accommodationType: accommodationType("accommodation_type")
      .notNull()
      .default("pg_accommodation"),
    genderPreference: genderPreference("gender_preference").notNull(),
    foodPlan: foodPlan("food_plan").notNull(),
    foodDetails: text("food_details").notNull().default(""),
    checkInFrom: time("check_in_from"),
    checkInUntil: time("check_in_until"),
    checkOutTime: time("check_out_time"),
    cancellationPolicy: text("cancellation_policy").notNull(),
    additionalFacilities: text("additional_facilities").notNull().default(""),
    houseRules: text("house_rules").array().notNull().default([]),
    representativeName: text("representative_name"),
    publicEmail: text("public_email"),
    publicPhone: text("public_phone"),
    status: propertyStatus("status").notNull().default("draft"),
    featuredRank: integer("featured_rank"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    minimumStayMonths: integer("minimum_stay_months").notNull().default(1),
    minimumStayValue: integer("minimum_stay_value").notNull().default(1),
    minimumStayUnit: minimumStayUnit("minimum_stay_unit").notNull().default("months"),
    rejectionReason: text("rejection_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("properties_slug_unique").on(table.slug),
    uniqueIndex("properties_organization_id_unique").on(
      table.organizationId,
      table.id,
    ),
    index("properties_organization_status_idx").on(table.organizationId, table.status),
    index("properties_status_published_idx").on(table.status, table.publishedAt),
    index("properties_status_featured_idx").on(table.status, table.featuredRank),
    check(
      "properties_minimum_stay_months_check",
      sql`${table.minimumStayMonths} between 1 and 36`,
    ),
    check(
      "properties_minimum_stay_value_check",
      sql`(${table.minimumStayUnit} = 'nights' and ${table.minimumStayValue} between 1 and 365)
        or (${table.minimumStayUnit} = 'months' and ${table.minimumStayValue} between 1 and 36)`,
    ),
  ],
);

export const organizationPropertyAccess = pgTable(
  "organization_property_access",
  {
    organizationId: uuid("organization_id").notNull(),
    membershipId: uuid("membership_id").notNull(),
    propertyId: uuid("property_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("organization_property_access_unique").on(
      table.organizationId,
      table.membershipId,
      table.propertyId,
    ),
    foreignKey({
      name: "organization_property_access_membership_fk",
      columns: [table.organizationId, table.membershipId],
      foreignColumns: [
        organizationMemberships.organizationId,
        organizationMemberships.id,
      ],
    }),
    foreignKey({
      name: "organization_property_access_property_fk",
      columns: [table.organizationId, table.propertyId],
      foreignColumns: [properties.organizationId, properties.id],
    }),
    index("organization_property_access_property_idx").on(
      table.organizationId,
      table.propertyId,
    ),
  ],
);

export const propertyLocations = pgTable(
  "property_locations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    addressLine1: text("address_line_1").notNull(),
    addressLine2: text("address_line_2"),
    landmark: text("landmark"),
    locality: text("locality").notNull(),
    city: text("city").notNull(),
    state: text("state").notNull(),
    localityId: uuid("locality_id")
      .notNull()
      .references(() => localities.id, { onDelete: "restrict" }),
    postalCode: text("postal_code").notNull(),
    countryCode: text("country_code").notNull().default("IN"),
    latitude: real("latitude"),
    longitude: real("longitude"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("property_locations_property_unique").on(table.propertyId),
    index("property_locations_locality_idx").on(table.localityId),
    index("property_locations_postal_code_idx").on(table.postalCode),
    index("property_locations_coordinates_idx").on(
      table.latitude,
      table.longitude,
    ),
  ],
);

export const roomCategories = pgTable(
  "room_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    occupancy: occupancyType("occupancy").notNull(),
    occupancyCapacity: integer("occupancy_capacity").notNull().default(1),
    managementKey: text("management_key"),
    description: text("description").notNull().default(""),
    furnishing: furnishingType("furnishing").notNull(),
    airConditioned: boolean("air_conditioned").notNull().default(false),
    attachedBathroom: boolean("attached_bathroom").notNull().default(false),
    monthlyRentPaise: integer("monthly_rent_paise").notNull(),
    securityDepositPaise: integer("security_deposit_paise"),
    availability: roomAvailability("availability").notNull().default("unknown"),
    availableFrom: date("available_from"),
    availabilityVerifiedAt: timestamp("availability_verified_at", {
      withTimezone: true,
    }),
    published: boolean("published").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("room_categories_property_id_id_unique").on(
      table.propertyId,
      table.id,
    ),
    uniqueIndex("room_categories_management_key_unique").on(
      table.propertyId,
      table.managementKey,
    ),
    check("room_categories_monthly_rent_check", sql`${table.monthlyRentPaise} > 0`),
    check(
      "room_categories_occupancy_capacity_check",
      sql`${table.occupancyCapacity} between 1 and 50`,
    ),
    check(
      "room_categories_deposit_check",
      sql`${table.securityDepositPaise} is null or ${table.securityDepositPaise} >= 0`,
    ),
    index("room_categories_property_published_idx").on(table.propertyId, table.published),
    index("room_categories_rent_idx").on(table.monthlyRentPaise),
    index("room_categories_occupancy_idx").on(table.occupancy),
    index("room_categories_availability_idx").on(table.availability, table.availableFrom),
  ],
);

export const rooms = pgTable(
  "rooms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    roomCategoryId: uuid("room_category_id")
      .notNull()
      .references(() => roomCategories.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    floor: text("floor").notNull().default("Ground"),
    description: text("description").notNull().default(""),
    status: roomStatus("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "rooms_property_room_category_fk",
      columns: [table.propertyId, table.roomCategoryId],
      foreignColumns: [roomCategories.propertyId, roomCategories.id],
    }),
    uniqueIndex("rooms_property_id_unique").on(table.propertyId, table.id),
    index("rooms_property_status_idx").on(table.propertyId, table.status),
    index("rooms_category_idx").on(table.roomCategoryId),
  ],
);

export const beds = pgTable(
  "beds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    monthlyRentPaise: integer("monthly_rent_paise").notNull(),
    securityDepositPaise: integer("security_deposit_paise").notNull().default(0),
    status: bedStatus("status").notNull().default("available"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("beds_room_id_unique").on(table.roomId, table.id),
    check("beds_monthly_rent_check", sql`${table.monthlyRentPaise} > 0`),
    check(
      "beds_security_deposit_check",
      sql`${table.securityDepositPaise} >= 0`,
    ),
    index("beds_room_status_idx").on(table.roomId, table.status),
  ],
);

export const pricingPlans = pgTable(
  "pricing_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    roomCategoryId: uuid("room_category_id").references(() => roomCategories.id, {
      onDelete: "cascade",
    }),
    cadence: pricingCadence("cadence").notNull().default("monthly"),
    amountPaise: integer("amount_paise").notNull(),
    securityDepositPaise: integer("security_deposit_paise"),
    validFrom: date("valid_from"),
    validUntil: date("valid_until"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "pricing_plans_property_room_category_fk",
      columns: [table.propertyId, table.roomCategoryId],
      foreignColumns: [roomCategories.propertyId, roomCategories.id],
    }),
    index("pricing_plans_property_active_idx").on(table.propertyId, table.isActive),
    index("pricing_plans_category_active_idx").on(table.roomCategoryId, table.isActive),
    check("pricing_plans_amount_check", sql`${table.amountPaise} > 0`),
    check(
      "pricing_plans_deposit_check",
      sql`${table.securityDepositPaise} is null or ${table.securityDepositPaise} >= 0`,
    ),
  ],
);

export const propertyImages = pgTable(
  "property_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    roomCategoryId: uuid("room_category_id").references(() => roomCategories.id, {
      onDelete: "cascade",
    }),
    objectKey: text("object_key").notNull(),
    publicUrl: text("public_url").notNull(),
    altText: text("alt_text").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isCover: boolean("is_cover").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "property_images_property_room_category_fk",
      columns: [table.propertyId, table.roomCategoryId],
      foreignColumns: [roomCategories.propertyId, roomCategories.id],
    }),
    index("property_images_property_order_idx").on(table.propertyId, table.sortOrder),
    index("property_images_cover_idx").on(table.propertyId, table.isCover),
    uniqueIndex("property_images_single_cover_unique")
      .on(table.propertyId)
      .where(sql`${table.isCover}`),
  ],
);

export const amenities = pgTable(
  "amenities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    category: text("category").notNull(),
  },
  (table) => [
    uniqueIndex("amenities_slug_unique").on(table.slug),
    index("amenities_category_idx").on(table.category),
  ],
);

export const propertyAudiences = pgTable(
  "property_audiences",
  {
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    audience: propertyAudienceType("audience").notNull(),
  },
  (table) => [
    uniqueIndex("property_audiences_unique").on(table.propertyId, table.audience),
    index("property_audiences_audience_idx").on(table.audience, table.propertyId),
  ],
);

export const propertyAmenities = pgTable(
  "property_amenities",
  {
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    amenityId: uuid("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("property_amenities_unique").on(table.propertyId, table.amenityId),
    index("property_amenities_amenity_idx").on(table.amenityId),
  ],
);

export const roomCategoryAmenities = pgTable(
  "room_category_amenities",
  {
    roomCategoryId: uuid("room_category_id")
      .notNull()
      .references(() => roomCategories.id, { onDelete: "cascade" }),
    amenityId: uuid("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("room_category_amenities_unique").on(
      table.roomCategoryId,
      table.amenityId,
    ),
    index("room_category_amenities_amenity_idx").on(table.amenityId),
  ],
);
