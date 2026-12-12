"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDatabase } from "@/db";
import { favourites, properties } from "@/db/schema";
import { getAuth, getAuthCapabilities } from "@/lib/auth";

const favouriteFormSchema = z.object({
  propertyId: z.string().uuid(),
  propertySlug: z.string().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

function getFavouriteInput(formData: FormData) {
  const parsed = favouriteFormSchema.safeParse({
    propertyId: formData.get("propertyId"),
    propertySlug: formData.get("propertySlug"),
  });

  if (!parsed.success) {
    throw new Error("The property reference is invalid.");
  }

  return parsed.data;
}

async function requireUserId(propertySlug: string) {
  const returnTo = `/pgs/${propertySlug}`;
  if (!getAuthCapabilities().ready) {
    redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  }

  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  }

  return session.user.id;
}

function revalidateFavouriteViews(propertySlug: string) {
  revalidatePath("/");
  revalidatePath("/pgs");
  revalidatePath(`/pgs/${propertySlug}`);
  revalidatePath("/account");
}

export async function saveFavourite(formData: FormData) {
  const { propertyId, propertySlug } = getFavouriteInput(formData);
  const userId = await requireUserId(propertySlug);
  const database = getDatabase();

  const [property] = await database
    .select({ id: properties.id })
    .from(properties)
    .where(
      and(
        eq(properties.id, propertyId),
        eq(properties.slug, propertySlug),
        eq(properties.status, "published"),
      ),
    )
    .limit(1);

  if (!property) {
    throw new Error("This published PG could not be found.");
  }

  await database
    .insert(favourites)
    .values({ userId, propertyId })
    .onConflictDoNothing();

  revalidateFavouriteViews(propertySlug);
}

export async function removeFavourite(formData: FormData) {
  const { propertyId, propertySlug } = getFavouriteInput(formData);
  const userId = await requireUserId(propertySlug);
  const database = getDatabase();

  const [property] = await database
    .select({ id: properties.id })
    .from(properties)
    .where(and(eq(properties.id, propertyId), eq(properties.slug, propertySlug)))
    .limit(1);

  if (!property) {
    throw new Error("This PG could not be found.");
  }

  await database
    .delete(favourites)
    .where(
      and(
        eq(favourites.userId, userId),
        eq(favourites.propertyId, propertyId),
      ),
    );

  revalidateFavouriteViews(propertySlug);
}
