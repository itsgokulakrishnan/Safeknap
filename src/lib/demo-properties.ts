import "server-only";
import type { ListingFilters } from "@/lib/listing-filters";

type DemoRoom = {
  id: string;
  name: string;
  occupancy: NonNullable<ListingFilters["occupancy"]>;
  furnishing: "furnished" | "semi_furnished" | "unfurnished";
  airConditioned: boolean;
  attachedBathroom: boolean;
  monthlyRentPaise: number;
  securityDepositPaise: number;
  availability: "unknown";
  availableFrom: null;
  availabilityVerifiedAt: null;
};

type DemoProperty = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  genderPreference: "men_only" | "women_only" | "co_living";
  foodPlan: "included" | "available_at_extra_cost" | "not_available";
  checkInFrom: string;
  checkInUntil: string;
  cancellationPolicy: string;
  houseRules: string[];
  representativeName: null;
  publicEmail: null;
  publicPhone: null;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  locality: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: null;
  longitude: null;
  audiences: Array<"student" | "working_professional">;
  rooms: DemoRoom[];
  images: Array<{
    id: string;
    url: string;
    alt: string;
    sortOrder: number;
    roomCategoryId: null;
  }>;
  amenities: Array<{ slug: string; name: string; category: string }>;
  isDemo: true;
};

const demoPhotoAlt =
  "Illustrative interior photograph, not a photograph of this fictional sample PG";

