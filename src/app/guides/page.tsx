import type { Metadata } from "next";
import { ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { guideCategories, guides } from "@/lib/guides";

export const metadata: Metadata = {
  title: "Practical guides to staying in Bengaluru | Safeknap",
  description:
    "Practical guides for comparing PG rooms, understanding costs, choosing a Bengaluru neighbourhood and sending an enquiry.",
};

const categories = [
  { slug: "all", label: "All Guides" },
  ...Object.entries(guideCategories).map(([slug, label]) => ({ slug, label })),
] as const;

export default function GuidesPage(props: PageProps<"/guides">) {
  return (
    <div className="stitch-theme stitch-editorial-page stitch-guides-page">
      <SiteHeader />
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
  const matchingGuides = guides.filter(
    (guide) => selectedCategory === "all" || guide.category === selectedCategory,
  );
  const [featuredGuide, ...articleGuides] = matchingGuides;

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
              Straightforward advice on neighbourhoods, renting, student stays
              and planning a move to Bengaluru.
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

      {featuredGuide && (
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
                  <span>{featuredGuide.readingTime}</span>
                </div>
                <h2>{featuredGuide.title}</h2>
                <p>{featuredGuide.description}</p>
                <Link
                  className="stitch-primary-button stitch-guides-feature-link"
                  href={`/guides/${featuredGuide.slug}`}
                >
                  Read the guide
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </section>
      )}

      {articleGuides.length > 0 && (
        <section className="stitch-editorial-section stitch-guides-list-section">
          <div className="stitch-editorial-container">
            <div className="stitch-guides-grid">
              {articleGuides.map((guide) => (
                <article className="stitch-guides-card" key={guide.slug}>
                  <div
                    className="stitch-guides-card-image"
                    role="img"
                    aria-label={`Illustrative photography for ${guide.title}`}
                    style={{ backgroundImage: `url('${guide.image}')` }}
                  />
                  <div className="stitch-guides-card-copy">
                    <span className="stitch-guides-card-meta">
                      {guideCategories[guide.category]} · {guide.readingTime}
                    </span>
                    <h3>{guide.title}</h3>
                    <p>{guide.description}</p>
                    <Link
                      className="stitch-text-link"
                      href={`/guides/${guide.slug}`}
                    >
                      Read the guide
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {!featuredGuide && (
        <section className="stitch-editorial-section">
          <div className="stitch-editorial-container stitch-guides-empty">
            <h2>No guides in this topic yet</h2>
            <p>Browse all of our practical Bengaluru living guides instead.</p>
            <Link className="stitch-text-link" href="/guides">
              View all guides <ArrowRight size={15} aria-hidden="true" />
            </Link>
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
