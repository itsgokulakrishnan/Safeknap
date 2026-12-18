import { and, count, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  amenities,
  beds,
  organizationAuditEvents,
  properties,
  propertyAmenities,
  propertyImages,
  propertyLocations,
  roomCategories,
  rooms,
} from "@/db/schema";
import {
  getOrganizationContext,
  hasManagementPermission,
  hasPropertyAccess,
  managementJson,
  managementOptions,
} from "@/lib/management-api";
import {
  ensureAmenityIds,
  ensureLocationAndAmenities,
  mapFoodPlan,
  mapGenderPreference,
  mapType,
  propertyDraftInputSchema,
  propertyInputSchema,
  splitLines,
} from "@/lib/management-property-input";
import { loadPropertyImages } from "@/lib/r2-storage";

const actionSchema = z.object({
  action: z.enum([
    "submit_for_review",
    "withdraw_review",
    "publish",
    "unpublish",
    "archive",
  ]),
}).strict();
type PropertyAction = z.infer<typeof actionSchema>["action"];
type PropertyStatus = typeof properties.$inferSelect.status;

function displayType(
  type: typeof properties.$inferSelect.accommodationType,
  gender: typeof properties.$inferSelect.genderPreference,
) {
  if (type === "co_living") return "Co-living";
  if (type === "hostel") return "Hostel";
  if (type === "serviced_apartment") return "Serviced Apartment";
  if (type === "guest_house") return "Guest House";
  if (gender === "men_only") return "Boys PG";
  if (gender === "women_only") return "Girls PG";
  return "Co-living";
}

function toManagementProperty(row: {
  id: string;
  slug: string;
  name: string;
  type: typeof properties.$inferSelect.accommodationType;
  genderPreference: typeof properties.$inferSelect.genderPreference;
  publicationStatus: typeof properties.$inferSelect.status;
  address: string | null;
  addressLine2: string | null;
  landmark: string | null;
  locality: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  phone: string | null;
  email: string | null;
  description: string;
  shortDescription: string;
  cancellationPolicy: string;
  rejectionReason: string | null;
  foodPlan: typeof properties.$inferSelect.foodPlan;
  foodDetails: string;
  checkInTime: string | null;
  checkInUntil: string | null;
  checkOutTime: string | null;
  minimumStayValue: number;
  minimumStayUnit: typeof properties.$inferSelect.minimumStayUnit;
  latitude: number | null;
  longitude: number | null;
  facilities: string;
  rules: string[];
  createdAt: Date;
  rooms: number;
  beds: number;
  occupiedBeds: number;
  amenities: string[];
  images: Awaited<ReturnType<typeof loadPropertyImages>>;
}) {
  return {
    ...row,
    type: displayType(row.type, row.genderPreference),
    status: row.publicationStatus === "published" ? "Active" : "Inactive",
    foodAvailability:
      row.foodDetails ||
      (row.foodPlan === "not_available"
        ? "No food"
        : row.foodPlan === "available_at_extra_cost"
          ? "Meals available at extra cost"
          : "Meals included"),
    rules: row.rules.join("\n"),
    checkInTime: row.checkInTime?.slice(0, 5) ?? "",
    checkInUntil: row.checkInUntil?.slice(0, 5) ?? "",
    checkOutTime: row.checkOutTime?.slice(0, 5) ?? "",
    phone: row.phone ?? "",
    email: row.email ?? "",
    address: row.address ?? "",
    addressLine2: row.addressLine2 ?? "",
    landmark: row.landmark ?? "",
    locality: row.locality ?? "",
    city: row.city ?? "",
    state: row.state ?? "",
    pincode: row.pincode ?? "",
  };
}