export const demoProperties = [
  {
    id: "demo-property-aster-house",
    slug: "aster-house-coliving-koramangala",
    name: "Aster House Co-Living",
    shortDescription:
      "A fictional co-living home with furnished rooms and shared spaces for a preview of the Safeknap experience.",
    description:
      "Aster House is a fictional example created to demonstrate how a detailed PG profile can look. The sample description includes furnished rooms, a shared lounge, a quiet study corner and a common dining space. None of these facilities or terms have been verified at a real property.\n\nThe illustrative meal plan is described as breakfast and dinner on weekdays, with drinking water in the common kitchen. Please treat the description, photographs and every listed amount as sample content only.",
    genderPreference: "co_living",
    foodPlan: "included",
    checkInFrom: "13:00",
    checkInUntil: "20:00",
    cancellationPolicy:
      "Illustrative policy only. This fictional listing accepts no bookings or payments. Any real property's deposit, notice period and refund terms must be confirmed directly in writing before you commit.",
    houseRules: [
      "Sample rule: quiet hours from 10:00 pm to 6:00 am.",
      "Sample rule: visitors are limited to shared areas and must leave by 9:00 pm.",
      "Sample rule: residents keep their own room and shared kitchen tidy.",
      "Sample rule: government ID would be requested by a real property.",
    ],
    representativeName: null,
    publicEmail: null,
    publicPhone: null,
    addressLine1: "12 Sample Lane — fictional address",
    addressLine2: "Illustrative address only",
    landmark: "Sample landmark, not a real location",
    locality: "Koramangala",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "000000",
    latitude: null,
    longitude: null,
    audiences: ["student", "working_professional"],
    rooms: [
      {
        id: "demo-aster-single",
        name: "Private room",
        occupancy: "single",
        furnishing: "furnished",
        airConditioned: true,
        attachedBathroom: true,
        monthlyRentPaise: 2_450_000,
        securityDepositPaise: 4_900_000,
        availability: "unknown",
        availableFrom: null,
        availabilityVerifiedAt: null,
      },
      {
        id: "demo-aster-double",
        name: "Twin room",
        occupancy: "double",
        furnishing: "furnished",
        airConditioned: true,
        attachedBathroom: true,
        monthlyRentPaise: 1_450_000,
        securityDepositPaise: 2_900_000,
        availability: "unknown",
        availableFrom: null,
        availabilityVerifiedAt: null,
      },
      {
        id: "demo-aster-triple",
        name: "Shared room",
        occupancy: "triple",
        furnishing: "furnished",
        airConditioned: false,
        attachedBathroom: false,
        monthlyRentPaise: 1_150_000,
        securityDepositPaise: 2_300_000,
        availability: "unknown",
        availableFrom: null,
        availabilityVerifiedAt: null,
      },
    ],
    images: [
      {
        id: "demo-aster-image-1",
        url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85",
        alt: demoPhotoAlt,
        sortOrder: 1,
        roomCategoryId: null,
      },
      {
        id: "demo-aster-image-2",
        url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85",
        alt: demoPhotoAlt,
        sortOrder: 2,
        roomCategoryId: null,
      },
      {
        id: "demo-aster-image-3",
        url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
        alt: demoPhotoAlt,
        sortOrder: 3,
        roomCategoryId: null,
      },
    ],
    amenities: [
      { slug: "wifi", name: "Wi-Fi", category: "connectivity" },
      { slug: "laundry", name: "Laundry area", category: "services" },
      { slug: "common_lounge", name: "Shared lounge", category: "shared_spaces" },
      { slug: "study_area", name: "Study area", category: "shared_spaces" },
      { slug: "drinking_water", name: "Drinking water", category: "essentials" },
      { slug: "security", name: "Entry security", category: "safety" },
    ],
    isDemo: true,
  },
  {
    id: "demo-property-mango-grove",
    slug: "mango-grove-ladies-residence-indiranagar",
    name: "Mango Grove Ladies Residence",
    shortDescription:
      "A fictional women-only residence with several sharing options and a sample meal plan.",
    description:
      "Mango Grove is a fictional women-only PG profile for demonstrating the kinds of details residents can compare. The sample property includes a common dining room, a lounge and a laundry area; the photographs are illustrative and do not show this address.\n\nThe sample food plan is listed as available at extra cost. Menu, service days and charges would need to be confirmed directly with a real property before choosing a room.",
    genderPreference: "women_only",
    foodPlan: "available_at_extra_cost",
    checkInFrom: "12:00",
    checkInUntil: "21:00",
    cancellationPolicy:
      "Illustrative policy only. This fictional listing accepts no bookings or payments. Confirm any real property's notice period, deposit deductions and refund policy directly before paying.",
    houseRules: [
      "Sample rule: quiet hours from 10:30 pm to 6:00 am.",
      "Sample rule: visitors must be registered with the property representative.",
      "Sample rule: common areas are shared and should be left tidy.",
      "Sample rule: inform the property before arriving outside the sample check-in window.",
    ],
    representativeName: null,
    publicEmail: null,
    publicPhone: null,
    addressLine1: "8 Example Terrace — fictional address",
    addressLine2: "Illustrative address only",
    landmark: "Sample landmark, not a real location",
    locality: "Indiranagar",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "000000",
    latitude: null,
    longitude: null,
    audiences: ["student", "working_professional"],
    rooms: [
      {
        id: "demo-mango-single",
        name: "Private room",
        occupancy: "single",
        furnishing: "furnished",
        airConditioned: true,
        attachedBathroom: true,
        monthlyRentPaise: 2_700_000,
        securityDepositPaise: 5_400_000,
        availability: "unknown",
        availableFrom: null,
        availabilityVerifiedAt: null,
      },
      {
        id: "demo-mango-double",
        name: "Twin room",
        occupancy: "double",
        furnishing: "furnished",
        airConditioned: true,
        attachedBathroom: false,
        monthlyRentPaise: 1_650_000,
        securityDepositPaise: 3_300_000,
        availability: "unknown",
        availableFrom: null,
        availabilityVerifiedAt: null,
      },
      {
        id: "demo-mango-triple",
        name: "Shared room",
        occupancy: "triple",
        furnishing: "semi_furnished",
        airConditioned: false,
        attachedBathroom: false,
        monthlyRentPaise: 1_250_000,
        securityDepositPaise: 2_500_000,
        availability: "unknown",
        availableFrom: null,
        availabilityVerifiedAt: null,
      },
    ],
    images: [
      {
        id: "demo-mango-image-1",
        url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85",
        alt: demoPhotoAlt,
        sortOrder: 1,
        roomCategoryId: null,
      },
      {
        id: "demo-mango-image-2",
        url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
        alt: demoPhotoAlt,
        sortOrder: 2,
        roomCategoryId: null,
      },
      {
        id: "demo-mango-image-3",
        url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85",
        alt: demoPhotoAlt,
        sortOrder: 3,
        roomCategoryId: null,
      },
    ],
    amenities: [
      { slug: "wifi", name: "Wi-Fi", category: "connectivity" },
      { slug: "laundry", name: "Laundry area", category: "services" },
      { slug: "parking", name: "Two-wheeler parking", category: "transport" },
      { slug: "housekeeping", name: "Shared-area housekeeping", category: "services" },
      { slug: "common_lounge", name: "Common lounge", category: "shared_spaces" },
      { slug: "security", name: "Entry security", category: "safety" },
    ],
    isDemo: true,
  },
  {
    id: "demo-property-namma-nest",
    slug: "namma-nest-student-living-hsr",
    name: "Namma Nest Student Living",
    shortDescription:
      "A fictional student-focused PG profile with budget sharing rooms and everyday essentials.",
    description:
      "Namma Nest is a fictional student PG example created to preview search and property details. The sample description features a shared study table, a common dining area and a simple weekday meal plan. It is not a real residence, and its photos, facilities and prices are not verified.\n\nThis example lists meals as included in the sample rent. A real property should confirm its exact menu, weekly schedule and any additional charges before a resident decides.",
    genderPreference: "men_only",
    foodPlan: "included",
    checkInFrom: "13:00",
    checkInUntil: "20:00",
    cancellationPolicy:
      "Illustrative policy only. This fictional listing cannot take enquiries or payments. For a real property, request written deposit, notice and cancellation terms before making a decision.",
    houseRules: [
      "Sample rule: quiet hours from 10:00 pm to 6:00 am.",
      "Sample rule: study and dining areas are shared spaces.",
      "Sample rule: visitors must be approved by a real property representative.",
      "Sample rule: residents should report maintenance issues promptly.",
    ],
    representativeName: null,
    publicEmail: null,
    publicPhone: null,
    addressLine1: "3 Demo Corner — fictional address",
    addressLine2: "Illustrative address only",
    landmark: "Sample landmark, not a real location",
    locality: "HSR Layout",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "000000",
    latitude: null,
    longitude: null,
    audiences: ["student"],
    rooms: [
      {
        id: "demo-namma-double",
        name: "Twin room",
        occupancy: "double",
        furnishing: "furnished",
        airConditioned: false,
        attachedBathroom: true,
        monthlyRentPaise: 1_600_000,
        securityDepositPaise: 3_200_000,
        availability: "unknown",
        availableFrom: null,
        availabilityVerifiedAt: null,
      },
      {
        id: "demo-namma-triple",
        name: "Shared room",
        occupancy: "triple",
        furnishing: "furnished",
        airConditioned: false,
        attachedBathroom: false,
        monthlyRentPaise: 1_250_000,
        securityDepositPaise: 2_500_000,
        availability: "unknown",
        availableFrom: null,
        availabilityVerifiedAt: null,
      },
      {
        id: "demo-namma-four",
        name: "Four-sharing room",
        occupancy: "four_sharing",
        furnishing: "semi_furnished",
        airConditioned: false,
        attachedBathroom: false,
        monthlyRentPaise: 950_000,
        securityDepositPaise: 1_900_000,
        availability: "unknown",
        availableFrom: null,
        availabilityVerifiedAt: null,
      },
    ],
    images: [
      {
        id: "demo-namma-image-1",
        url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
        alt: demoPhotoAlt,
        sortOrder: 1,
        roomCategoryId: null,
      },
      {
        id: "demo-namma-image-2",
        url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85",
        alt: demoPhotoAlt,
        sortOrder: 2,
        roomCategoryId: null,
      },
      {
        id: "demo-namma-image-3",
        url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85",
        alt: demoPhotoAlt,
        sortOrder: 3,
        roomCategoryId: null,
      },
    ],
    amenities: [
      { slug: "wifi", name: "Wi-Fi", category: "connectivity" },
      { slug: "laundry", name: "Laundry area", category: "services" },
      { slug: "attached_bathroom", name: "Attached bathroom options", category: "room_features" },
      { slug: "study_area", name: "Study area", category: "shared_spaces" },
      { slug: "drinking_water", name: "Drinking water", category: "essentials" },
      { slug: "power_backup", name: "Power backup", category: "essentials" },
    ],
    isDemo: true,
  },
] satisfies DemoProperty[];

