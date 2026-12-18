import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { organizationMemberships, ownerApplications } from "@/db/schema";
import {
  getRequestUser,
  managementJson,
  managementOptions,
  requireManagementOrigin,
} from "@/lib/management-api";

const applicationSchema = z.object({
  organizationName: z.string().trim().min(2).max(120),
  ownerName: z.string().trim().min(2).max(100),
  contactPhone: z.string().trim().min(7).max(24),
  message: z.string().trim().max(1000).optional(),
});

export async function GET(request: Request) {
  const originResponse = requireManagementOrigin(request);
  if (originResponse) return originResponse;

  const auth = await getRequestUser(request);
  if ("response" in auth) return auth.response;

  try {
    const [application] = await getDatabase()
      .select({
        id: ownerApplications.id,
        organizationName: ownerApplications.organizationName,
        status: ownerApplications.status,
        reviewNotes: ownerApplications.reviewNotes,
        createdAt: ownerApplications.createdAt,
        updatedAt: ownerApplications.updatedAt,
      })
      .from(ownerApplications)
      .where(eq(ownerApplications.userId, auth.user.id))
      .orderBy(desc(ownerApplications.createdAt))
      .limit(1);

    return managementJson(request, { application: application ?? null });
  } catch (error) {
    console.error("Could not load the current owner's application.", error);
    return managementJson(request, { message: "Could not load owner application." }, 500);
  }
}

export async function POST(request: Request) {
  const originResponse = requireManagementOrigin(request);
  if (originResponse) return originResponse;

  const auth = await getRequestUser(request);
  if ("response" in auth) return auth.response;
  if (!auth.user.emailVerified) {
    return managementJson(
      request,
      { message: "Verify your email address before applying for owner access." },
      403,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return managementJson(request, { message: "Request body must be valid JSON." }, 400);
  }

  const parsed = applicationSchema.safeParse(body);
  if (!parsed.success) {
    return managementJson(
      request,
      { message: "Check the owner application details.", issues: parsed.error.issues },
      400,
    );
  }

  try {
    const db = getDatabase();
    const [membership] = await db
      .select({ id: organizationMemberships.id })
      .from(organizationMemberships)
      .where(eq(organizationMemberships.userId, auth.user.id))
      .limit(1);

    if (membership) {
      return managementJson(
        request,
        { message: "This account already has an organization membership." },
        409,
      );
    }

    const [pending] = await db
      .select({
        id: ownerApplications.id,
        organizationName: ownerApplications.organizationName,
        status: ownerApplications.status,
        createdAt: ownerApplications.createdAt,
      })
      .from(ownerApplications)
      .where(
        and(
          eq(ownerApplications.userId, auth.user.id),
          eq(ownerApplications.status, "pending"),
        ),
      )
      .limit(1);

    if (pending) {
      return managementJson(request, { application: pending }, 200);
    }

    const [application] = await db
      .insert(ownerApplications)
      .values({
        userId: auth.user.id,
        ...parsed.data,
      })
      .returning({
        id: ownerApplications.id,
        organizationName: ownerApplications.organizationName,
        status: ownerApplications.status,
        createdAt: ownerApplications.createdAt,
      });

    return managementJson(request, { application }, 201);
  } catch (error) {
    console.error("Could not submit owner application.", error);
    return managementJson(request, { message: "Could not submit owner application." }, 500);
  }
}

export function OPTIONS(request: Request) {
  return managementOptions(request);
}
