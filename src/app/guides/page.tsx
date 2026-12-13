import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Practical guides to staying in Bengaluru | Safeknap",
  description:
    "Practical guides for comparing PG rooms, understanding costs, choosing a Bengaluru neighbourhood and sending an enquiry.",
};

const guides = [
  {
    number: "01",
    category: ["neighbourhoods", "renting-tips"],
    categoryLabel: "NEIGHBOURHOODS",
    title:
      "Moving to Bengaluru: Choosing between Indiranagar, Koramangala, HSR & Whitefield",
    description:
      "Compare the localities and published stay details that matter to your routine. Check current commute routes and room terms before deciding.",
    image: "/images/stitch-current/indiranagar.jpg",
    checklist: [
      "Compare your commute to work, campus, or transit.",
      "Review the room, food, and house-rule details on each listing.",
      "Confirm travel times and accepted stay terms directly.",
    ],
  },
  {
    number: "02",
    category: ["renting-tips", "flexible-stays"],
    categoryLabel: "RENTING TIPS",
    title:
      "Understanding PG security deposits, notice periods & electricity terms",
    description:
      "A practical checklist of terms to verify with a property before paying a token or booking deposit.",
    image: "/images/stitch-current/serviced-suite.jpg",
    checklist: [
      "Confirm the deposit amount, due date, and refund conditions.",
      "Ask how electricity and other utilities are calculated.",
      "Get notice, cancellation, and payment terms in writing.",
    ],
  },
  {
    number: "03",
    category: ["flexible-stays", "renting-tips"],
    categoryLabel: "FLEXIBLE STAYS",
    title: "Daily vs weekly vs monthly: Comparing stay plans",
    description:
      "Compare your intended dates with the stay lengths and prices a property is willing to confirm.",
    image: "/images/stitch-current/professionals.jpg",
    checklist: [
      "Set the move-in and expected move-out dates you need.",
      "Ask whether the property accepts that stay length.",
      "Confirm the total rate and any additional charges directly.",
    ],
  },
  {
    number: "04",
    category: ["student-living", "neighbourhoods"],
    categoryLabel: "STUDENT LIVING",
    title: "Student stay guide: Jayanagar, Koramangala & Bannerghatta Road",
    description:
      "Compare room sharing, meals, study needs, and the route to your campus before you send an enquiry.",
    image: "/images/stitch-current/students.jpg",
    checklist: [
      "Confirm which occupancy and room type the listed rent covers.",
      "Ask what meals, Wi-Fi, and utilities are included.",
      "Check commute options and house rules with the property.",
    ],
  },
  {
    number: "05",
    category: ["neighbourhoods", "flexible-stays"],
    categoryLabel: "NEIGHBOURHOODS",
    title: "Living along Namma Metro Purple Line: Whitefield to Indiranagar",
    description:
      "Use Bengaluru's Purple Line corridor as a starting point, then verify routes and door-to-door travel times for your daily commute.",
    image: "/images/stitch-current/whitefield.jpg",
    checklist: [
      "Check the latest metro route and operating information.",
      "Compare the full trip from a property to your destination.",
      "Confirm neighbourhood and room details directly before visiting.",
    ],
  },
  {
    number: "06",
    category: ["flexible-stays", "renting-tips"],
    categoryLabel: "FLEXIBLE STAYS",
    title: "Co-living vs serviced apartments vs PGs: Which fits your stay?",
    description:
      "Compare the privacy, services, room arrangements, and shared spaces described by each property.",
    image: "/images/stitch-current/hostel.jpg",
    checklist: [
      "Decide which room-sharing arrangement suits you.",
      "Check kitchen, housekeeping, food, and common-area details.",
      "Verify the listed services and terms with the property.",
    ],
  },
  {
    number: "07",
    category: ["renting-tips", "student-living"],
    categoryLabel: "RENTING TIPS",
    title: "First-week Bengaluru arrival checklist for newcomers",
    description:
      "Plan the first few days around your accommodation, local travel, and the practical details to confirm before you move in.",
    image: "/images/stitch-current/private-studio.jpg",
    checklist: [
      "Keep your move-in date and the property contact details handy.",
      "Confirm check-in timing, entry instructions, and payment terms.",
      "Plan local transport and essential errands near your stay.",
    ],
  },
] as const;

const categories = [
  { slug: "all", label: "All Guides" },
  { slug: "neighbourhoods", label: "Neighbourhoods" },
  { slug: "flexible-stays", label: "Flexible Stays" },
  { slug: "renting-tips", label: "Renting Tips" },
  { slug: "student-living", label: "Student Living" },
] as const;