async function loadProperty(organizationId: string, propertyId: string) {
  const db = getDatabase();
  const [row] = await db
    .select({
      id: properties.id,
      slug: properties.slug,
      name: properties.name,
      type: properties.accommodationType,
      genderPreference: properties.genderPreference,
      publicationStatus: properties.status,
      address: propertyLocations.addressLine1,
      addressLine2: propertyLocations.addressLine2,
      landmark: propertyLocations.landmark,
      locality: propertyLocations.locality,
      city: propertyLocations.city,
      state: propertyLocations.state,
      pincode: propertyLocations.postalCode,
      phone: properties.publicPhone,
      email: properties.publicEmail,
      description: properties.description,
      shortDescription: properties.shortDescription,
      cancellationPolicy: properties.cancellationPolicy,
      rejectionReason: properties.rejectionReason,
      foodPlan: properties.foodPlan,
      foodDetails: properties.foodDetails,
      checkInTime: properties.checkInFrom,
      checkInUntil: properties.checkInUntil,
      checkOutTime: properties.checkOutTime,
      minimumStayValue: properties.minimumStayValue,
      minimumStayUnit: properties.minimumStayUnit,
      latitude: propertyLocations.latitude,
      longitude: propertyLocations.longitude,
      facilities: properties.additionalFacilities,
      rules: properties.houseRules,
      createdAt: properties.createdAt,
      rooms: sql<number>`(
        select count(*)::int from ${rooms}
        where ${rooms.propertyId} = ${properties.id}
          and ${rooms.status} = 'active'
      )`,
      beds: sql<number>`(
        select count(*)::int from ${beds}
        inner join ${rooms} on ${rooms.id} = ${beds.roomId}
        where ${rooms.propertyId} = ${properties.id}
          and ${rooms.status} = 'active'
      )`,
      occupiedBeds: sql<number>`(
        select count(*)::int from ${beds}
        inner join ${rooms} on ${rooms.id} = ${beds.roomId}
        where ${rooms.propertyId} = ${properties.id}
          and ${rooms.status} = 'active'
          and ${beds.status} = 'occupied'
      )`,
    })
    .from(properties)
    .leftJoin(propertyLocations, eq(propertyLocations.propertyId, properties.id))
    .where(
      and(
        eq(properties.id, propertyId),
        eq(properties.organizationId, organizationId),
      ),
    )
    .limit(1);

  if (!row) return null;

  const [amenityRows, images] = await Promise.all([
    db
      .select({ name: amenities.name })
      .from(propertyAmenities)
      .innerJoin(amenities, eq(amenities.id, propertyAmenities.amenityId))
      .where(eq(propertyAmenities.propertyId, propertyId)),
    loadPropertyImages(propertyId),
  ]);

  return toManagementProperty({
    ...row,
    amenities: amenityRows.map((item) => item.name),
    images,
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ propertyId: string }> },
) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  try {
    if (!(await hasManagementPermission(result.context, "properties", "View"))) {
      return managementJson(request, { message: "Property view permission is required." }, 403);
    }

    const { propertyId } = await params;
    if (!(await hasPropertyAccess(result.context, propertyId))) {
      return managementJson(request, { message: "Property access is denied." }, 404);
    }

    const property = await loadProperty(result.context.organizationId, propertyId);
    if (!property) {
      return managementJson(request, { message: "Property was not found." }, 404);
    }
    return managementJson(request, { property });
  } catch (error) {
    console.error("Could not load management property.", error);
    return managementJson(request, { message: "Could not load the property." }, 500);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ propertyId: string }> },
) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  const { propertyId } = await params;
  if (!(await hasPropertyAccess(result.context, propertyId))) {
    return managementJson(request, { message: "Property access is denied." }, 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return managementJson(request, { message: "Request body must be valid JSON." }, 400);
  }

  const action = actionSchema.safeParse(body);
  if (action.success) {
    const operation = action.data.action;
    const permission = operation === "archive" ? "Delete" : "Edit";
    if (!(await hasManagementPermission(result.context, "properties", permission))) {
      return managementJson(
        request,
        { message: `Property ${permission.toLowerCase()} permission is required.` },
        403,
      );
    }

    try {
      const db = getDatabase();
      const [current] = await db
        .select({
          status: properties.status,
          name: properties.name,
          shortDescription: properties.shortDescription,
          description: properties.description,
          publicPhone: properties.publicPhone,
          publicEmail: properties.publicEmail,
          cancellationPolicy: properties.cancellationPolicy,
          address: propertyLocations.addressLine1,
          locality: propertyLocations.locality,
          city: propertyLocations.city,
          state: propertyLocations.state,
          pincode: propertyLocations.postalCode,
        })
        .from(properties)
        .leftJoin(propertyLocations, eq(propertyLocations.propertyId, properties.id))
        .where(
          and(
            eq(properties.id, propertyId),
            eq(properties.organizationId, result.context.organizationId),
          ),
        )
        .limit(1);

      if (!current) {
        return managementJson(request, { message: "Property was not found." }, 404);
      }

      const transitions: Record<
        PropertyAction,
        { to: PropertyStatus; from: readonly PropertyStatus[]; audit: string }
      > = {
        submit_for_review: {
          to: "pending_review",
          from: ["draft", "rejected"],
          audit: current.status === "rejected" ? "resubmitted_for_review" : "submitted_for_review",
        },
        withdraw_review: {
          to: "draft",
          from: ["pending_review"],
          audit: "review_withdrawn",
        },
        publish: {
          to: "published",
          from: ["approved", "unpublished"],
          audit: "published",
        },
        unpublish: {
          to: "unpublished",
          from: ["published"],
          audit: "unpublish_requested",
        },
        archive: {
          to: "archived",
          from: ["draft", "pending_review", "approved", "rejected", "published", "unpublished", "suspended"],
          audit: "archived",
        },
      } as const;
      const transition = transitions[operation];

      if (!transition.from.includes(current.status)) {
        return managementJson(
          request,
          {
            message: `A property in ${current.status.replaceAll("_", " ")} status cannot ${operation.replaceAll("_", " ")}.`,
          },
          409,
        );
      }

      if (operation === "submit_for_review" || operation === "publish") {
        if (
          !current.name.trim() ||
          current.shortDescription.trim().length < 20 ||
          current.description.trim().length < 30 ||
          !current.publicPhone ||
          !current.publicEmail ||
          !current.cancellationPolicy.trim() ||
          !current.address?.trim() ||
          !current.locality?.trim() ||
          !current.city?.trim() ||
          !current.state?.trim() ||
          !current.pincode?.trim()
        ) {
          return managementJson(
            request,
            { message: "Complete the required listing details before review or publishing." },
            409,
          );
        }

        const [categoryCount] = await db
          .select({ total: count() })
          .from(roomCategories)
          .where(
            and(
              eq(roomCategories.propertyId, propertyId),
              eq(roomCategories.published, true),
            ),
          );
        const [imageCount] = await db
          .select({ total: count() })
          .from(propertyImages)
          .where(eq(propertyImages.propertyId, propertyId));
        if ((categoryCount?.total ?? 0) === 0 || (imageCount?.total ?? 0) === 0) {
          return managementJson(
            request,
            {
              message: "A property photo and at least one priced room category are required for review and publishing.",
            },
            409,
          );
        }
      }

      const updated = await db.execute(sql`
        with prior as (
          select status
          from properties
          where id = ${propertyId}::uuid
            and organization_id = ${result.context.organizationId}::uuid
        ),
        changed as (
          update properties as p
          set status = ${transition.to}::property_status,
              rejection_reason = case
                when ${operation === "submit_for_review"} then null
                else p.rejection_reason
              end,
              published_at = case
                when ${operation === "publish"} then now()
                else p.published_at
              end,
              updated_at = now()
          from prior
          where p.id = ${propertyId}::uuid
            and p.organization_id = ${result.context.organizationId}::uuid
            and p.status = prior.status
            and prior.status in (${sql.join(
              transition.from.map((status) => sql`${status}::property_status`),
              sql`, `,
            )})
          returning prior.status as previous_status, p.status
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
          ${result.context.organizationId}::uuid,
          ${result.context.user.id},
          'property',
          ${propertyId},
          ${transition.audit},
          jsonb_build_object('previousStatus', changed.previous_status, 'status', changed.status)
        from changed
        returning id
      `);

      if (updated.rows.length === 0) {
        return managementJson(
          request,
          { message: "The property status changed. Reload the property and try again." },
          409,
        );
      }

      const property = await loadProperty(result.context.organizationId, propertyId);
      return property
        ? managementJson(request, { property })
        : managementJson(request, { message: "Could not reload the property." }, 500);
    } catch (error) {
      console.error("Could not update property publication status.", error);
      return managementJson(request, { message: "Could not update property status." }, 500);
    }
  }

  if (!(await hasManagementPermission(result.context, "properties", "Edit"))) {
    return managementJson(request, { message: "Property edit permission is required." }, 403);
  }

  try {
    const db = getDatabase();
    const [existing] = await db
      .select({ id: properties.id, status: properties.status })
      .from(properties)
      .where(
        and(
          eq(properties.id, propertyId),
          eq(properties.organizationId, result.context.organizationId),
        ),
      )
      .limit(1);
    if (!existing) {
      return managementJson(request, { message: "Property was not found." }, 404);
    }
    if (["pending_review", "suspended", "archived"].includes(existing.status)) {
      return managementJson(
        request,
        { message: `Properties in ${existing.status.replaceAll("_", " ")} status cannot be edited.` },
        409,
      );
    }

    const parsed = existing.status === "draft"
      ? propertyDraftInputSchema.safeParse(body)
      : propertyInputSchema.safeParse(body);
    if (!parsed.success) {
      return managementJson(
        request,
        { message: "Check the property details.", issues: parsed.error.issues },
        400,
      );
    }

    const genderPreference = mapGenderPreference(
      parsed.data.type,
      parsed.data.genderPreference,
    );
    if (!genderPreference) {
      return managementJson(
        request,
        { message: "Choose an audience preference for this accommodation type." },
        400,
      );
    }

    const hasCompleteLocation = Boolean(
      parsed.data.address &&
      parsed.data.locality &&
      parsed.data.city &&
      parsed.data.state &&
      parsed.data.pincode,
    );
    const { localityId, amenityIds } = hasCompleteLocation
      ? await ensureLocationAndAmenities(parsed.data)
      : {
          localityId: null,
          amenityIds: await ensureAmenityIds(parsed.data.amenities),
        };
    const now = new Date();
    const updateProperty = db
      .update(properties)
      .set({
        name: parsed.data.name,
        shortDescription:
          parsed.data.shortDescription || parsed.data.description.slice(0, 240),
        description: parsed.data.description,
        accommodationType: mapType(parsed.data.type),
        genderPreference,
        foodPlan: mapFoodPlan(parsed.data.foodAvailability),
        foodDetails: parsed.data.foodAvailability,
        checkInFrom: parsed.data.checkInTime,
        checkInUntil: parsed.data.checkInUntil,
        checkOutTime: parsed.data.checkOutTime,
        cancellationPolicy: parsed.data.cancellationPolicy ?? "",
        additionalFacilities: parsed.data.facilities,
        houseRules: splitLines(parsed.data.rules),
        publicEmail: parsed.data.email || null,
        publicPhone: parsed.data.phone || null,
        minimumStayMonths: parsed.data.minimumStayUnit === "months"
          ? parsed.data.minimumStayValue
          : 1,
        minimumStayValue: parsed.data.minimumStayValue,
        minimumStayUnit: parsed.data.minimumStayUnit,
        updatedAt: now,
      })
      .where(
        and(
          eq(properties.id, propertyId),
          eq(properties.organizationId, result.context.organizationId),
          eq(properties.status, existing.status),
        ),
      );
    const updateLocation = localityId
      ? db
          .insert(propertyLocations)
          .values({
        propertyId,
        addressLine1: parsed.data.address,
        addressLine2: parsed.data.addressLine2 || null,
        landmark: parsed.data.landmark || null,
        locality: parsed.data.locality,
        city: parsed.data.city,
        state: parsed.data.state,
        localityId,
        postalCode: parsed.data.pincode,
        latitude: parsed.data.latitude ?? null,
        longitude: parsed.data.longitude ?? null,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: propertyLocations.propertyId,
        set: {
          addressLine1: parsed.data.address,
          addressLine2: parsed.data.addressLine2 || null,
          landmark: parsed.data.landmark || null,
          locality: parsed.data.locality,
          city: parsed.data.city,
          state: parsed.data.state,
          localityId,
          postalCode: parsed.data.pincode,
          latitude: parsed.data.latitude ?? null,
          longitude: parsed.data.longitude ?? null,
          updatedAt: now,
        },
      })
      : db
          .delete(propertyLocations)
          .where(eq(propertyLocations.propertyId, propertyId));
    const removeAmenities = db
      .delete(propertyAmenities)
      .where(eq(propertyAmenities.propertyId, propertyId));
    const audit = db.insert(organizationAuditEvents).values({
      organizationId: result.context.organizationId,
      actorUserId: result.context.user.id,
      resourceType: "property",
      resourceId: propertyId,
      action: "updated",
      details: { status: existing.status },
    });

    if (amenityIds.length > 0) {
      await db.batch([
        updateProperty,
        updateLocation,
        removeAmenities,
        db.insert(propertyAmenities).values(
          amenityIds.map((amenityId) => ({ propertyId, amenityId })),
        ),
        audit,
      ]);
    } else {
      await db.batch([updateProperty, updateLocation, removeAmenities, audit]);
    }

    const property = await loadProperty(result.context.organizationId, propertyId);
    return property
      ? managementJson(request, { property })
      : managementJson(request, { message: "The property was saved, but could not be reloaded." }, 500);
  } catch (error) {
    console.error("Could not update management property.", error);
    return managementJson(request, { message: "Could not update the property." }, 500);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ propertyId: string }> },
) {
  const result = await getOrganizationContext(request);
  if ("response" in result) return result.response;

  const { propertyId } = await params;
  if (!(await hasPropertyAccess(result.context, propertyId))) {
    return managementJson(request, { message: "Property access is denied." }, 404);
  }
  if (!(await hasManagementPermission(result.context, "properties", "Delete"))) {
    return managementJson(request, { message: "Property deletion permission is required." }, 403);
  }

  try {
    const [property] = await getDatabase()
      .select({ id: properties.id, status: properties.status })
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

    if (property.status === "archived") {
      return managementJson(request, { message: "This property is already archived." }, 409);
    }

    const archived = await getDatabase().execute(sql`
      with prior as (
        select status
        from properties
        where id = ${propertyId}::uuid
          and organization_id = ${result.context.organizationId}::uuid
      ),
      changed as (
        update properties as p
        set status = 'archived'::property_status, updated_at = now()
        from prior
        where p.id = ${propertyId}::uuid
          and p.organization_id = ${result.context.organizationId}::uuid
          and p.status = prior.status
          and prior.status <> 'archived'
        returning prior.status as previous_status, p.status
      )
      insert into organization_audit_events (
        organization_id, actor_user_id, resource_type, resource_id, action, details
      )
      select
        ${result.context.organizationId}::uuid,
        ${result.context.user.id},
        'property',
        ${propertyId},
        'archived',
        jsonb_build_object('previousStatus', changed.previous_status, 'status', changed.status)
      from changed
      returning resource_id
    `);
    if (archived.rows.length === 0) {
      return managementJson(request, { message: "The property status changed. Reload and try again." }, 409);
    }

    const archivedProperty = await loadProperty(result.context.organizationId, propertyId);
    return archivedProperty
      ? managementJson(request, { property: archivedProperty })
      : managementJson(request, { message: "Could not reload the archived property." }, 500);
  } catch (error) {
    console.error("Could not archive management property.", error);
    return managementJson(request, { message: "Could not archive the property." }, 500);
  }
}

export function OPTIONS(request: Request) {
  return managementOptions(request);
}
