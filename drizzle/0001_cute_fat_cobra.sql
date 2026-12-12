ALTER TABLE "properties" ADD COLUMN "featured_rank" integer;--> statement-breakpoint
CREATE INDEX "properties_status_featured_idx" ON "properties" USING btree ("status","featured_rank");