import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  organizationAuditEvents,
  properties,
  propertyImages,
} from "@/db/schema";
import {
  getOrganizationContext,
  hasManagementPermission,
  hasPropertyAccess,
  managementJson,
  managementOptions,
} from "@/lib/management-api";
import {
  deletePropertyImageObject,
  isR2StorageConfigured,
  loadPropertyImages,
} from "@/lib/r2-storage";

type RouteContext = { params: Promise<{ propertyId: string; imageId: string }> };

export async function DELETE(request: Request, { params }: RouteContext) {
  const { propertyId, imageId } = await params;
  if (
    !z.string().uuid().safeParse(propertyId).success ||
    !z.string().uuid().safeParse(imageId).success
  ) {
    return managementJson(request, { message: "Property or image ID is invalid." }, 400);
  }

  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;
  if (!(await hasManagementPermission(result.context, "properties", "Edit"))) {
    return managementJson(request, { message: "Property edit permission is required." }, 403);
  }
  if (!(await hasPropertyAccess(result.context, propertyId))) {
    return managementJson(request, { message: "Property access is denied." }, 404);
  }
  const [property] = await getDatabase()
    .select({ status: properties.status })
    .from(properties)
    .where(
      and(
        eq(properties.id, propertyId),
        eq(properties.organizationId, result.context.organizationId),
      ),
    )
    .limit(1);
  if (!property) {
    return managementJson(request, { message: "Property was not found." }, 404);
  }
  if (["pending_review", "suspended", "archived"].includes(property.status)) {
    return managementJson(
      request,
      { message: `Properties in ${property.status.replaceAll("_", " ")} status cannot be edited.` },
      409,
    );
  }
  if (!isR2StorageConfigured()) {
    return managementJson(request, { message: "Property image storage is not configured." }, 503);
  }

  try {
    const [image] = await getDatabase()
      .select({
        id: propertyImages.id,
        objectKey: propertyImages.objectKey,
      })
      .from(propertyImages)
      .innerJoin(properties, eq(properties.id, propertyImages.propertyId))
      .where(
        and(
          eq(propertyImages.id, imageId),
          eq(propertyImages.propertyId, propertyId),
          eq(properties.organizationId, result.context.organizationId),
        ),
      )
      .limit(1);
    if (!image) {
      return managementJson(request, { message: "Property image was not found." }, 404);
    }

    const remaining = (await loadPropertyImages(propertyId)).filter(
      (item) => item.id !== imageId,
    );
    const db = getDatabase();
    const now = new Date();
    await db.batch([
      db
        .delete(propertyImages)
        .where(
          and(
            eq(propertyImages.id, imageId),
            eq(propertyImages.propertyId, propertyId),
          ),
        ),
      ...remaining.map((item, sortOrder) =>
        db
          .update(propertyImages)
          .set({ sortOrder })
          .where(
            and(
              eq(propertyImages.id, item.id),
              eq(propertyImages.propertyId, propertyId),
            ),
          ),
      ),
      db.insert(organizationAuditEvents).values({
        organizationId: result.context.organizationId,
        actorUserId: result.context.user.id,
        resourceType: "property_image",
        resourceId: imageId,
        action: "deleted",
        details: { propertyId },
        occurredAt: now,
      }),
    ]);

    try {
      await deletePropertyImageObject(image.objectKey);
    } catch (storageError) {
      console.error("Property image was removed from the listing but R2 cleanup failed.", storageError);
      return managementJson(
        request,
        { message: "The image was removed from the property, but storage cleanup failed. Contact support." },
        502,
      );
    }

    return managementJson(request, { items: await loadPropertyImages(propertyId) });
  } catch (error) {
    console.error("Could not delete a property image.", error);
    return managementJson(request, { message: "Could not delete the property image." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
