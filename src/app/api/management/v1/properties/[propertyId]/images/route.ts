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
  identifyImageType,
  isR2StorageConfigured,
  loadPropertyImages,
  MAX_PROPERTY_IMAGE_BYTES,
  MAX_PROPERTY_IMAGES,
  uploadPropertyImageObject,
  deletePropertyImageObject,
} from "@/lib/r2-storage";

type RouteContext = { params: Promise<{ propertyId: string }> };

async function getAuthorizedProperty(
  request: Request,
  propertyId: string,
  action: "View" | "Edit",
) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result;

  if (!(await hasManagementPermission(result.context, "properties", action))) {
    return {
      response: managementJson(request, { message: `Property ${action.toLowerCase()} permission is required.` }, 403),
    };
  }
  if (!(await hasPropertyAccess(result.context, propertyId))) {
    return { response: managementJson(request, { message: "Property access is denied." }, 404) };
  }

  const [property] = await getDatabase()
    .select({ id: properties.id, name: properties.name, status: properties.status })
    .from(properties)
    .where(
      and(
        eq(properties.id, propertyId),
        eq(properties.organizationId, result.context.organizationId),
      ),
    )
    .limit(1);
  if (!property) {
    return { response: managementJson(request, { message: "Property was not found." }, 404) };
  }
  if (
    action === "Edit" &&
    ["pending_review", "suspended", "archived"].includes(property.status)
  ) {
    return {
      response: managementJson(
        request,
        { message: `Properties in ${property.status.replaceAll("_", " ")} status cannot be edited.` },
        409,
      ),
    };
  }

  return { context: result.context, property };
}