export default function GuidesPage(props: PageProps<"/guides">) {
  return (
    <div className="stitch-theme stitch-editorial-page stitch-guides-page">
      <SiteHeader variant="stitch-editorial" />
      <main>
        <Suspense fallback={<GuidesLoading />}>
          <GuidesContent searchParams={props.searchParams} />
        </Suspense>
      </main>
      <SiteFooter variant="stitch" />
    </div>
  );
}

async function GuidesContent({
  searchParams: searchParamsPromise,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const searchParams = await searchParamsPromise;
  const requestedCategory = firstParam(searchParams.category);
  const selectedCategory = categories.some(
    (category) => category.slug === requestedCategory,
  )
    ? requestedCategory ?? "all"
    : "all";
  const visibleGuides = guides.filter(
    (guide) =>
      selectedCategory === "all" ||
      guide.category.some((category) => category === selectedCategory),
  );
  const [featuredGuide, ...articleGuides] = visibleGuides;

  return (
    <>
        <section className="stitch-guides-hero">
          <div className="stitch-editorial-container stitch-guides-hero-inner">
            <div>
              <p className="stitch-eyebrow">SAFEKNAP JOURNAL · BENGALURU</p>
              <h1>Practical guides to staying &amp; living in Bengaluru</h1>
              <p className="stitch-editorial-lede">
                Practical notes for comparing rooms, understanding costs,
                choosing a neighbourhood and sending a property enquiry.
              </p>
            </div>
          </div>
          <nav className="stitch-guides-categories" aria-label="Guide categories">
            {categories.map((category) => (
              <Link
                aria-current={selectedCategory === category.slug ? "page" : undefined}
                className={
                  selectedCategory === category.slug ? "is-active" : undefined
                }
                href={
                  category.slug === "all"
                    ? "/guides"
                    : `/guides?category=${category.slug}`
                }
                key={category.slug}
              >
                {category.label}
              </Link>
            ))}
          </nav>
        </section>

        {featuredGuide ? (
          <section className="stitch-editorial-section stitch-guides-featured">
            <div className="stitch-editorial-container">
              <article className="stitch-guides-feature-card">
                <div
                  className="stitch-guides-feature-image"
                  role="img"
                  aria-label={`Illustrative photography for ${featuredGuide.title}`}
                  style={{ backgroundImage: `url('${featuredGuide.image}')` }}
                />
                <div className="stitch-guides-feature-copy">
                  <p className="stitch-eyebrow">FEATURED GUIDE</p>
                  <span className="stitch-guides-category">
                    {featuredGuide.categoryLabel}
                  </span>
                  <h2>{featuredGuide.title}</h2>
                  <p>{featuredGuide.description}</p>
                  <GuideChecklist guide={featuredGuide} />
                </div>
              </article>
            </div>
          </section>
        ) : (
          <section className="stitch-editorial-section">
            <div className="stitch-editorial-container">
              <p role="status">No guides are available in this category yet.</p>
            </div>
          </section>
        )}

        {articleGuides.length > 0 && (
          <section className="stitch-editorial-section stitch-guides-list-section">
            <div className="stitch-editorial-container">
              <div className="stitch-guides-grid">
                {articleGuides.map((guide) => (
                  <article className="stitch-guides-card" key={guide.number}>
                    <div
                      className="stitch-guides-card-image"
                      role="img"
                      aria-label={`Illustrative photography for ${guide.title}`}
                      style={{ backgroundImage: `url('${guide.image}')` }}
                    />
                    <div className="stitch-guides-card-copy">
                      <span className="stitch-guides-category">
                        {guide.categoryLabel}
                      </span>
                      <h3>{guide.title}</h3>
                      <p>{guide.description}</p>
                      <GuideChecklist guide={guide} />
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="stitch-guides-newsletter">
          <div className="stitch-editorial-container stitch-guides-newsletter-inner">
            <div>
              <p className="stitch-eyebrow">BENGALURU LIVING GUIDES</p>
              <h2>Get new Bengaluru neighbourhood guides</h2>
              <p>
                Email updates are not available yet. Contact us with a topic
                that would help with your stay search.
              </p>
            </div>
            <Link className="stitch-primary-button" href="/contact">
              Suggest a guide topic <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
    </>
  );
}

function GuidesLoading() {
  return (
    <section className="stitch-editorial-section" aria-label="Loading guides">
      <div className="stitch-editorial-container" role="status">
        Loading Bengaluru guides…
      </div>
    </section>
  );
}

function GuideChecklist({
  guide,
}: {
  guide: (typeof guides)[number];
}) {
  return (
    <details className="stitch-guide-checklist">
      <summary>
        Read the checklist <ArrowRight size={15} aria-hidden="true" />
      </summary>
      <ul>
        {guide.checklist.map((item) => (
          <li key={item}>
            <Check size={16} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
