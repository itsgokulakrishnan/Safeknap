import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { getDatabase } from "@/db";
import { favourites } from "@/db/schema";
import { getAuth, getAuthCapabilities } from "@/lib/auth";

export async function getFavouriteState(propertyIds: string[]) {
  const authReady = getAuthCapabilities().ready;
  if (!authReady) {
    return {
      authReady,
      isAuthenticated: false,
      favouriteIds: new Set<string>(),
    };
  }

  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) {
    return {
      authReady,
      isAuthenticated: false,
      favouriteIds: new Set<string>(),
    };
  }

  const uniquePropertyIds = [...new Set(propertyIds)];
  if (uniquePropertyIds.length === 0) {
    return {
      authReady,
      isAuthenticated: true,
      favouriteIds: new Set<string>(),
    };
  }

  const saved = await getDatabase()
    .select({ propertyId: favourites.propertyId })
    .from(favourites)
    .where(
      and(
        eq(favourites.userId, session.user.id),
        inArray(favourites.propertyId, uniquePropertyIds),
      ),
    );

  return {
    authReady,
    isAuthenticated: true,
    favouriteIds: new Set(saved.map((item) => item.propertyId)),
  };
}