export async function GET(request: Request, { params }: RouteContext) {
  const { propertyId } = await params;
  if (!z.string().uuid().safeParse(propertyId).success) {
    return managementJson(request, { message: "Property ID is invalid." }, 400);
  }
  const result = await getAuthorizedProperty(request, propertyId, "View");
  if ("response" in result) return result.response;

  try {
    return managementJson(request, {
      items: await loadPropertyImages(propertyId),
      uploadsEnabled: isR2StorageConfigured(),
    });
  } catch (error) {
    console.error("Could not load property images.", error);
    return managementJson(request, { message: "Could not load property images." }, 500);
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  const { propertyId } = await params;
  if (!z.string().uuid().safeParse(propertyId).success) {
    return managementJson(request, { message: "Property ID is invalid." }, 400);
  }
  const result = await getAuthorizedProperty(request, propertyId, "Edit");
  if ("response" in result) return result.response;
  if (!isR2StorageConfigured()) {
    return managementJson(request, { message: "Property image storage is not configured." }, 503);
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_PROPERTY_IMAGE_BYTES + 128 * 1024) {
    return managementJson(request, { message: "Property images must be 8 MB or smaller." }, 413);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return managementJson(request, { message: "Upload a valid image file." }, 400);
  }
  const files = formData.getAll("file");
  if (files.length !== 1 || typeof files[0] === "string" || !(files[0] instanceof File)) {
    return managementJson(request, { message: "Upload exactly one image file at a time." }, 400);
  }
  const file = files[0];
  if (file.size < 1 || file.size > MAX_PROPERTY_IMAGE_BYTES) {
    return managementJson(request, { message: "Property images must be between 1 byte and 8 MB." }, 413);
  }

  const altTextValue = formData.get("altText");
  const parsedAltText = z.string().trim().max(160).optional().safeParse(
    typeof altTextValue === "string" ? altTextValue : undefined,
  );
  if (!parsedAltText.success) {
    return managementJson(request, { message: "Image description must be 160 characters or fewer." }, 400);
  }

  try {
    const images = await loadPropertyImages(propertyId);
    if (images.length >= MAX_PROPERTY_IMAGES) {
      return managementJson(request, { message: `A property can have at most ${MAX_PROPERTY_IMAGES} images.` }, 409);
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const imageType = identifyImageType(bytes);
    if (!imageType || imageType.mimeType !== file.type) {
      return managementJson(request, { message: "Choose a valid JPEG, PNG, or WebP image." }, 415);
    }

    const uploaded = await uploadPropertyImageObject(propertyId, bytes, imageType.mimeType);
    const imageId = crypto.randomUUID();
    const lastImage = images.at(-1);
    const now = new Date();
    const db = getDatabase();

    try {
      const imageInsert = db.insert(propertyImages).values({
          id: imageId,
          propertyId,
          objectKey: uploaded.objectKey,
          publicUrl: uploaded.publicUrl,
          altText: parsedAltText.data || `${result.property.name} photo`,
          sortOrder: lastImage ? lastImage.sortOrder + 1 : 0,
          isCover: false,
          createdAt: now,
        });
      const auditInsert = db.insert(organizationAuditEvents).values({
          organizationId: result.context.organizationId,
          actorUserId: result.context.user.id,
          resourceType: "property_image",
          resourceId: imageId,
          action: "uploaded",
          details: { propertyId, mimeType: imageType.mimeType, byteLength: bytes.byteLength },
        });
      await db.batch([imageInsert, auditInsert]);
    } catch (databaseError) {
      try {
        await deletePropertyImageObject(uploaded.objectKey);
      } catch (cleanupError) {
        console.error("Could not clean up an unrecorded property image.", cleanupError);
      }
      throw databaseError;
    }

    return managementJson(request, { items: await loadPropertyImages(propertyId) }, 201);
  } catch (error) {
    console.error("Could not upload a property image.", error);
    return managementJson(request, { message: "Could not upload the property image." }, 500);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { propertyId } = await params;
  if (!z.string().uuid().safeParse(propertyId).success) {
    return managementJson(request, { message: "Property ID is invalid." }, 400);
  }
  const result = await getAuthorizedProperty(request, propertyId, "Edit");
  if ("response" in result) return result.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return managementJson(request, { message: "Request body must be valid JSON." }, 400);
  }
  const parsed = z.object({
    imageIds: z.array(z.string().uuid()).max(MAX_PROPERTY_IMAGES),
    coverImageId: z.string().uuid().optional(),
  }).strict().safeParse(body);
  if (!parsed.success || new Set(parsed.data?.imageIds).size !== parsed.data?.imageIds.length) {
    return managementJson(request, { message: "Choose a valid image order." }, 400);
  }

  try {
    const images = await loadPropertyImages(propertyId);
    if (
      images.length !== parsed.data.imageIds.length ||
      images.some((image) => !parsed.data.imageIds.includes(image.id))
    ) {
      return managementJson(request, { message: "The image list changed. Reload and try again." }, 409);
    }
    if (
      parsed.data.coverImageId &&
      !parsed.data.imageIds.includes(parsed.data.coverImageId)
    ) {
      return managementJson(request, { message: "Choose an image from this property as the cover." }, 400);
    }

    const db = getDatabase();
    const imageUpdates = parsed.data.imageIds.map((id, sortOrder) =>
      db
        .update(propertyImages)
        .set(
          parsed.data.coverImageId
            ? {
                sortOrder,
                isCover: id === parsed.data.coverImageId,
              }
            : { sortOrder },
        )
        .where(and(eq(propertyImages.id, id), eq(propertyImages.propertyId, propertyId))),
    );
    const auditInsert = db.insert(organizationAuditEvents).values({
      organizationId: result.context.organizationId,
      actorUserId: result.context.user.id,
      resourceType: "property",
      resourceId: propertyId,
      action: parsed.data.coverImageId
        ? "cover_image_changed"
        : "images_reordered",
      details: {
        imageCount: parsed.data.imageIds.length,
        ...(parsed.data.coverImageId
          ? { coverImageId: parsed.data.coverImageId }
          : {}),
      },
    });
    if (parsed.data.coverImageId) {
      const unsetCover = db
        .update(propertyImages)
        .set({ isCover: false })
        .where(and(eq(propertyImages.propertyId, propertyId), eq(propertyImages.isCover, true)));
      await db.batch([unsetCover, ...imageUpdates, auditInsert]);
    } else {
      await db.batch([auditInsert, ...imageUpdates]);
    }

    return managementJson(request, { items: await loadPropertyImages(propertyId) });
  } catch (error) {
    console.error("Could not reorder property images.", error);
    return managementJson(request, { message: "Could not reorder property images." }, 500);
  }
}

export async function OPTIONS(request: Request) {
  return managementOptions(request);
}
