import "server-only";
import type {
  PlaceSuggestion,
  ResolvedDestination,
} from "@/lib/place-types";

type PlacesErrorStatus = 404 | 429 | 502 | 503;

export class PlacesProviderError extends Error {
  constructor(
    message: string,
    readonly status: PlacesErrorStatus,
  ) {
    super(message);
    this.name = "PlacesProviderError";
  }
}

type GooglePlacePrediction = {
  placeId?: string;
  types?: string[];
  text?: { text?: string };
  structuredFormat?: {
    mainText?: { text?: string };
    secondaryText?: { text?: string };
  };
};

type GoogleAutocompleteResponse = {
  suggestions?: Array<{
    placePrediction?: GooglePlacePrediction;
  }>;
};

type GooglePlaceDetailsResponse = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: {
    latitude?: number;
    longitude?: number;
  };
  primaryType?: string;
  types?: string[];
  addressComponents?: Array<{
    longText?: string;
    types?: string[];
  }>;
};

const categoryLabels: Record<string, string> = {
  airport: "Airport",
  bus_station: "Bus terminal",
  college: "College",
  corporate_office: "Company office",
  hospital: "Hospital",
  medical_center: "Medical centre",
  metro_station: "Metro station",
  point_of_interest: "Place",
  railway_station: "Railway station",
  restaurant: "Restaurant",
  school: "School",
  shopping_mall: "Shopping mall",
  subway_station: "Metro station",
  train_station: "Railway station",
  university: "University",
};

function getApiKey() {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    throw new PlacesProviderError(
      "Destination search is not configured yet. You can still search by locality.",
      503,
    );
  }
  return apiKey;
}

function getCategory(primaryType?: string, types: string[] = []) {
  const type =
    primaryType ??
    types.find((candidate) => categoryLabels[candidate]) ??
    types.find(
      (candidate) =>
        candidate !== "establishment" && candidate !== "point_of_interest",
    );
  if (!type) return "Place";
  if (categoryLabels[type]) return categoryLabels[type];
  return type
    .split("_")
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");
}

async function placesRequest<T>(
  url: string,
  apiKey: string,
  fieldMask: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": fieldMask,
        ...init?.headers,
      },
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new PlacesProviderError(
      "Destination search is temporarily unavailable. Please try again.",
      502,
    );
  }

  if (!response.ok) {
    throw new PlacesProviderError(
      response.status === 404
        ? "That destination could not be found. Choose another suggestion."
        : response.status === 429
          ? "Destination search is busy. Please try again shortly."
          : "Destination search is temporarily unavailable. Please try again.",
      response.status === 404
        ? 404
        : response.status === 429
          ? 429
          : 502,
    );
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new PlacesProviderError(
      "Destination search returned an invalid response. Please try again.",
      502,
    );
  }
}

export async function searchPlaces(
  input: string,
  sessionToken: string,
): Promise<PlaceSuggestion[]> {
  const apiKey = getApiKey();
  const response = await placesRequest<GoogleAutocompleteResponse>(
    "https://places.googleapis.com/v1/places:autocomplete",
    apiKey,
    [
      "suggestions.placePrediction.placeId",
      "suggestions.placePrediction.types",
      "suggestions.placePrediction.text",
      "suggestions.placePrediction.structuredFormat",
    ].join(","),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input,
        sessionToken,
        includeQueryPredictions: false,
        languageCode: "en",
      }),
    },
  );

  const seenPlaceIds = new Set<string>();
  return (response.suggestions ?? [])
    .flatMap((suggestion) => {
      const prediction = suggestion.placePrediction;
      const placeId = prediction?.placeId;
      const name =
        prediction?.structuredFormat?.mainText?.text ??
        prediction?.text?.text;
      if (!placeId || !name || seenPlaceIds.has(placeId)) return [];
      seenPlaceIds.add(placeId);

      const address =
        prediction.structuredFormat?.secondaryText?.text ??
        prediction.text?.text ??
        "";

      return [
        {
          placeId,
          name,
          category: getCategory(undefined, prediction.types),
          address,
        },
      ];
    })
    .slice(0, 6);
}

export async function getPlaceDetails(
  placeId: string,
  sessionToken?: string,
): Promise<ResolvedDestination> {
  const apiKey = getApiKey();
  const query = new URLSearchParams({ languageCode: "en" });
  if (sessionToken) query.set("sessionToken", sessionToken);

  const response = await placesRequest<GooglePlaceDetailsResponse>(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?${query}`,
    apiKey,
    [
      "id",
      "displayName",
      "formattedAddress",
      "location",
      "primaryType",
      "types",
      "addressComponents",
    ].join(","),
  );

  const latitude = response.location?.latitude;
  const longitude = response.location?.longitude;
  if (
    !response.id ||
    !response.displayName?.text ||
    !response.formattedAddress ||
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new PlacesProviderError(
      "We could not verify the destination location. Please choose another suggestion.",
      502,
    );
  }

  const addressComponents = response.addressComponents ?? [];
  const component = (...types: string[]) =>
    addressComponents.find((item) =>
      types.some((type) => item.types?.includes(type)),
    )?.longText ?? null;

  return {
    placeId: response.id,
    name: response.displayName.text,
    category: getCategory(response.primaryType, response.types),
    address: response.formattedAddress,
    latitude,
    longitude,
    locality: component("sublocality_level_1", "sublocality", "neighborhood"),
    city: component(
      "locality",
      "postal_town",
      "administrative_area_level_2",
    ),
  };
}
