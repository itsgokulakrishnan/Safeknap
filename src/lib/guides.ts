export const guideCategories = {
  neighbourhoods: "Neighbourhoods",
  "flexible-stays": "Flexible Stays",
  "renting-tips": "Renting Tips",
  "student-living": "Student Living",
} as const;

export type GuideCategory = keyof typeof guideCategories;

export type Guide = {
  slug: string;
  category: GuideCategory;
  title: string;
  description: string;
  image: string;
  readingTime: string;
  takeaways: string[];
  sections: {
    id: string;
    title: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
  nextStep: {
    label: string;
    href: string;
  };
  relatedSlugs: string[];
};

export const guides: Guide[] = [
  {
    slug: "choosing-a-bengaluru-neighbourhood",
    category: "neighbourhoods",
    title:
      "Moving to Bengaluru: choosing between Indiranagar, Koramangala, HSR and Whitefield",
    description:
      "A practical way to compare commute, budget and day-to-day needs before choosing where to stay.",
    image: "/images/stitch-current/indiranagar.jpg",
    readingTime: "2 min read",
    takeaways: [
      "Start with your regular destination and door-to-door commute.",
      "Compare the full monthly cost, not rent alone.",
      "Check current transport routes and the last mile from each property.",
    ],
    sections: [
      {
        id: "start-with-your-route",
        title: "Start with your everyday route",
        paragraphs: [
          "A neighbourhood that looks close on a map can still mean a long or inconvenient trip. Begin with your workplace, campus or the places you expect to visit most, then compare the journey at the times you will actually travel.",
          "Check the complete route, including the walk or ride between the property and a transit stop. Use current route information and confirm practical details with the property before you decide.",
        ],
      },
      {
        id: "compare-the-trade-offs",
        title: "Compare the trade-offs that matter to you",
        paragraphs: [
          "Indiranagar, Koramangala, HSR Layout and Whitefield are useful starting points for a Bengaluru shortlist, but a locality name alone cannot tell you whether a particular stay is right for you. Compare the actual property, route and included services.",
        ],
        bullets: [
          "Monthly rent, deposit, utilities and any one-time charges.",
          "Door-to-door commute and how you will cover the last mile.",
          "Room sharing, meals, house rules and the facilities you will use.",
          "Whether the neighbourhood suits your routine outside work or class.",
        ],
      },
      {
        id: "shortlist-and-visit",
        title: "Shortlist, ask and visit",
        paragraphs: [
          "Choose a few properties in different areas and ask the same questions of each. If possible, visit at a time that reflects your regular routine. A visit can help you assess the room, shared spaces, surroundings and route for yourself.",
          "Before paying, ask for the total payable amount and key terms in writing. Availability, prices and policies can change, so confirm them directly with the property.",
        ],
      },
    ],
    nextStep: {
      label: "Browse Bengaluru stays",
      href: "/pgs?city=Bengaluru",
    },
    relatedSlugs: [
      "living-near-the-purple-line",
      "first-week-in-bengaluru",
    ],
  },
  {
    slug: "pg-deposit-notice-and-electricity",
    category: "renting-tips",
    title: "PG deposits, notice periods and electricity: what to ask before paying",
    description:
      "A clear checklist for understanding payment terms and getting important details in writing.",
    image: "/images/stitch-current/serviced-suite.jpg",
    readingTime: "2 min read",
    takeaways: [
      "Ask for a written breakdown of every amount due before moving in.",
      "Clarify refund conditions, notice periods and deductions in advance.",
      "Find out how electricity and shared charges are calculated.",
    ],
    sections: [
      {
        id: "get-a-written-breakdown",
        title: "Get a written breakdown before paying",
        paragraphs: [
          "Ask the property to list the rent, deposit, booking or token amount, utilities and any one-time fees separately. Confirm when each payment is due and request a receipt for every payment.",
          "Do not rely only on a verbal promise or an unclear message. Keep copies of the listing, payment receipt and written terms so you can refer back to what was agreed.",
        ],
      },
      {
        id: "understand-deposit-and-notice",
        title: "Understand deposit and notice terms",
        paragraphs: [
          "Before you commit, ask when the deposit is refundable, what deductions may apply, and how and when it will be returned. Read the notice period and move-out requirements carefully.",
        ],
        bullets: [
          "What notice must you give before leaving?",
          "Are there minimum-stay or early-exit conditions?",
          "What can be deducted from the deposit, and how is damage assessed?",
          "When should the remaining deposit be returned after move-out?",
        ],
      },
      {
        id: "check-electricity-and-shared-costs",
        title: "Check electricity and shared costs",
        paragraphs: [
          "Ask whether electricity is included in rent or charged separately. If it is separate, ask how the amount is measured or divided, how often it is billed and whether you can see the supporting bill or calculation.",
          "Clarify any other shared costs, such as maintenance or internet, and whether the amount can vary. If an answer is important to your decision, request it in writing.",
        ],
      },
    ],
    nextStep: {
      label: "Compare available stays",
      href: "/pgs?city=Bengaluru",
    },
    relatedSlugs: [
      "choosing-a-bengaluru-neighbourhood",
      "comparing-pg-coliving-and-serviced-apartments",
    ],
  },
  {
    slug: "daily-weekly-monthly-stay-plans",
    category: "flexible-stays",
    title: "Daily, weekly or monthly: choosing a stay plan that fits",
    description:
      "Compare duration, total cost and flexibility instead of assuming one plan is always cheaper.",
    image: "/images/stitch-current/professionals.jpg",
    readingTime: "2 min read",
    takeaways: [
      "Compare the full cost for your exact dates across available plans.",
      "Ask whether the property accepts your intended length of stay.",
      "Confirm cancellation, extension and payment terms before booking.",
    ],
    sections: [
      {
        id: "match-plan-to-your-dates",
        title: "Match the plan to your dates",
        paragraphs: [
          "Daily stays can suit a short visit, weekly plans may work for a fixed short assignment, and monthly arrangements can be practical for a longer stay. These are starting points, not guarantees: each property sets its own minimum stay and availability.",
          "Write down your arrival and departure dates first. Ask the property to confirm that exact period rather than relying on a broad label such as weekly or monthly.",
        ],
      },
      {
        id: "compare-the-total",
        title: "Compare the total, not just the headline rate",
        paragraphs: [
          "Current Safeknap listings may display monthly pricing. Contact the property to confirm the rate for your dates and whether any charges are additional. A lower-looking rate may not be the lower total once deposits, utilities or service charges are included.",
        ],
        bullets: [
          "Rent for the full period, including any partial weeks or months.",
          "Deposit, utilities, meals and other required charges.",
          "Cancellation, early departure and extension terms.",
          "What is included in the room and shared facilities.",
        ],
      },
      {
        id: "get-the-terms-confirmed",
        title: "Get the terms confirmed before you commit",
        paragraphs: [
          "Ask for the final amount, payment schedule and stay dates in writing. Confirm whether the rate changes if you extend, and what happens if your plans change.",
          "If you are comparing a hotel, PG, co-living space or serviced apartment, compare similar dates and inclusions. The best fit depends on your plans and the property's confirmed terms.",
        ],
      },
    ],
    nextStep: {
      label: "Explore flexible stays",
      href: "/pgs?city=Bengaluru",
    },
    relatedSlugs: [
      "comparing-pg-coliving-and-serviced-apartments",
      "first-week-in-bengaluru",
    ],
  },
  {
    slug: "student-stays-in-bengaluru",
    category: "student-living",
    title: "A student’s guide to choosing a stay in Bengaluru",
    description:
      "Compare campus travel, meals, study needs and house rules before choosing a student stay.",
    image: "/images/stitch-current/students.jpg",
    readingTime: "2 min read",
    takeaways: [
      "Check the real commute to your campus and the route home.",
      "Ask what meals, utilities and facilities are included in the rent.",
      "Review sharing, visitor, curfew and quiet-hour rules before paying.",
    ],
    sections: [
      {
        id: "plan-your-campus-commute",
        title: "Plan the campus commute",
        paragraphs: [
          "Jayanagar, Koramangala and Bannerghatta Road may appear on a student shortlist, but the right choice depends on your specific campus and class schedule. Check the full journey at the times you expect to travel and confirm how you will get from the property to transit.",
          "Do not compare only the distance on a map. Consider the return journey, late classes, exam schedules and whether the route works for your day-to-day routine.",
        ],
      },
      {
        id: "compare-room-and-meals",
        title: "Compare the room, meals and total cost",
        paragraphs: [
          "Ask what the monthly amount covers and what is billed separately. Meal plans can differ by schedule and inclusions, while room descriptions may not explain how shared facilities work.",
        ],
        bullets: [
          "Room occupancy, storage, ventilation and study space.",
          "Meal timings, days served and dietary options.",
          "Wi-Fi, electricity, laundry and other recurring charges.",
          "Deposit, notice period and minimum-stay terms.",
        ],
      },
      {
        id: "check-house-rules",
        title: "Read the house rules and visit if you can",
        paragraphs: [
          "Ask about visitor rules, entry timings, quiet hours, maintenance requests and the process for raising a concern. These details can affect your comfort as much as the room itself.",
          "If you can, see the room and common areas before paying. Have a parent, guardian or trusted person review the written terms with you if that would help.",
        ],
      },
    ],
    nextStep: {
      label: "Browse student stays",
      href: "/pgs?city=Bengaluru",
    },
    relatedSlugs: [
      "pg-deposit-notice-and-electricity",
      "choosing-a-bengaluru-neighbourhood",
    ],
  },
  {
    slug: "living-near-the-purple-line",
    category: "neighbourhoods",
    title: "Choosing a stay along Bengaluru’s Purple Line",
    description:
      "Use current route information and door-to-door travel time to compare homes along your commute.",
    image: "/images/stitch-current/whitefield.jpg",
    readingTime: "2 min read",
    takeaways: [
      "Check current station and service information before planning a route.",
      "Include the first and last mile in your commute comparison.",
      "A nearby station does not guarantee a convenient door-to-door trip.",
    ],
    sections: [
      {
        id: "check-current-route-information",
        title: "Check the current route before you shortlist",
        paragraphs: [
          "Transit routes, station access and service timings can change. Before choosing a home based on a line or station, check current information from the transit operator and confirm the route for your actual destination.",
          "Compare the journey at the times you travel. Include transfers, walking time and the trip between the station and property in your estimate.",
        ],
      },
      {
        id: "include-the-last-mile",
        title: "Include the first and last mile",
        paragraphs: [
          "The station-to-home connection can make a meaningful difference to a daily commute. Ask how far the property is from the station entrance and consider what the route feels like in the evening or during poor weather.",
        ],
        bullets: [
          "Walking distance and the route's practical conditions.",
          "Availability and cost of local transport for the final stretch.",
          "Your return route and the time you usually travel.",
          "Whether the property offers transport or has relevant house rules.",
        ],
      },
      {
        id: "compare-properties-not-just-stations",
        title: "Compare properties, not just station names",
        paragraphs: [
          "A station can serve many different streets and property conditions. Compare the actual rent, deposit, room type, services and written terms of each stay, then verify availability directly with the property.",
          "Use the Metro as one part of your decision alongside your budget, daily routine and the place you need to reach.",
        ],
      },
    ],
    nextStep: {
      label: "Browse Bengaluru stays",
      href: "/pgs?city=Bengaluru",
    },
    relatedSlugs: [
      "choosing-a-bengaluru-neighbourhood",
      "daily-weekly-monthly-stay-plans",
    ],
  },
  {
    slug: "comparing-pg-coliving-and-serviced-apartments",
    category: "flexible-stays",
    title: "PG, co-living or serviced apartment: how to compare your options",
    description:
      "Compare privacy, services, house rules and total costs across different kinds of stays.",
    image: "/images/stitch-current/hostel.jpg",
    readingTime: "2 min read",
    takeaways: [
      "The category name does not guarantee a specific service or standard.",
      "Compare inclusions, privacy, rules and terms property by property.",
      "Ask for the total payable amount and stay conditions in writing.",
    ],
    sections: [
      {
        id: "start-with-your-priorities",
        title: "Start with your priorities",
        paragraphs: [
          "Think about what matters most for this stay: privacy, a kitchen, meals, housekeeping, shared spaces, flexibility or a particular location. Rank a few essentials before comparing listings.",
          "PGs, co-living spaces and serviced apartments can differ widely. Treat the label as a starting point for questions, not a promise about what is included.",
        ],
      },
      {
        id: "compare-what-is-included",
        title: "Compare what is actually included",
        paragraphs: [
          "Read each property's description and ask for details that are missing. Confirm which services are included in the advertised rent and which are available at an additional cost.",
        ],
        bullets: [
          "Private or shared room, bathroom and kitchen access.",
          "Meals, cleaning, laundry, Wi-Fi and utilities.",
          "Visitor, guest, quiet-hour and entry policies.",
          "Deposit, notice period, minimum stay and cancellation rules.",
        ],
      },
      {
        id: "compare-the-total-and-verify",
        title: "Compare the total and verify before paying",
        paragraphs: [
          "Compare the total cost for the same dates and similar inclusions. Ask about any deposits or one-time charges, and request the final amount and key terms in writing.",
          "If possible, inspect the room and shared spaces before paying. Confirm availability directly with the property because listing information can change.",
        ],
      },
    ],
    nextStep: {
      label: "Explore available stays",
      href: "/pgs?city=Bengaluru",
    },
    relatedSlugs: [
      "daily-weekly-monthly-stay-plans",
      "pg-deposit-notice-and-electricity",
    ],
  },
  {
    slug: "first-week-in-bengaluru",
    category: "renting-tips",
    title: "Your first week in Bengaluru: a practical arrival checklist",
    description:
      "Plan a flexible first week while you learn your commute, inspect stays and confirm the terms.",
    image: "/images/stitch-current/koramangala.jpg",
    readingTime: "2 min read",
    takeaways: [
      "Plan a temporary stay that gives you time to inspect longer-term options.",
      "Check commute routes and important services near each property.",
      "Verify the property, payment details and written terms before paying.",
    ],
    sections: [
      {
        id: "plan-a-flexible-arrival",
        title: "Plan a flexible arrival",
        paragraphs: [
          "If you are new to the city, a short initial stay can give you time to understand your commute and inspect longer-term options in person. Confirm that the property accepts your exact dates and ask about extension terms before booking.",
          "Keep your arrival plan simple: save the address and contact details, check how you will reach the property, and leave time to settle in before a busy first day.",
        ],
      },
      {
        id: "inspect-and-compare",
        title: "Inspect and compare before committing",
        paragraphs: [
          "Use the first few days to compare the actual room, shared spaces and route against what you need. Visit at a time that reflects your normal schedule when possible.",
        ],
        bullets: [
          "Test the commute to work, class or other regular destinations.",
          "Ask about rent, deposit, utilities and move-out notice in writing.",
          "Check room condition, facilities, house rules and support contacts.",
          "Keep receipts and copies of messages or agreements.",
        ],
      },
      {
        id: "protect-your-payment",
        title: "Protect your payment and personal information",
        paragraphs: [
          "Confirm who you are paying, what the payment is for and whether it is refundable. Request a receipt and avoid sending money when important terms are unclear.",
          "Share only the information needed for a genuine booking, and do not send sensitive documents through an unverified contact. If something feels inconsistent, pause and verify it directly.",
        ],
      },
    ],
    nextStep: {
      label: "Find a stay in Bengaluru",
      href: "/pgs?city=Bengaluru",
    },
    relatedSlugs: [
      "choosing-a-bengaluru-neighbourhood",
      "pg-deposit-notice-and-electricity",
    ],
  },
];

export function getGuideBySlug(slug: string) {
  return guides.find((guide) => guide.slug === slug);
}
