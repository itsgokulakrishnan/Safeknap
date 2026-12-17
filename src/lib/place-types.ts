export type PlaceSuggestion = {
  placeId: string;
  name: string;
  category: string;
  address: string;
};

export type ResolvedDestination = PlaceSuggestion & {
  latitude: number;
  longitude: number;
  locality: string | null;
  city: string | null;
};
