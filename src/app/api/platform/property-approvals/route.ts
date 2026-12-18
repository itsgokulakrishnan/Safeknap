import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  cities,
  localities,
  ownerOrganizations,
  properties,
  propertyLocations,
} from "@/db/schema";
import {
  getRequestUser,
  isPropertyReviewer,
  managementJson,
  managementOptions,
  requireManagementOrigin,
} from "@/lib/management-api";

const reviewSchema = z.discriminatedUnion("decision", [
  z.object({
    propertyId: z.string().uuid(),
    decision: z.literal("approve"),
  }).strict(),
  z.object({
    propertyId: z.string().uuid(),
    decision: z.literal("reject"),
    rejectionReason: z.string().trim().min(5).max(1000),
  }).strict(),
]);

export async function GET(request: Request) {
  const originResponse = requireManagementOrigin(request);
  if (originResponse) return originResponse;

  const auth = await getRequestUser(request);
  if ("response" in auth) return auth.response;
  if (!isPropertyReviewer(auth.user.id)) {
    return managementJson(request, { message: "Property review permission is required." }, 403);
  }

  try {
    const pending = await getDatabase()
      .select({
        id: properties.id,
        organizationId: properties.organizationId,
        organizationName: ownerOrganizations.name,
        name: properties.name,
        shortDescription: properties.shortDescription,
        description: properties.description,
        accommodationType: properties.accommodationType,
        genderPreference: properties.genderPreference,
        city: cities.name,
        locality: localities.name,
        createdAt: properties.createdAt,
      })
      .from(properties)
      .innerJoin(ownerOrganizations, eq(ownerOrganizations.id, properties.organizationId))
      .leftJoin(propertyLocations, eq(propertyLocations.propertyId, properties.id))
      .leftJoin(localities, eq(localities.id, propertyLocations.localityId))
      .leftJoin(cities, eq(cities.id, localities.cityId))
      .where(eq(properties.status, "pending_review"))
      .orderBy(desc(properties.updatedAt))
      .limit(100);

    return managementJson(request, { items: pending });
  } catch (error) {
    console.error("Could not load property approval queue.", error);
    return managementJson(request, { message: "Could not load the property review queue." }, 500);
  }
}

export async function PATCH(request: Request) {
  const originResponse = requireManagementOrigin(request);
  if (originResponse) return originResponse;

  const auth = await getRequestUser(request);
  if ("response" in auth) return auth.response;
  if (!isPropertyReviewer(auth.user.id)) {
    return managementJson(request, { message: "Property review permission is required." }, 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return managementJson(request, { message: "Request body must be valid JSON." }, 400);
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return managementJson(
      request,
      { message: "Check the property review decision.", issues: parsed.error.issues },
      400,
    );
  }

  try {
    const now = new Date();
    const status = parsed.data.decision === "approve" ? "approved" : "rejected";
    const reason = parsed.data.decision === "reject"
      ? parsed.data.rejectionReason
      : null;
    const result = await getDatabase().execute(sql`
        with updated_property as (
          update properties
          set status = ${status}::property_status,
              rejection_reason = ${reason},
              updated_at = ${now}
          where id = ${parsed.data.propertyId}::uuid
            and status = 'pending_review'
          returning id, organization_id
        )
        insert into organization_audit_events (
          organization_id, actor_user_id, resource_type, resource_id, action, details
        )
        select organization_id, ${auth.user.id}, 'property', id::text,
          ${`review_${parsed.data.decision}`},
          jsonb_build_object('status', ${status}, 'rejectionReason', ${reason})
        from updated_property
        returning resource_id
      `);

    if (result.rows.length === 0) {
      return managementJson(
        request,
        { message: "The property is no longer pending review or does not exist." },
        409,
      );
    }

    return managementJson(request, {
      propertyId: parsed.data.propertyId,
      status,
      rejectionReason: reason,
      reviewedAt: now.toISOString(),
    });
  } catch (error) {
    console.error("Could not review the property.", error);
    return managementJson(request, { message: "Could not record the property review." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
