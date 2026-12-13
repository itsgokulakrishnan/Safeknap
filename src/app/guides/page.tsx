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
    category: ["renting-tips", "student-living"],
    categoryLabel: "RENTING TIPS",
    title: "Before you visit a room",
    description:
      "Compare the room category with the actual room you see. Check ventilation, water, locks, storage, shared areas and whether the photos match the current space.",
    image: "/images/stitch-current/private-studio.jpg",
    checklist: [
      "Ask which room and occupancy the quoted rent applies to.",
      "Check what is included: meals, Wi-Fi, laundry and utilities.",
      "Read visitor, entry-time and shared-space rules.",
    ],
  },
  {
    number: "02",
    category: ["renting-tips", "flexible-stays"],
    categoryLabel: "RENTING TIPS · COSTS",
    title: "Understand the full monthly cost",
    description:
      "A monthly rent is only one part of your budget. Ask for the complete amount due before move-in and what happens if your plans change.",
    image: "/images/stitch-current/relocation.jpg",
    checklist: [
      "Confirm rent, deposit, advance and payment schedule.",
      "Ask whether food, electricity, maintenance or laundry cost extra.",
      "Get notice, cancellation and refund terms in writing.",
    ],
  },
  {
    number: "03",
    category: ["neighbourhoods", "student-living"],
    categoryLabel: "NEIGHBOURHOOD NOTES",
    title: "Choose an area for your routine",
    description:
      "Look beyond a pin on a map. Think about your commute at the hours you travel and the everyday places you need nearby.",
    image: "/images/stitch-current/indiranagar.jpg",
    checklist: [
      "Check your route to work, campus or transit at a realistic time.",
      "Explore grocery, meals, pharmacy and laundry access.",
      "Visit the locality yourself where possible before committing.",
    ],
  },
  {
    number: "04",
    category: ["flexible-stays", "renting-tips"],
    categoryLabel: "FLEXIBLE STAYS",
    title: "Send a useful enquiry",
    description:
      "A clear request helps a property respond with the right information. It still does not reserve a bed or confirm your stay.",
    image: "/images/stitch-current/professionals.jpg",
    checklist: [
      "Share your preferred move-in date and expected stay length.",
      "Mention room sharing and any important requirements.",
      "Wait for explicit approval and verify the final terms directly.",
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
            <div className="stitch-guides-hero-note">
              <span>Clear information for a more informed stay search.</span>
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
          </div>
        </section>

        {featuredGuide ? (
          <section className="stitch-editorial-section stitch-guides-featured">
            <div className="stitch-editorial-container">
              <div className="stitch-editorial-heading">
                <p className="stitch-eyebrow">FEATURED GUIDE</p>
                <h2>Start with the questions that matter.</h2>
              </div>
              <article className="stitch-guides-feature-card">
                <div
                  className="stitch-guides-feature-image"
                  role="img"
                  aria-label={`Illustrative photography for ${featuredGuide.title}`}
                  style={{ backgroundImage: `url('${featuredGuide.image}')` }}
                />
                <div className="stitch-guides-feature-copy">
                  <span className="stitch-guides-category">
                    {featuredGuide.categoryLabel}
                  </span>
                  <h3>{featuredGuide.title}</h3>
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
              <div className="stitch-editorial-heading stitch-editorial-heading-row">
                <div>
                  <p className="stitch-eyebrow">THE FIELD NOTES</p>
                  <h2>Helpful reads for every step.</h2>
                </div>
                <span className="stitch-guides-count">
                  {visibleGuides.length} practical guides
                </span>
              </div>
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
              <h2>Have a question we should cover?</h2>
              <p>
                Tell us what would help with your stay search. Email updates
                are not available yet.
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
