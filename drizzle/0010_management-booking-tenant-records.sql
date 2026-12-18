ALTER TABLE "booking_enquiries" ADD COLUMN "source" text DEFAULT 'website' NOT NULL;--> statement-breakpoint
ALTER TABLE "tenants" ADD COLUMN "management_status" text DEFAULT 'Upcoming' NOT NULL;--> statement-breakpoint
ALTER TABLE "tenants" ADD COLUMN "management_profile" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_enquiries" ADD CONSTRAINT "booking_enquiries_source_check" CHECK ("booking_enquiries"."source" in ('website', 'walk_in', 'phone', 'referral', 'other'));--> statement-breakpoint
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_management_status_check" CHECK ("tenants"."management_status" in ('Active', 'Upcoming', 'Notice period', 'Checked out', 'Suspended'));