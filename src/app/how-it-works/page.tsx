import type { Metadata } from "next";
import { ArrowRight, CalendarDays, ClipboardCheck, Search } from "lucide-react";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "How Safeknap works | Search, compare and enquire",
  description:
    "Learn how to search Bengaluru PG listings, compare room details and send a request without mistaking it for a confirmed booking.",
};

const steps = [
  {
    number: "01",
    icon: Search,
    title: "Search around your life",
    description:
      "Choose a Bengaluru neighbourhood, budget, room sharing and move-in date. Use the filters to narrow down what you want to compare.",
  },
  {
    number: "02",
    icon: ClipboardCheck,
    title: "Compare the full picture",
    description:
      "Review property details separately from room options, including rent, deposit, occupancy, amenities, food and house rules.",
  },
  {
    number: "03",
    icon: CalendarDays,
    title: "Send a stay request",
    description:
      "Share your move-in date and stay preferences. The property must review your enquiry and confirm availability and terms with you.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <SiteHeader />
      <main className="discovery-page">
        <section className="discovery-hero">
          <p className="eyebrow">A CLEARER WAY TO BEGIN</p>
          <h1>Search. Compare.<br /><em>Then decide.</em></h1>
          <p>
            Finding a PG is a big decision. Safeknap brings the search and
            property details together, while keeping the next step honest.
          </p>
          <Link className="discovery-button discovery-button-primary" href="/pgs?city=Bengaluru">
            Start exploring <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </section>

        <section className="discovery-section" aria-label="How the process works">
          <div className="how-step-grid">
            {steps.map(({ number, icon: Icon, title, description }) => (
              <article className="how-step-card" key={number}>
                <span className="how-step-number">{number}</span>
                <span className="how-step-icon"><Icon size={20} aria-hidden="true" /></span>
                <h2>{title}</h2>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="request-truth-panel">
          <p className="eyebrow">IMPORTANT TO KNOW</p>
          <h2>An enquiry is a request,<br />not a confirmed booking.</h2>
          <p>
            Do not treat a room category as live availability. Wait for the
            property to respond, then confirm the current room, total charges,
            deposit and written terms directly before making a commitment.
          </p>
          <Link className="text-link" href="/guides">
            Read the PG search guides <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
