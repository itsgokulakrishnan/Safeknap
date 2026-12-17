import { z } from "zod";
import {
  PlacesProviderError,
  searchPlaces,
} from "@/lib/places-provider";

const querySchema = z.object({
  input: z.string().trim().min(2).max(150),
  sessionToken: z.string().uuid(),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    input: url.searchParams.get("input"),
    sessionToken: url.searchParams.get("sessionToken"),
  });

  if (!parsed.success) {
    return Response.json(
      { error: "Enter at least two characters to search for a destination." },
      { status: 400 },
    );
  }

  try {
    const suggestions = await searchPlaces(
      parsed.data.input,
      parsed.data.sessionToken,
    );
    return Response.json(
      { suggestions },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof PlacesProviderError) {
      return Response.json({ error: error.message }, { status: error.status });
    }

    console.error("Places autocomplete request failed.", error);
    return Response.json(
      { error: "Destination search is temporarily unavailable. Please try again." },
      { status: 502 },
    );
  }
}
