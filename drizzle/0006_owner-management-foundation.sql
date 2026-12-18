CREATE TYPE "public"."owner_application_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."bed_reservation_status" AS ENUM('reserved', 'checked_in', 'cancelled', 'checked_out');--> statement-breakpoint
CREATE TABLE "organization_audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"actor_user_id" text,
	"resource_type" text NOT NULL,
	"resource_id" text,
	"action" text NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"permissions" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_built_in" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization_staff_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"role_id" uuid,
	"profile_photo_url" text,
	"joining_date" date NOT NULL,
	"employment_type" text NOT NULL,
	"salary_paise" integer DEFAULT 0 NOT NULL,
	"emergency_contact_name" text DEFAULT '' NOT NULL,
	"emergency_contact_phone" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"account_status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "owner_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"organization_name" text NOT NULL,
	"owner_name" text NOT NULL,
	"contact_phone" text NOT NULL,
	"message" text,
	"status" "owner_application_status" DEFAULT 'pending' NOT NULL,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"review_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization_property_access" (
	"organization_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"property_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bed_reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"room_id" uuid NOT NULL,
	"bed_id" uuid NOT NULL,
	"booking_id" uuid NOT NULL,
	"move_in_date" date NOT NULL,
	"expected_move_out_date" date NOT NULL,
	"status" "bed_reservation_status" DEFAULT 'reserved' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bed_reservations_date_range_check" CHECK ("bed_reservations"."expected_move_out_date" > "bed_reservations"."move_in_date")
);
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint
ALTER TABLE "bed_reservations" ADD CONSTRAINT "bed_reservations_no_overlapping_bed_dates" EXCLUDE USING gist (
	"bed_id" WITH =,
	(daterange("move_in_date", "expected_move_out_date", '[)')) WITH &&
) WHERE ("status" IN ('reserved', 'checked_in'));--> statement-breakpoint
DROP INDEX "tenants_booking_idx";--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "minimum_stay_months" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "organization_roles_org_id_unique" ON "organization_roles" USING btree ("organization_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_membership_org_id_unique" ON "organization_memberships" USING btree ("organization_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "beds_room_id_unique" ON "beds" USING btree ("room_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "properties_organization_id_unique" ON "properties" USING btree ("organization_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "rooms_property_id_unique" ON "rooms" USING btree ("property_id","id");--> statement-breakpoint
ALTER TABLE "organization_audit_events" ADD CONSTRAINT "organization_audit_events_organization_id_owner_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."owner_organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_audit_events" ADD CONSTRAINT "organization_audit_events_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_roles" ADD CONSTRAINT "organization_roles_organization_id_owner_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."owner_organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_staff_profiles" ADD CONSTRAINT "organization_staff_profiles_membership_fk" FOREIGN KEY ("organization_id","membership_id") REFERENCES "public"."organization_memberships"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_staff_profiles" ADD CONSTRAINT "organization_staff_profiles_role_fk" FOREIGN KEY ("organization_id","role_id") REFERENCES "public"."organization_roles"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "owner_applications" ADD CONSTRAINT "owner_applications_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "owner_applications" ADD CONSTRAINT "owner_applications_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_property_access" ADD CONSTRAINT "organization_property_access_membership_fk" FOREIGN KEY ("organization_id","membership_id") REFERENCES "public"."organization_memberships"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_property_access" ADD CONSTRAINT "organization_property_access_property_fk" FOREIGN KEY ("organization_id","property_id") REFERENCES "public"."properties"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bed_reservations" ADD CONSTRAINT "bed_reservations_booking_property_fk" FOREIGN KEY ("property_id","booking_id") REFERENCES "public"."bookings"("property_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bed_reservations" ADD CONSTRAINT "bed_reservations_room_property_fk" FOREIGN KEY ("property_id","room_id") REFERENCES "public"."rooms"("property_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bed_reservations" ADD CONSTRAINT "bed_reservations_bed_room_fk" FOREIGN KEY ("room_id","bed_id") REFERENCES "public"."beds"("room_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "organization_audit_events_org_time_idx" ON "organization_audit_events" USING btree ("organization_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_roles_org_name_unique" ON "organization_roles" USING btree ("organization_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_staff_profiles_membership_unique" ON "organization_staff_profiles" USING btree ("organization_id","membership_id");--> statement-breakpoint
CREATE INDEX "organization_staff_profiles_status_idx" ON "organization_staff_profiles" USING btree ("organization_id","account_status");--> statement-breakpoint
CREATE INDEX "owner_applications_status_created_idx" ON "owner_applications" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "owner_applications_one_pending_per_user_idx" ON "owner_applications" USING btree ("user_id") WHERE "owner_applications"."status" = 'pending';--> statement-breakpoint
CREATE UNIQUE INDEX "organization_property_access_unique" ON "organization_property_access" USING btree ("organization_id","membership_id","property_id");--> statement-breakpoint
CREATE INDEX "organization_property_access_property_idx" ON "organization_property_access" USING btree ("organization_id","property_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bed_reservations_booking_unique" ON "bed_reservations" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "bed_reservations_bed_dates_idx" ON "bed_reservations" USING btree ("bed_id","move_in_date","expected_move_out_date");--> statement-breakpoint
CREATE INDEX "bed_reservations_property_status_idx" ON "bed_reservations" USING btree ("property_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "tenants_booking_unique" ON "tenants" USING btree ("booking_id");--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "properties_minimum_stay_months_check" CHECK ("properties"."minimum_stay_months" between 1 and 36);