export function searchDemoProperties(filters: ListingFilters) {
  const matches = demoProperties.flatMap((property, originalIndex) => {
    const cityMatches =
      property.city.toLocaleLowerCase() === filters.city.toLocaleLowerCase();
    const localityMatches =
      !filters.locality ||
      property.locality.toLocaleLowerCase().includes(filters.locality.toLocaleLowerCase());
    const audienceMatches =
      !filters.audience ||
      property.audiences.some((audience) => audience === filters.audience);
    const genderMatches =
      !filters.gender || property.genderPreference === filters.gender;
    const foodMatches =
      !filters.food ||
      (filters.food === "included"
        ? property.foodPlan === "included"
        : property.foodPlan !== "included");
    const amenitiesMatch = filters.amenities.every((slug) =>
      property.amenities.some((amenity) => amenity.slug === slug),
    );

    if (
      !cityMatches ||
      !localityMatches ||
      !audienceMatches ||
      !genderMatches ||
      !foodMatches ||
      !amenitiesMatch ||
      filters.moveInDate
    ) {
      return [];
    }

    const matchingRooms = property.rooms.filter((room) => {
      if (
        filters.minRent !== undefined &&
        room.monthlyRentPaise < filters.minRent * 100
      ) {
        return false;
      }
      if (
        filters.maxRent !== undefined &&
        room.monthlyRentPaise > filters.maxRent * 100
      ) {
        return false;
      }
      if (filters.occupancy && room.occupancy !== filters.occupancy) return false;
      if (
        filters.airConditioned !== undefined &&
        room.airConditioned !== filters.airConditioned
      ) {
        return false;
      }
      if (
        filters.attachedBathroom !== undefined &&
        room.attachedBathroom !== filters.attachedBathroom
      ) {
        return false;
      }
      if (filters.furnishing && room.furnishing !== filters.furnishing) {
        return false;
      }
      return true;
    });

    if (matchingRooms.length === 0) return [];

    const minRentPaise = Math.min(
      ...matchingRooms.map((room) => room.monthlyRentPaise),
    );
    const coverImage = property.images[0];

    return [{
      originalIndex,
      minRentPaise,
      item: {
        id: property.id,
        slug: property.slug,
        name: property.name,
        summary: property.shortDescription,
        genderPreference: property.genderPreference,
        foodPlan: property.foodPlan,
        city: property.city,
        locality: property.locality,
        minRentPaise,
        occupancies: [...new Set(matchingRooms.map((room) => room.occupancy))],
        hasFreshVerifiedAvailability: false,
        coverImage: coverImage?.url ?? null,
        coverImageAlt: coverImage?.alt ?? null,
        isDemo: true as const,
      },
    }];
  });

  if (filters.sort === "price_asc") {
    matches.sort((a, b) => a.minRentPaise - b.minRentPaise);
  } else if (filters.sort === "price_desc") {
    matches.sort((a, b) => b.minRentPaise - a.minRentPaise);
  } else {
    matches.sort((a, b) => a.originalIndex - b.originalIndex);
  }

  const pageSize = 12;
  const offset = (filters.page - 1) * pageSize;
  const total = matches.length;

  return {
    items: matches.slice(offset, offset + pageSize).map(({ item }) => item),
    total,
    page: filters.page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
    isDemo: true as const,
  };
}

export function getDemoPropertyBySlug(slug: string) {
  return demoProperties.find((property) => property.slug === slug) ?? null;
}
