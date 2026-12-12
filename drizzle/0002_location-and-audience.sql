CREATE TYPE "public"."property_audience_type" AS ENUM('student', 'working_professional');--> statement-breakpoint
CREATE TABLE "cities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"state_name" text NOT NULL,
	"state_code" text,
	"country_code" text DEFAULT 'IN' NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "localities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "property_audiences" (
	"property_id" uuid NOT NULL,
	"audience" "property_audience_type" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enquiry_rate_limits" (
	"subject_hash" text PRIMARY KEY NOT NULL,
	"window_started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"attempt_count" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enquiry_rate_limits_attempt_count_check" CHECK ("enquiry_rate_limits"."attempt_count" > 0)
);
--> statement-breakpoint
DROP INDEX "property_locations_city_locality_idx";--> statement-breakpoint
ALTER TABLE "property_locations" ADD COLUMN "locality_id" uuid;--> statement-breakpoint
INSERT INTO "cities" ("slug", "name", "state_name", "country_code", "is_active")
SELECT
	lower(regexp_replace(trim("city"), '[^[:alnum:]]+', '-', 'g')),
	min(trim("city")),
	min(trim("state")),
	"country_code",
	true
FROM "property_locations"
WHERE trim("city") <> '' AND trim("state") <> ''
GROUP BY "country_code", lower(trim("state")), lower(regexp_replace(trim("city"), '[^[:alnum:]]+', '-', 'g'));--> statement-breakpoint
INSERT INTO "localities" ("city_id", "slug", "name")
SELECT
	cities."id",
	lower(regexp_replace(trim(locations."locality"), '[^[:alnum:]]+', '-', 'g')),
	min(trim(locations."locality"))
FROM "property_locations" AS locations
INNER JOIN "cities" AS cities
	ON cities."country_code" = locations."country_code"
	AND lower(cities."state_name") = lower(trim(locations."state"))
	AND cities."slug" = lower(regexp_replace(trim(locations."city"), '[^[:alnum:]]+', '-', 'g'))
WHERE trim(locations."locality") <> ''
GROUP BY cities."id", lower(regexp_replace(trim(locations."locality"), '[^[:alnum:]]+', '-', 'g'));--> statement-breakpoint
UPDATE "property_locations" AS locations
SET "locality_id" = localities."id"
FROM "localities"
INNER JOIN "cities" ON "cities"."id" = localities."city_id"
WHERE lower("cities"."state_name") = lower(trim(locations."state"))
	AND "cities"."country_code" = locations."country_code"
	AND "cities"."slug" = lower(regexp_replace(trim(locations."city"), '[^[:alnum:]]+', '-', 'g'))
	AND localities."slug" = lower(regexp_replace(trim(locations."locality"), '[^[:alnum:]]+', '-', 'g'));--> statement-breakpoint
ALTER TABLE "property_locations" ALTER COLUMN "locality_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "localities" ADD CONSTRAINT "localities_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_audiences" ADD CONSTRAINT "property_audiences_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cities_country_state_slug_unique" ON "cities" USING btree ("country_code","state_name","slug");--> statement-breakpoint
CREATE INDEX "cities_active_name_idx" ON "cities" USING btree ("is_active","name");--> statement-breakpoint
CREATE UNIQUE INDEX "localities_city_slug_unique" ON "localities" USING btree ("city_id","slug");--> statement-breakpoint
CREATE INDEX "localities_city_name_idx" ON "localities" USING btree ("city_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "property_audiences_unique" ON "property_audiences" USING btree ("property_id","audience");--> statement-breakpoint
CREATE INDEX "property_audiences_audience_idx" ON "property_audiences" USING btree ("audience","property_id");--> statement-breakpoint
ALTER TABLE "property_locations" ADD CONSTRAINT "property_locations_locality_id_localities_id_fk" FOREIGN KEY ("locality_id") REFERENCES "public"."localities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "property_locations_locality_idx" ON "property_locations" USING btree ("locality_id");