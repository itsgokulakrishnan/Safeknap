import type { Metadata } from "next";
import { ArrowRight, Building2, ClipboardList, Image } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "For PG owners | Partner with Safeknap",
  description:
    "Learn about Safeknap's Bengaluru-first PG owner partnerships and what property information to prepare.",
};

const preparation = [
  {
    icon: Building2,
    title: "Property and location",
    description: "Property name, full address, locality and the right person to contact.",
  },
  {
    icon: Image,
    title: "Rooms and facilities",
    description: "Current room photos, occupancy, amenities, food and house rules.",
  },
  {
    icon: ClipboardList,
    title: "Clear pricing",
    description: "Monthly rent, deposit, included costs, move-in terms and availability updates.",
  },
];

export default function OwnersPage() {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<OwnersLoading />}>
        <OwnersContent />
      </Suspense>
      <SiteFooter />
    </>
  );
}

async function OwnersContent() {
  await connection();
  const supportEmail = process.env.PUBLIC_CONTACT_EMAIL?.trim();
  const ownerEmailHref = supportEmail
    ? `mailto:${supportEmail}?subject=${encodeURIComponent("Safeknap owner partnership")}`
    : undefined;

  return (
    <main className="discovery-page">
      <section className="discovery-hero">
        <p className="eyebrow">FOR PG OWNERS / BENGALURU FIRST</p>
        <h1>Good homes deserve<br />to be <em>found.</em></h1>
        <p>
          Safeknap is building a clearer way for people to discover PG
          accommodation. We&apos;re preparing the first owner partnerships
          around accurate property and room information.
        </p>
        <div className="discovery-button-row">
          {ownerEmailHref ? (
            <a className="discovery-button discovery-button-primary" href={ownerEmailHref}>
              Talk to Safeknap <ArrowRight size={17} aria-hidden="true" />
            </a>
          ) : (
            <p className="owner-contact-unavailable" role="status">
              Owner enquiries aren&apos;t connected in this deployment yet.
            </p>
          )}
          <span className="owner-launch-note">OWNER PORTAL NOT OPEN YET</span>
        </div>
      </section>

      <section className="discovery-section">
        <div className="discovery-section-heading">
          <div>
            <p className="eyebrow">PREPARE THE RIGHT DETAILS</p>
            <h2>Help future residents decide with confidence.</h2>
          </div>
          <p>
            Complete, current information helps residents compare their
            options. Do not send sensitive documents until a secure process
            is available.
          </p>
        </div>
        <div className="owner-preparation-grid">
          {preparation.map(({ icon: Icon, title, description }) => (
            <article key={title}>
              <span><Icon size={20} aria-hidden="true" /></span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="request-truth-panel owner-truth-panel">
        <p className="eyebrow">WHERE WE ARE TODAY</p>
        <h2>Owner tools are a future phase.</h2>
        <p>
          The owner management application is not available yet. This page
          explains the planned partnership; it does not create a listing or
          promise an owner account. For now, you can contact the team with
          general questions.
        </p>
        <Link className="text-link" href="/contact">
          Visit contact information <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}

function OwnersLoading() {
  return (
    <main className="discovery-page">
      <section className="discovery-hero">
        <p className="eyebrow">FOR PG OWNERS / BENGALURU FIRST</p>
        <p role="status" aria-live="polite">Loading owner information…</p>
      </section>
    </main>
  );
}
