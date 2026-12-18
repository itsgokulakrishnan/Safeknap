import { and, eq } from "drizzle-orm";
import { getAuth, getAuthCapabilities } from "@/lib/auth";
import { getDatabase } from "@/db";
import {
  organizationMemberships,
  organizationPropertyAccess,
  organizationRoles,
  organizationStaffProfiles,
} from "@/db/schema";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
};

export type OrganizationContext = {
  user: SessionUser;
  organizationId: string;
  membershipId: string;
  role: "owner" | "manager" | "staff";
};

export type PermissionResource =
  | "properties"
  | "roomsBeds"
  | "tenants"
  | "bookings"
  | "rentCollections"
  | "paymentRecording"
  | "expenses"
  | "reports"
  | "staff"
  | "settings";

export type PermissionAction = "View" | "Create" | "Edit" | "Delete" | "Approve";

export type RequestUserResult =
  | { user: SessionUser }
  | { response: Response };

export async function getRequestUser(request: Request): Promise<RequestUserResult> {
  if (!getAuthCapabilities().ready) {
    return {
      response: managementJson(request, { message: "Authentication is not configured." }, 503),
    };
  }

  try {
    const session = await getAuth().api.getSession({ headers: request.headers });
    if (!session) {
      return {
        response: managementJson(request, { message: "Sign in to continue." }, 401),
      };
    }

    return {
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        emailVerified: session.user.emailVerified,
      },
    };
  } catch (error) {
    console.error("Could not verify the Safeknap session.", error);
    return {
      response: managementJson(
        request,
        { message: "Authentication could not be verified." },
        503,
      ),
    };
  }
}

export function requireManagementOrigin(request: Request): Response | null {
  const expectedOrigin = process.env.MANAGEMENT_APP_ORIGIN?.trim().replace(/\/+$/, "");
  const origin = request.headers.get("origin");

  if (!expectedOrigin) {
    return managementJson(
      request,
      { message: "The management application origin is not configured." },
      503,
    );
  }

  if (!origin || origin !== expectedOrigin) {
    return managementJson(request, { message: "Management origin is not allowed." }, 403);
  }

  return null;
}

export async function getOrganizationContext(
  request: Request,
): Promise<{ context: OrganizationContext } | { response: Response }> {
  const originResponse = requireManagementOrigin(request);
  if (originResponse) return { response: originResponse };

  const auth = await getRequestUser(request);
  if ("response" in auth) return auth;

  try {
    const memberships = await getDatabase()
      .select({
        organizationId: organizationMemberships.organizationId,
        membershipId: organizationMemberships.id,
        role: organizationMemberships.role,
      })
      .from(organizationMemberships)
      .where(eq(organizationMemberships.userId, auth.user.id));
    const requestedOrganizationId =
      request.headers.get("x-organization-id") ??
      new URL(request.url).searchParams.get("organizationId");
    const membership = requestedOrganizationId
      ? memberships.find((item) => item.organizationId === requestedOrganizationId)
      : memberships.length === 1
        ? memberships[0]
        : undefined;

    if (memberships.length === 0) {
      return {
        response: managementJson(
          request,
          {
            code: "OWNER_MEMBERSHIP_REQUIRED",
            message: "An approved Safeknap Management membership is required.",
          },
          403,
        ),
      };
    }

    if (!membership) {
      return {
        response: managementJson(
          request,
          {
            code: requestedOrganizationId
              ? "ORGANIZATION_ACCESS_DENIED"
              : "ORGANIZATION_SELECTION_REQUIRED",
            message: requestedOrganizationId
              ? "You do not have access to this organization."
              : "Choose an organization before continuing.",
          },
          requestedOrganizationId ? 403 : 409,
        ),
      };
    }

    return {
      context: {
        user: auth.user,
        organizationId: membership.organizationId,
        membershipId: membership.membershipId,
        role: membership.role,
      },
    };
  } catch (error) {
    console.error("Could not resolve the management organization.", error);
    return {
      response: managementJson(
        request,
        { message: "Could not resolve the management organization." },
        500,
      ),
    };
  }
}

export async function hasManagementPermission(
  context: OrganizationContext,
  resource: PermissionResource,
  action: PermissionAction,
): Promise<boolean> {
  if (context.role === "owner") return true;

  const [staff] = await getDatabase()
    .select({ permissions: organizationRoles.permissions })
    .from(organizationStaffProfiles)
    .innerJoin(
      organizationRoles,
      and(
        eq(organizationRoles.organizationId, organizationStaffProfiles.organizationId),
        eq(organizationRoles.id, organizationStaffProfiles.roleId),
      ),
    )
    .where(
      and(
        eq(organizationStaffProfiles.organizationId, context.organizationId),
        eq(organizationStaffProfiles.membershipId, context.membershipId),
        eq(organizationStaffProfiles.accountStatus, "active"),
      ),
    )
    .limit(1);

  if (!staff || !staff.permissions || typeof staff.permissions !== "object") {
    return false;
  }

  const allowedActions = (staff.permissions as Record<string, unknown>)[resource];
  return Array.isArray(allowedActions) && allowedActions.includes(action);
}

export async function hasPropertyAccess(
  context: OrganizationContext,
  propertyId: string,
): Promise<boolean> {
  if (context.role === "owner") return true;

  const [access] = await getDatabase()
    .select({ propertyId: organizationPropertyAccess.propertyId })
    .from(organizationPropertyAccess)
    .where(
      and(
        eq(organizationPropertyAccess.organizationId, context.organizationId),
        eq(organizationPropertyAccess.membershipId, context.membershipId),
        eq(organizationPropertyAccess.propertyId, propertyId),
      ),
    )
    .limit(1);

  return Boolean(access);
}

export function isOwnerApplicationApprover(userId: string): boolean {
  const approverIds = process.env.SAFEKNAP_OWNER_APPROVER_IDS
    ?.split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  return Boolean(approverIds?.includes(userId));
}

export function isPropertyReviewer(userId: string): boolean {
  const reviewerIds = process.env.SAFEKNAP_PROPERTY_REVIEWER_IDS
    ?.split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  return Boolean(reviewerIds?.includes(userId));
}

export function managementJson(
  request: Request,
  payload: unknown,
  status = 200,
): Response {
  return Response.json(payload, { status, headers: corsHeaders(request) });
}

export function managementOptions(request: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export function errorResponse(
  request: Request,
  error: unknown,
  message: string,
): Response {
  console.error(message, error);
  return managementJson(request, { message }, 500);
}

function corsHeaders(request: Request): Headers {
  const headers = new Headers({ "Cache-Control": "no-store" });
  const origin = request.headers.get("origin");
  const managementOrigin = process.env.MANAGEMENT_APP_ORIGIN?.trim().replace(/\/+$/, "");

  if (origin && managementOrigin && origin === managementOrigin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type, X-Organization-Id, Idempotency-Key",
    );
    headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    headers.set("Vary", "Origin");
  }

  return headers;
}
