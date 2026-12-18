ALTER TYPE "public"."occupancy_type" ADD VALUE 'five_sharing';--> statement-breakpoint
ALTER TYPE "public"."occupancy_type" ADD VALUE 'custom';--> statement-breakpoint
ALTER TABLE "beds" ADD COLUMN "monthly_rent_paise" integer;--> statement-breakpoint
ALTER TABLE "beds" ADD COLUMN "security_deposit_paise" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "room_categories" ADD COLUMN "occupancy_capacity" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "room_categories" ADD COLUMN "management_key" text;--> statement-breakpoint
ALTER TABLE "room_categories" ADD COLUMN "description" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "rooms" ADD COLUMN "floor" text DEFAULT 'Ground' NOT NULL;--> statement-breakpoint
ALTER TABLE "rooms" ADD COLUMN "description" text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE "room_categories" SET "occupancy_capacity" = CASE "occupancy"::text WHEN 'single' THEN 1 WHEN 'double' THEN 2 WHEN 'triple' THEN 3 WHEN 'four_sharing' THEN 4 WHEN 'five_sharing' THEN 5 ELSE 1 END;--> statement-breakpoint
UPDATE "beds" AS bed SET "monthly_rent_paise" = category."monthly_rent_paise", "security_deposit_paise" = COALESCE(category."security_deposit_paise", 0) FROM "rooms" AS room INNER JOIN "room_categories" AS category ON category."id" = room."room_category_id" WHERE bed."room_id" = room."id";--> statement-breakpoint
ALTER TABLE "beds" ALTER COLUMN "monthly_rent_paise" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "room_categories_management_key_unique" ON "room_categories" USING btree ("property_id","management_key");--> statement-breakpoint
ALTER TABLE "beds" ADD CONSTRAINT "beds_monthly_rent_check" CHECK ("beds"."monthly_rent_paise" > 0);--> statement-breakpoint
ALTER TABLE "beds" ADD CONSTRAINT "beds_security_deposit_check" CHECK ("beds"."security_deposit_paise" >= 0);--> statement-breakpoint
ALTER TABLE "room_categories" ADD CONSTRAINT "room_categories_occupancy_capacity_check" CHECK ("room_categories"."occupancy_capacity" between 1 and 50);