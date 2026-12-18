import { desc, eq } from "drizzle-orm";
import { getDatabase } from "@/db";
import {
  organizationMemberships,
  ownerApplications,
  ownerOrganizations,
} from "@/db/schema";
import {
  getRequestUser,
  managementJson,
  managementOptions,
  requireManagementOrigin,
} from "@/lib/management-api";

export async function GET(request: Request) {
  const originResponse = requireManagementOrigin(request);
  if (originResponse) return originResponse;

  const auth = await getRequestUser(request);
  if ("response" in auth) return auth.response;

  try {
    const [memberships, applications] = await Promise.all([
      getDatabase()
        .select({
          organizationId: organizationMemberships.organizationId,
          organizationName: ownerOrganizations.name,
          role: organizationMemberships.role,
        })
        .from(organizationMemberships)
        .innerJoin(
          ownerOrganizations,
          eq(ownerOrganizations.id, organizationMemberships.organizationId),
        )
        .where(eq(organizationMemberships.userId, auth.user.id)),
      getDatabase()
        .select({
          id: ownerApplications.id,
          organizationName: ownerApplications.organizationName,
          status: ownerApplications.status,
          reviewNotes: ownerApplications.reviewNotes,
          createdAt: ownerApplications.createdAt,
        })
        .from(ownerApplications)
        .where(eq(ownerApplications.userId, auth.user.id))
        .orderBy(desc(ownerApplications.createdAt))
        .limit(1),
    ]);

    return managementJson(request, {
      user: auth.user,
      organizations: memberships,
      ownerApplication: applications[0] ?? null,
    });
  } catch (error) {
    console.error("Could not load management context.", error);
    return managementJson(request, { message: "Could not load management context." }, 500);
  }
}

export function OPTIONS(request: Request) {
  return managementOptions(request);
}
