import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowUpRight, Mail } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Contact Safeknap",
  description: "Contact the Safeknap team about the PG discovery platform.",
};

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<ContactLoading />}>
        <ContactContent />
      </Suspense>
      <SiteFooter />
    </>
  );
}

async function ContactContent() {
  await connection();
  const supportEmail = process.env.PUBLIC_CONTACT_EMAIL?.trim();

  return (
    <main className="editorial-page contact-page">
      <section className="editorial-hero">
        <p className="eyebrow">WE&apos;RE HERE TO LISTEN</p>
        <h1>A good conversation<br />starts <em>right here.</em></h1>
        <p>
          Questions about finding a PG, a published property, or working
          with Safeknap? Get in touch with our team.
        </p>
      </section>
      <section className="contact-card">
        <span className="contact-icon"><Mail size={21} /></span>
        <div>
          <p className="eyebrow">GENERAL ENQUIRIES</p>
          {supportEmail ? (
            <>
              <h2>Write to us.</h2>
              <a href={`mailto:${supportEmail}`}>
                {supportEmail} <ArrowUpRight size={15} />
              </a>
            </>
          ) : (
            <>
              <h2>Support is not connected yet.</h2>
              <p>
                The team&apos;s public contact address has not been configured
                for this deployment. Please check back soon.
              </p>
            </>
          )}
        </div>
      </section>
      <p className="contact-footnote">
        For a property enquiry, use the contact information displayed on that
        property&apos;s page. Sending an enquiry does not confirm a booking.
      </p>
    </main>
  );
}

function ContactLoading() {
  return (
    <main className="editorial-page contact-page">
      <div className="service-state loading-state" role="status">
        <span className="loading-dot" />
        <p>Loading contact information…</p>
      </div>
    </main>
  );
}
