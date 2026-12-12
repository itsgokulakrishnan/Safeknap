import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Privacy policy | Safeknap",
  description: "How Safeknap handles information submitted through the platform.",
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="legal-page">
        <p className="eyebrow">LEGAL / PRIVACY</p>
        <h1>Your information,<br /><em>handled thoughtfully.</em></h1>
        <p className="legal-intro">
          This draft explains the information used by the current Safeknap
          discovery and enquiry experience. It must be reviewed and completed
          by qualified counsel before commercial launch.
        </p>
        <section>
          <h2>Information you provide</h2>
          <p>
            When you submit a property enquiry, the platform collects your
            name, email address, mobile number, selected room option, requested
            move-in date, expected stay and any message you include. Enquiries
            are stored with the property and room details shown when you sent
            the request.
          </p>
        </section>
        <section>
          <h2>How it is used</h2>
          <p>
            Enquiry information is used to record and display your request to
            the platform operator and, when an owner-notification workflow is
            enabled, to route it to the relevant property. The current release
            does not automatically notify property owners, process payments or
            confirm reservations.
          </p>
        </section>
        <section>
          <h2>Service and security data</h2>
          <p>
            The enquiry endpoint uses a keyed, one-way hash of your email and,
            when available, your network address to enforce request limits.
            The raw email and network address are not stored in the rate-limit
            record. Hosting and database providers may process technical data
            needed to operate the service.
          </p>
        </section>
        <section>
          <h2>Your choices and contact</h2>
          <p>
            The production service must provide a working channel for access,
            correction, deletion and privacy questions before collecting
            customer information. Contact details are shown on the Contact
            page when configured for this deployment.
          </p>
        </section>
        <p className="legal-disclaimer">
          This page is informational and is not legal advice. Add the final
          operator identity, retention periods, applicable rights, grievance
          contact and legally required disclosures before launch.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
