import type { Metadata } from "next";
import { ArrowRight, BookOpen } from "lucide-react";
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
    category: ["neighbourhoods"],
    title: "Moving to Bengaluru: Choosing between Indiranagar, Koramangala, HSR & Whitefield",
    description:
      "Compare Metro Purple Line access, typical PG and co-living monthly budgets, and daily commute trade-offs before picking your neighbourhood.",
    image: "/images/stitch-current/indiranagar.jpg",
    action: "Explore these localities",
    href: "/pgs?city=Bengaluru",
  },
  {
    number: "02",
    category: ["renting-tips"],
    title:
      "Understanding PG security deposits, notice periods & electricity terms",
    description:
      "A straightforward checklist of questions to verify before paying a token or booking deposit in Bengaluru.",
    image: "/images/stitch-current/serviced-suite.jpg",
    action: "Ask our support desk",
    href: "/contact",
  },
  {
    number: "03",
    category: ["flexible-stays"],
    title: "Daily vs weekly vs monthly: When each stay plan saves you money",
    description:
      "Why a 2-week Bengaluru visit or onboarding sprint often costs less in a weekly co-living plan than a hotel.",
    image: "/images/stitch-current/professionals.jpg",
    action: "Compare flexible plans",
    href: "/pgs?city=Bengaluru",
  },
  {
    number: "04",
    category: ["student-living"],
    title: "Student stay guide: Jayanagar, Koramangala & Bannerghatta Road",
    description:
      "Balancing meal plans, quiet study corners, and Green Line Metro access near Bengaluru's major campuses.",
    image: "/images/stitch-current/students.jpg",
    action: "Browse student PGs",
    href: "/pgs?city=Bengaluru",
  },
  {
    number: "05",
    category: ["neighbourhoods"],
    title: "Living along Namma Metro Purple Line: Whitefield to Indiranagar",
    description:
      "How the extended Purple Line changes where tech professionals can comfortably live without Outer Ring Road traffic.",
    image: "/images/stitch-current/whitefield.jpg",
    action: "View Whitefield stays",
    href: "/pgs?city=Bengaluru&locality=Whitefield",
  },
  {
    number: "06",
    category: ["flexible-stays"],
    title: "Co-living vs serviced apartments vs PGs: Which fits your stay?",
    description:
      "Compare privacy, kitchen access, housekeeping, and community spaces across Bengaluru's four main stay formats.",
    image: "/images/stitch-current/hostel.jpg",
    action: "See how Safeknap curates",
    href: "/about",
  },
  {
    number: "07",
    category: ["renting-tips"],
    title: "First-week Bengaluru arrival checklist for newcomers",
    description:
      "From booking a 7-night bridge stay while touring neighbourhoods to setting up local transit cards.",
    image: "/images/stitch-current/koramangala.jpg",
    action: "Find a 7-night bridge stay",
    href: "/pgs?city=Bengaluru",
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
  const [featuredGuide, ...allArticleGuides] = guides;
  const articleGuides = allArticleGuides.filter(
    (guide) =>
      selectedCategory === "all" ||
      guide.category.some((category) => category === selectedCategory),
  );

  return (
    <>
        <section className="stitch-guides-hero">
          <div className="stitch-editorial-container stitch-guides-hero-inner">
            <div>
              <p className="stitch-guides-badge">
                <BookOpen size={15} aria-hidden="true" />
                <span>Safeknap Journal · Bengaluru Living Guides</span>
              </p>
              <h1>Practical guides to staying &amp; living in Bengaluru</h1>
              <p className="stitch-editorial-lede">
                Neighbourhood breakdowns, PG deposit checklists, Metro commute
                tips, and cost comparisons for daily, weekly, and monthly stays.
              </p>
            </div>
          </div>
          <nav className="stitch-guides-categories" aria-label="Article categories">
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
                <div className="stitch-guides-feature-meta">
                  <span>Featured guide</span>
                  <span>Sample article</span>
                </div>
                <h2>{featuredGuide.title}</h2>
                <p>{featuredGuide.description}</p>
                <Link
                  className="stitch-primary-button stitch-guides-feature-link"
                  href={featuredGuide.href}
                >
                  {featuredGuide.action}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </section>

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
                      <h3>{guide.title}</h3>
                      <p>{guide.description}</p>
                      <Link className="stitch-text-link" href={guide.href}>
                        {guide.action}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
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
              <h2>Get new Bengaluru neighbourhood guides</h2>
              <p>
                Email updates are not available yet. Contact us with a topic
                that would help with your stay search.
              </p>
            </div>
            <Link className="stitch-guides-newsletter-link" href="/contact">
              Suggest a guide topic <ArrowRight size={16} aria-hidden="true" />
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

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
