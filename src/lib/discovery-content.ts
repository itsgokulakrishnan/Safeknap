export const neighbourhoods = [
  {
    name: "Indiranagar",
    note: "Independent cafés, metro links and lively side streets.",
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Koramangala",
    note: "A social, energetic pocket with plenty happening close by.",
    image:
      "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "HSR Layout",
    note: "Planned blocks, local parks and an easy everyday rhythm.",
    image:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Jayanagar",
    note: "Tree-lined avenues and established neighbourhood markets.",
    image:
      "https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Whitefield",
    note: "A growing east-side hub with room to make your own.",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "BTM Layout",
    note: "Well-connected, lively and close to south Bengaluru essentials.",
    image:
      "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=900&q=85",
  },
] as const;

export const localitySuggestions = [
  ...neighbourhoods.map((area) => area.name),
  "Bellandur",
  "Marathahalli",
  "Electronic City",
];

export const lifestylePages = {
  students: {
    navLabel: "Students",
    audience: "STUDENTS",
    title: "A better place to begin your Bengaluru chapter.",
    description:
      "Explore student-focused PG listings and compare neighbourhood, room sharing, monthly rent and the details that shape everyday campus life.",
    searchFilters: { city: "Bengaluru", audience: "student" },
    benefits: [
      "Compare room-sharing options and published rent",
      "Explore neighbourhoods around your everyday routes",
      "Ask about food, house rules and move-in details",
    ],
  },
  "working-professionals": {
    navLabel: "Working professionals",
    audience: "WORKING PROFESSIONALS",
    title: "Make room for work, rest and a new routine.",
    description:
      "Find PG options in Bengaluru that match your area, budget and preferred room setup. Review the details before you send an enquiry.",
    searchFilters: { city: "Bengaluru", audience: "working_professional" },
    benefits: [
      "Start with areas that fit your daily commute",
      "Compare private and shared room options",
      "Check included meals, amenities and property rules",
    ],
  },
  women: {
    navLabel: "Women",
    audience: "WOMEN'S PGs",
    title: "Find a stay that feels right for your next step.",
    description:
      "Browse Bengaluru PG listings marked for women and compare published room, rent and house-rule details. Confirm current arrangements with each property.",
    searchFilters: { city: "Bengaluru", gender: "women_only" },
    benefits: [
      "Filter for the property’s published gender preference",
      "Review entry, visitor and house rules before enquiring",
      "Confirm room availability and all charges directly",
    ],
  },
  men: {
    navLabel: "Men",
    audience: "MEN'S PGs",
    title: "Find a Bengaluru PG that fits your everyday.",
    description:
      "Browse PG listings marked for men, then compare neighbourhood, room sharing, rent and the details that matter before you reach out.",
    searchFilters: { city: "Bengaluru", gender: "men_only" },
    benefits: [
      "Filter for the property’s published gender preference",
      "Compare rent, sharing options and included amenities",
      "Confirm current availability and terms directly",
    ],
  },
  "co-living": {
    navLabel: "Co-living",
    audience: "CO-LIVING",
    title: "Shared spaces, with the details in view.",
    description:
      "Explore Bengaluru co-living listings and understand the room options, included services and property policies before you enquire.",
    searchFilters: { city: "Bengaluru", gender: "co_living" },
    benefits: [
      "Compare private and shared room categories",
      "Check which meals and amenities are included",
      "Read the property’s policies before making a request",
    ],
  },
} as const;

export function getLifestyleSearchHref(
  filters: (typeof lifestylePages)[keyof typeof lifestylePages]["searchFilters"],
) {
  return `/pgs?${new URLSearchParams(filters).toString()}`;
}
