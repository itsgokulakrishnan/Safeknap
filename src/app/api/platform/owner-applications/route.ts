import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { ownerApplications } from "@/db/schema";
import {
  getRequestUser,
  isOwnerApplicationApprover,
  managementJson,
  managementOptions,
  requireManagementOrigin,
} from "@/lib/management-api";

const reviewSchema = z.object({
  applicationId: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  reviewNotes: z.string().trim().max(1000).optional(),
});

export async function GET(request: Request) {
  const originResponse = requireManagementOrigin(request);
  if (originResponse) return originResponse;

  const auth = await getRequestUser(request);
  if ("response" in auth) return auth.response;
  if (!isOwnerApplicationApprover(auth.user.id)) {
    return managementJson(request, { message: "Owner-application approver access is required." }, 403);
  }

  try {
    const applications = await getDatabase()
      .select({
        id: ownerApplications.id,
        userId: ownerApplications.userId,
        organizationName: ownerApplications.organizationName,
        ownerName: ownerApplications.ownerName,
        contactPhone: ownerApplications.contactPhone,
        message: ownerApplications.message,
        createdAt: ownerApplications.createdAt,
      })
      .from(ownerApplications)
      .where(eq(ownerApplications.status, "pending"))
      .orderBy(asc(ownerApplications.createdAt))
      .limit(100);

    return managementJson(request, { applications });
  } catch (error) {
    console.error("Could not load pending owner applications.", error);
    return managementJson(request, { message: "Could not load pending applications." }, 500);
  }
}

export async function PATCH(request: Request) {
  const originResponse = requireManagementOrigin(request);
  if (originResponse) return originResponse;

  const auth = await getRequestUser(request);
  if ("response" in auth) return auth.response;
  if (!isOwnerApplicationApprover(auth.user.id)) {
    return managementJson(request, { message: "Owner-application approver access is required." }, 403);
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
      { message: "Check the owner-application review details.", issues: parsed.error.issues },
      400,
    );
  }

  try {
    const db = getDatabase();
    const reviewedAt = new Date();
    const reviewNotes = parsed.data.reviewNotes || null;

    if (parsed.data.decision === "reject") {
      const [application] = await db
        .update(ownerApplications)
        .set({
          status: "rejected",
          reviewedBy: auth.user.id,
          reviewedAt,
          reviewNotes,
          updatedAt: reviewedAt,
        })
        .where(
          and(
            eq(ownerApplications.id, parsed.data.applicationId),
            eq(ownerApplications.status, "pending"),
          ),
        )
        .returning({
          id: ownerApplications.id,
          status: ownerApplications.status,
          reviewedAt: ownerApplications.reviewedAt,
        });

      if (!application) {
        return managementJson(
          request,
          { message: "The application is not pending or does not exist." },
          409,
        );
      }

      return managementJson(request, { application });
    }

    const organizationId = crypto.randomUUID();
    const membershipId = crypto.randomUUID();
    const slugBase = parsed.data.applicationId.replaceAll("-", "").slice(0, 12);
    const slug = `owner-${slugBase}-${crypto.randomUUID().slice(0, 8)}`;
    const result = await db.execute(sql`
      with approved_application as (
        update owner_applications
        set status = 'approved',
            reviewed_by = ${auth.user.id},
            reviewed_at = ${reviewedAt},
            review_notes = ${reviewNotes},
            updated_at = ${reviewedAt}
        where id = ${parsed.data.applicationId}
          and status = 'pending'
        returning id, user_id, organization_name, owner_name
      ),
      created_organization as (
        insert into owner_organizations (id, name, slug)
        select ${organizationId}::uuid, organization_name, ${slug}
        from approved_application
        returning id
      ),
      created_membership as (
        insert into organization_memberships (id, organization_id, user_id, role)
        select ${membershipId}::uuid, created_organization.id, approved_application.user_id, 'owner'
        from approved_application
        cross join created_organization
        returning organization_id, user_id
      )
      insert into organization_audit_events (
        organization_id,
        actor_user_id,
        resource_type,
        resource_id,
        action,
        details
      )
      select
        created_membership.organization_id,
        ${auth.user.id},
        'owner_application',
        approved_application.id::text,
        'approved',
        jsonb_build_object(
          'ownerUserId', approved_application.user_id,
          'organizationName', approved_application.organization_name
        )
      from approved_application
      join created_membership on true
      returning organization_id
    `);

    if (result.rows.length === 0) {
      return managementJson(
        request,
        { message: "The application is not pending or does not exist." },
        409,
      );
    }

    return managementJson(request, {
      application: {
        id: parsed.data.applicationId,
        status: "approved",
        reviewedAt: reviewedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Could not review owner application.", error);
    return managementJson(request, { message: "Could not review owner application." }, 500);
  }
}

export function OPTIONS(request: Request) {
  return managementOptions(request);
}
