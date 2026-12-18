"use server";

import { createHmac, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { and, eq, exists, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import {
  bookingEnquiries,
  beds,
  enquiryRateLimits,
  properties,
  roomCategories,
  rooms,
} from "@/db/schema";
import { getAuth, getAuthCapabilities } from "@/lib/auth";
import { bedAvailableForStayConditions } from "@/lib/properties";

const enquirySchema = z
  .object({
    propertySlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    roomCategoryId: z.string().uuid(),
    customerName: z.string().trim().min(2).max(100),
    customerEmail: z.email().max(254).transform((email) => email.toLowerCase()),
    customerPhone: z
      .string()
      .trim()
      .regex(/^[+\d\s().-]{10,20}$/)
      .transform((phone) => phone.replace(/\D/g, ""))
      .refine((digits) => digits.length === 10 || (digits.length === 12 && digits.startsWith("91")), {
        message: "Enter a valid Indian mobile number.",
      })
      .transform((digits) => (digits.length === 10 ? `+91${digits}` : `+${digits}`)),
    message: z.string().trim().max(1000).optional(),
    moveInDate: z.iso.date().refine(
      (date) => date >= new Date().toISOString().slice(0, 10),
      { message: "Move-in date must be today or later." },
    ),
    expectedMoveOutDate: z.iso.date(),
  })
  .refine(
    ({ moveInDate, expectedMoveOutDate }) =>
      expectedMoveOutDate > moveInDate,
    {
      message: "Move-out date must be after your move-in date.",
      path: ["expectedMoveOutDate"],
    },
  )
  .transform((data) => ({
    ...data,
    stayMonths: calculateStayMonths(data.moveInDate, data.expectedMoveOutDate),
    stayNights: calculateStayNights(data.moveInDate, data.expectedMoveOutDate),
  }))
  .refine((data) => data.stayMonths <= 36, {
    message: "Choose a stay of 36 months or less.",
    path: ["expectedMoveOutDate"],
  });

const availabilityFreshnessMs = 7 * 24 * 60 * 60 * 1000;

function calculateStayMonths(moveInDate: string, moveOutDate: string) {
  const [startYear, startMonth, startDay] = moveInDate.split("-").map(Number);
  const [endYear, endMonth, endDay] = moveOutDate.split("-").map(Number);
  const months = (endYear - startYear) * 12 + endMonth - startMonth;
  return Math.max(1, months + (endDay > startDay ? 1 : 0));
}

function calculateStayNights(moveInDate: string, moveOutDate: string) {
  const start = Date.parse(`${moveInDate}T00:00:00.000Z`);
  const end = Date.parse(`${moveOutDate}T00:00:00.000Z`);
  return Math.round((end - start) / (24 * 60 * 60 * 1000));
}

export type EnquiryFormState = {
  status: "idle" | "error" | "success";
  message: string;
  reference?: string;
  propertyPhone?: string | null;
  propertyEmail?: string | null;
  fieldErrors?: Record<string, string[] | undefined>;
};

function hashRateLimitSubject(secret: string, value: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

async function checkRateLimit(subjectHash: string) {
  const db = getDatabase();
  const now = new Date();
  const windowStartedAt = new Date(now.getTime() - 60 * 60 * 1000);
  const [result] = await db
    .insert(enquiryRateLimits)
    .values({ subjectHash, windowStartedAt: now, attemptCount: 1, updatedAt: now })
    .onConflictDoUpdate({
      target: enquiryRateLimits.subjectHash,
      set: {
        attemptCount: sql`case
          when ${enquiryRateLimits.windowStartedAt} < ${windowStartedAt} then 1
          else ${enquiryRateLimits.attemptCount} + 1
        end`,
        windowStartedAt: sql`case
          when ${enquiryRateLimits.windowStartedAt} < ${windowStartedAt} then ${now}
          else ${enquiryRateLimits.windowStartedAt}
        end`,
        updatedAt: now,
      },
    })
    .returning({ attempts: enquiryRateLimits.attemptCount });

  return (result?.attempts ?? 0) <= 5;
}

export async function submitBookingEnquiry(
  _previousState: EnquiryFormState,
  formData: FormData,
): Promise<EnquiryFormState> {
  if (String(formData.get("website") ?? "").trim()) {
    return {
      status: "error",
      message: "We couldn't accept that request. Please review the form and try again.",
    };
  }

  const parsed = enquirySchema.safeParse({
    propertySlug: formData.get("propertySlug"),
    roomCategoryId: formData.get("roomCategoryId"),
    customerName: formData.get("customerName"),
    customerEmail: formData.get("customerEmail"),
    customerPhone: formData.get("customerPhone"),
    message: formData.get("message") || undefined,
    moveInDate: formData.get("moveInDate"),
    expectedMoveOutDate: formData.get("expectedMoveOutDate"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted details and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const rateLimitSecret = process.env.ENQUIRY_RATE_LIMIT_SECRET;
  if (!rateLimitSecret || !process.env.DATABASE_URL) {
    return {
      status: "error",
      message: "Online enquiries are not configured for this deployment yet.",
    };
  }

  const requestHeaders = await headers();
  const clientIp = requestHeaders.get("x-real-ip")?.trim();
  const rateLimitKeys = [
    hashRateLimitSubject(rateLimitSecret, `email:${parsed.data.customerEmail}`),
    ...(clientIp
      ? [hashRateLimitSubject(rateLimitSecret, `ip:${clientIp}`)]
      : []),
  ];
  const withinRateLimit = await Promise.all(rateLimitKeys.map(checkRateLimit));
  if (withinRateLimit.some((allowed) => !allowed)) {
    return {
      status: "error",
      message: "Too many requests. Please try again in about an hour.",
    };
  }

  const db = getDatabase();
  const [property] = await db
    .select({
      id: properties.id,
      publicPhone: properties.publicPhone,
      publicEmail: properties.publicEmail,
      minimumStayValue: properties.minimumStayValue,
      minimumStayUnit: properties.minimumStayUnit,
    })
    .from(properties)
    .where(and(eq(properties.slug, parsed.data.propertySlug), eq(properties.status, "published")))
    .limit(1);

  if (!property) {
    return {
      status: "error",
      message: "This property is no longer accepting enquiries. Please return to search.",
    };
  }
  const requestedStay = property.minimumStayUnit === "nights"
    ? parsed.data.stayNights
    : parsed.data.stayMonths;
  if (requestedStay < property.minimumStayValue) {
    const unit = property.minimumStayUnit === "nights" ? "night" : "month";
    return {
      status: "error",
      message: `This property requires a minimum stay of ${property.minimumStayValue} ${unit}${property.minimumStayValue === 1 ? "" : "s"}.`,
    };
  }

  const [room] = await db
    .select({
      id: roomCategories.id,
      name: roomCategories.name,
      monthlyRentPaise: roomCategories.monthlyRentPaise,
    })
    .from(roomCategories)
    .where(
      and(
        eq(roomCategories.id, parsed.data.roomCategoryId),
        eq(roomCategories.propertyId, property.id),
        eq(roomCategories.published, true),
        gte(
          roomCategories.availabilityVerifiedAt,
          new Date(Date.now() - availabilityFreshnessMs),
        ),
        exists(
          db
            .select({ id: beds.id })
            .from(beds)
            .innerJoin(rooms, eq(rooms.id, beds.roomId))
            .where(
              and(
                eq(rooms.roomCategoryId, roomCategories.id),
                eq(rooms.status, "active"),
                ...bedAvailableForStayConditions(
                  db,
                  parsed.data.moveInDate,
                  parsed.data.expectedMoveOutDate,
                ),
              ),
            ),
        ),
      ),
    )
    .limit(1);

  if (!room) {
    return {
      status: "error",
      message: "That room option is no longer available. Reload the property and choose another.",
    };
  }

  let userId: string | null = null;
  if (getAuthCapabilities().ready) {
    const session = await getAuth().api.getSession({ headers: requestHeaders });
    if (
      session &&
      ((session.user.emailVerified &&
        session.user.email.toLowerCase() === parsed.data.customerEmail) ||
        (session.user.phoneNumberVerified &&
          session.user.phoneNumber === parsed.data.customerPhone))
    ) {
      userId = session.user.id;
    }
  }

  const reference = `OOR-${randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
  await db.insert(bookingEnquiries).values({
    reference,
    propertyId: property.id,
    roomCategoryId: room.id,
    userId,
    customerName: parsed.data.customerName,
    customerEmail: parsed.data.customerEmail,
    customerPhone: parsed.data.customerPhone,
    message: parsed.data.message || null,
    moveInDate: parsed.data.moveInDate,
    expectedMoveOutDate: parsed.data.expectedMoveOutDate,
    stayMonths: parsed.data.stayMonths,
    requestedRoomName: room.name,
    requestedMonthlyRentPaise: room.monthlyRentPaise,
  });

  return {
    status: "success",
    reference,
    propertyPhone: property.publicPhone,
    propertyEmail: property.publicEmail,
    message:
      "Your enquiry has been recorded. This is not a confirmed booking, and the property is not notified automatically yet. Use the published contact details below to follow up directly.",
  };
}
