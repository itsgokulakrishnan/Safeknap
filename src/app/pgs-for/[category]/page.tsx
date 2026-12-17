import type { Metadata } from "next";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  getLifestyleSearchHref,
  lifestylePages,
} from "@/lib/discovery-content";

type LifestylePageProps = {
  params: Promise<{ category: string }>;
};

function getLifestylePage(category: string) {
  return Object.entries(lifestylePages).find(([slug]) => slug === category)?.[1];
}

export function generateStaticParams() {
  return Object.keys(lifestylePages).map((category) => ({ category }));
}

export async function generateMetadata({
  params,
}: LifestylePageProps): Promise<Metadata> {
  const { category } = await params;
  const page = getLifestylePage(category);
  if (!page) return { title: "PG stays by lifestyle | Safeknap" };

  return {
    title: `${page.navLabel} PGs in Bengaluru | Safeknap`,
    description: page.description,
  };
}

export default async function LifestylePage({ params }: LifestylePageProps) {
  const { category } = await params;
  const page = getLifestylePage(category);
  if (!page) notFound();

  return (
    <>
      <SiteHeader />
      <main
        className={`discovery-page${category === "students" ? " discovery-page-students" : ""}`}
      >
        <section className="discovery-hero">
          <p className="eyebrow">BENGALURU PG SEARCH / {page.audience}</p>
          <h1>{page.title}</h1>
          <p>{page.description}</p>
          <div className="discovery-button-row">
            <Link
              className="discovery-button discovery-button-primary"
              href={getLifestyleSearchHref(page.searchFilters)}
            >
              Explore matching PGs <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="discovery-button discovery-button-secondary" href="/locations">
              Browse locations
            </Link>
          </div>
          {category === "students" && (
            <div
              className="student-discovery-visual"
              role="img"
              aria-label="Illustrative student accommodation in Bengaluru"
            >
              <span className="student-discovery-label">STUDENT LIVING · BENGALURU</span>
              <div className="student-discovery-caption">
                <p>A clearer place to start</p>
                <strong>Room, rent and neighbourhood — all in view.</strong>
              </div>
            </div>
          )}
        </section>

        <section className="discovery-section lifestyle-details">
          <div className="discovery-section-heading">
            <div>
              <p className="eyebrow">COMPARE WHAT MATTERS</p>
              <h2>A clearer search, from the start.</h2>
            </div>
            <p>
              Use the published property details to decide what to ask. Always
              confirm current availability, charges and policies directly.
            </p>
          </div>
          <div className="lifestyle-benefits">
            {page.benefits.map((benefit, index) => (
              <article key={benefit}>
                <span>0{index + 1}</span>
                <Check size={18} aria-hidden="true" />
                <p>{benefit}</p>
              </article>
            ))}
          </div>
          <p className="discovery-disclaimer">
            Search results may include clearly labelled sample listings while
            the Bengaluru collection is being built. An enquiry is not a
            confirmed booking.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
