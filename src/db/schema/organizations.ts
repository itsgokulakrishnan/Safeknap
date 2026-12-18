import { sql } from "drizzle-orm";
import {
  boolean,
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

export const organizationRole = pgEnum("organization_role", [
  "owner",
  "manager",
  "staff",
]);

export const ownerApplicationStatus = pgEnum("owner_application_status", [
  "pending",
  "approved",
  "rejected",
]);

export const ownerApplications = pgTable(
  "owner_applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    organizationName: text("organization_name").notNull(),
    ownerName: text("owner_name").notNull(),
    contactPhone: text("contact_phone").notNull(),
    message: text("message"),
    status: ownerApplicationStatus("status").notNull().default("pending"),
    reviewedBy: text("reviewed_by").references(() => user.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNotes: text("review_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("owner_applications_status_created_idx").on(table.status, table.createdAt),
    uniqueIndex("owner_applications_one_pending_per_user_idx")
      .on(table.userId)
      .where(sql`${table.status} = 'pending'`),
  ],
);

export const ownerOrganizations = pgTable(
  "owner_organizations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    legalName: text("legal_name"),
    supportEmail: text("support_email"),
    supportPhone: text("support_phone"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("owner_organizations_slug_unique").on(table.slug)],
);

export const organizationMemberships = pgTable(
  "organization_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => ownerOrganizations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: organizationRole("role").notNull().default("staff"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("organization_membership_unique").on(table.organizationId, table.userId),
    uniqueIndex("organization_membership_org_id_unique").on(
      table.organizationId,
      table.id,
    ),
    index("organization_memberships_user_id_idx").on(table.userId),
  ],
);

export const organizationRoles = pgTable(
  "organization_roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => ownerOrganizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    permissions: jsonb("permissions").notNull().default({}),
    isBuiltIn: boolean("is_built_in").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("organization_roles_org_name_unique").on(
      table.organizationId,
      table.name,
    ),
    uniqueIndex("organization_roles_org_id_unique").on(
      table.organizationId,
      table.id,
    ),
  ],
);

export const organizationStaffProfiles = pgTable(
  "organization_staff_profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id").notNull(),
    membershipId: uuid("membership_id").notNull(),
    roleId: uuid("role_id"),
    profilePhotoUrl: text("profile_photo_url"),
    joiningDate: date("joining_date").notNull(),
    employmentType: text("employment_type").notNull(),
    salaryPaise: integer("salary_paise").notNull().default(0),
    emergencyContactName: text("emergency_contact_name").notNull().default(""),
    emergencyContactPhone: text("emergency_contact_phone").notNull().default(""),
    address: text("address").notNull().default(""),
    accountStatus: text("account_status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("organization_staff_profiles_membership_unique").on(
      table.organizationId,
      table.membershipId,
    ),
    foreignKey({
      name: "organization_staff_profiles_membership_fk",
      columns: [table.organizationId, table.membershipId],
      foreignColumns: [
        organizationMemberships.organizationId,
        organizationMemberships.id,
      ],
    }),
    foreignKey({
      name: "organization_staff_profiles_role_fk",
      columns: [table.organizationId, table.roleId],
      foreignColumns: [organizationRoles.organizationId, organizationRoles.id],
    }),
    index("organization_staff_profiles_status_idx").on(
      table.organizationId,
      table.accountStatus,
    ),
  ],
);

export const organizationAuditEvents = pgTable(
  "organization_audit_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => ownerOrganizations.id, { onDelete: "restrict" }),
    actorUserId: text("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    action: text("action").notNull(),
    details: jsonb("details").notNull().default({}),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("organization_audit_events_org_time_idx").on(
      table.organizationId,
      table.occurredAt,
    ),
  ],
);
