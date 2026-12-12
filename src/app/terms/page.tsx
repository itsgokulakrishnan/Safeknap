import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Terms of use | Safeknap",
  description: "Terms for using the Safeknap PG discovery and enquiry platform.",
};

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="legal-page">
        <p className="eyebrow">LEGAL / TERMS</p>
        <h1>Clear expectations<br /><em>from the beginning.</em></h1>
        <p className="legal-intro">
          These draft terms describe the current discovery and enquiry
          experience. They require review by qualified counsel and completion
          with the operating entity&apos;s details before commercial launch.
        </p>
        <section>
          <h2>What Safeknap provides</h2>
          <p>
            Safeknap provides tools to discover published PG property information
            and contact a property about a potential stay. Listings and room
            details are supplied for discovery; availability must be confirmed
            with the property before making travel or payment decisions.
          </p>
        </section>
        <section>
          <h2>Enquiries are not reservations</h2>
          <p>
            Submitting an enquiry sends a non-binding request. It does not
            reserve a room, create a confirmed booking or authorize a payment.
            A stay is only confirmed after the property has reviewed and
            explicitly approved it and the parties have agreed on applicable
            terms directly.
          </p>
        </section>
        <section>
          <h2>Property information</h2>
          <p>
            Property representatives are responsible for the accuracy and
            currency of information they provide. Safeknap will distinguish
            recently verified availability from unknown or stale information,
            but users should confirm important details with the property.
          </p>
        </section>
        <section>
          <h2>Using the service</h2>
          <p>
            Provide accurate contact details, use the enquiry service for
            genuine accommodation requests and do not misuse or disrupt the
            platform. The service may change as the product develops.
          </p>
        </section>
        <p className="legal-disclaimer">
          These draft terms are not a substitute for legal review. Add the
          operator&apos;s legal identity, governing law, dispute process,
          cancellation terms, limitation language and support contact before
          launch.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
