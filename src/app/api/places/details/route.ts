import { z } from "zod";
import {
  getPlaceDetails,
  PlacesProviderError,
} from "@/lib/places-provider";

const querySchema = z.object({
  placeId: z.string().trim().min(1).max(300),
  sessionToken: z.string().uuid().optional(),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    placeId: url.searchParams.get("placeId"),
    sessionToken: url.searchParams.get("sessionToken") || undefined,
  });

  if (!parsed.success) {
    return Response.json(
      { error: "Choose a valid destination suggestion." },
      { status: 400 },
    );
  }

  try {
    const destination = await getPlaceDetails(
      parsed.data.placeId,
      parsed.data.sessionToken,
    );
    return Response.json(
      { destination },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof PlacesProviderError) {
      return Response.json({ error: error.message }, { status: error.status });
    }

    console.error("Places details request failed.", error);
    return Response.json(
      { error: "Destination details are temporarily unavailable. Please try again." },
      { status: 502 },
    );
  }
}
