CREATE TYPE "public"."minimum_stay_unit" AS ENUM('nights', 'months');--> statement-breakpoint
ALTER TYPE "public"."accommodation_type" ADD VALUE 'guest_house';--> statement-breakpoint
ALTER TYPE "public"."pricing_cadence" ADD VALUE 'long_term';--> statement-breakpoint
ALTER TYPE "public"."property_status" ADD VALUE 'approved' BEFORE 'published';--> statement-breakpoint
ALTER TYPE "public"."property_status" ADD VALUE 'rejected' BEFORE 'published';--> statement-breakpoint
ALTER TYPE "public"."property_status" ADD VALUE 'unpublished' BEFORE 'suspended';--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "minimum_stay_value" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "minimum_stay_unit" "minimum_stay_unit" DEFAULT 'months' NOT NULL;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "rejection_reason" text;--> statement-breakpoint
WITH ranked_covers AS (
  SELECT "id",
    row_number() OVER (PARTITION BY "property_id" ORDER BY "sort_order", "id") AS position
  FROM "property_images"
  WHERE "is_cover" = true
)
UPDATE "property_images"
SET "is_cover" = false
WHERE "id" IN (SELECT "id" FROM ranked_covers WHERE position > 1);--> statement-breakpoint
CREATE UNIQUE INDEX "property_images_single_cover_unique" ON "property_images" USING btree ("property_id") WHERE "property_images"."is_cover";--> statement-breakpoint
ALTER TABLE "pricing_plans" ADD CONSTRAINT "pricing_plans_amount_check" CHECK ("pricing_plans"."amount_paise" > 0);--> statement-breakpoint
ALTER TABLE "pricing_plans" ADD CONSTRAINT "pricing_plans_deposit_check" CHECK ("pricing_plans"."security_deposit_paise" is null or "pricing_plans"."security_deposit_paise" >= 0);--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "properties_minimum_stay_value_check" CHECK (("properties"."minimum_stay_unit" = 'nights' and "properties"."minimum_stay_value" between 1 and 365)
        or ("properties"."minimum_stay_unit" = 'months' and "properties"."minimum_stay_value" between 1 and 36));