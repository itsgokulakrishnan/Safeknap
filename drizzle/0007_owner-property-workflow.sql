ALTER TYPE "public"."property_status" ADD VALUE 'pending_review' BEFORE 'published';--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "food_details" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "check_out_time" time;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "additional_facilities" text DEFAULT '' NOT NULL;