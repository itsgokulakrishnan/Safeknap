import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, BookOpen, Clock3 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  getGuideBySlug,
  guideCategories,
  guides,
} from "@/lib/guides";

type GuidePageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return guides.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: GuidePageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);

  if (!guide) {
    return { title: "Guide not found | Safeknap" };
  }

  return {
    title: `${guide.title} | Safeknap Guides`,
    description: guide.description,
    openGraph: {
      title: guide.title,
      description: guide.description,
      images: [guide.image],
    },
  };
}

export default function GuideArticlePage({ params }: GuidePageProps) {
  return (
    <div className="stitch-theme stitch-editorial-page stitch-guides-article-page">
      <SiteHeader />
      <main>
        <Suspense fallback={<GuideArticleLoading />}>
          <GuideArticleContent params={params} />
        </Suspense>
      </main>
      <SiteFooter variant="stitch" />
    </div>
  );
}

async function GuideArticleContent({ params }: GuidePageProps) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  const relatedGuides = guide.relatedSlugs
    .map((relatedSlug) => getGuideBySlug(relatedSlug))
    .filter((relatedGuide) => relatedGuide !== undefined);

  return (
    <>
        <section className="stitch-guides-article-hero">
          <div className="stitch-editorial-container">
            <nav className="stitch-guides-breadcrumbs" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/guides">Guides</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{guideCategories[guide.category]}</span>
            </nav>
            <p className="stitch-guides-article-category">
              {guideCategories[guide.category]}
            </p>
            <h1>{guide.title}</h1>
            <p className="stitch-guides-article-lede">{guide.description}</p>
            <div className="stitch-guides-article-meta">
              <span>
                <BookOpen size={16} aria-hidden="true" />
                Safeknap Guide
              </span>
              <span>
                <Clock3 size={16} aria-hidden="true" />
                {guide.readingTime}
              </span>
            </div>
          </div>
        </section>

        <div className="stitch-editorial-container stitch-guides-article-layout">
          <aside className="stitch-guides-article-sidebar">
            <Link className="stitch-guides-back-link" href="/guides">
              <ArrowLeft size={15} aria-hidden="true" />
              All guides
            </Link>
            <nav aria-label="In this guide">
              <h2>In this guide</h2>
              <ol>
                <li>
                  <a href="#key-takeaways">Key takeaways</a>
                </li>
                {guide.sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.title}</a>
                  </li>
                ))}
              </ol>
            </nav>
            <Link className="stitch-guides-sidebar-cta" href={guide.nextStep.href}>
              {guide.nextStep.label}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </aside>

          <article className="stitch-guides-article">
            <div
              className="stitch-guides-article-cover"
              role="img"
              aria-label={`Illustrative photography for ${guide.title}`}
              style={{ backgroundImage: `url('${guide.image}')` }}
            />

            <section
              className="stitch-guides-takeaways"
              id="key-takeaways"
              aria-labelledby="guide-takeaways-heading"
            >
              <h2 id="guide-takeaways-heading">Key takeaways</h2>
              <ul>
                {guide.takeaways.map((takeaway) => (
                  <li key={takeaway}>{takeaway}</li>
                ))}
              </ul>
            </section>

            {guide.sections.map((section) => (
              <section
                className="stitch-guides-article-section"
                id={section.id}
                key={section.id}
              >
                <h2>{section.title}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.bullets && (
                  <ul>
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            <aside className="stitch-guides-article-note">
              <strong>Before you decide</strong>
              <p>
                Listing details can change. Confirm availability, the final
                amount and the relevant terms directly with the property before
                making a payment.
              </p>
            </aside>

            <section className="stitch-guides-article-cta">
              <div>
                <h2>Ready to compare your options?</h2>
                <p>Browse stays and confirm the details that matter to you.</p>
              </div>
              <Link href={guide.nextStep.href}>
                {guide.nextStep.label}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </section>

            {relatedGuides.length > 0 && (
              <section
                className="stitch-guides-related"
                aria-labelledby="related-guides-heading"
              >
                <h2 id="related-guides-heading">Related guides</h2>
                <div>
                  {relatedGuides.map((relatedGuide) => (
                    <Link
                      href={`/guides/${relatedGuide.slug}`}
                      key={relatedGuide.slug}
                    >
                      <span>{guideCategories[relatedGuide.category]}</span>
                      <strong>{relatedGuide.title}</strong>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </article>
        </div>
    </>
  );
}

function GuideArticleLoading() {
  return (
    <section className="stitch-editorial-section" aria-label="Loading guide">
      <div className="stitch-editorial-container" role="status">
        Loading guide…
      </div>
    </section>
  );
}
