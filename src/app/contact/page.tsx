import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CircleHelp,
  MapPin,
  MessageSquareText,
} from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ContactEnquiryForm } from "./contact-enquiry-form";

export const metadata: Metadata = {
  title: "Contact SAFekNAP | Guest and property enquiries",
  description:
    "Contact SAFekNAP about a stay, booking enquiry or property partnership in Bengaluru.",
};

const questions = [
  {
    question: "Can I visit a PG before booking?",
    answer:
      "You can ask the property whether a visit is possible. Safeknap does not schedule visits or confirm a room on the property’s behalf.",
  },
  {
    question: "How fast do hosts reply?",
    answer:
      "Response times vary by property. An enquiry is not a reservation, so confirm current availability and terms directly before making plans.",
  },
  {
    question: "Are group bookings supported?",
    answer:
      "You can include your group size and room needs in an enquiry. The property must confirm suitable rooms and availability.",
  },
];

export default function ContactPage() {
  const supportEmail = process.env.PUBLIC_CONTACT_EMAIL?.trim() || undefined;

  return (
    <div className="stitch-theme stitch-editorial-page stitch-contact-page">
      <SiteHeader variant="stitch-editorial" />
      <main>
        <section className="stitch-contact-hero">
          <div className="stitch-editorial-container stitch-contact-hero-inner">
            <div className="stitch-contact-copy">
              <p className="stitch-eyebrow">BENGALURU GUEST &amp; HOST DESK</p>
              <h1>Get in touch with SAFekNAP</h1>
              <p className="stitch-editorial-lede">
                Questions about a stay duration, deposit terms, or listing your
                PG or co-living property in Bengaluru? Send an enquiry below.
              </p>
            </div>
            <aside className="stitch-contact-hero-panel">
              <span className="stitch-contact-hero-icon">
                <MapPin size={22} aria-hidden="true" />
              </span>
              <div>
                <strong>Guest and property support</strong>
                <p>
                  For a specific property, send your request from its listing
                  page so the property can confirm current details.
                </p>
                <Link href="/pgs?city=Bengaluru">
                  Browse Bengaluru stays <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </aside>
          </div>
        </section>

        <section className="stitch-contact-content">
          <div className="stitch-editorial-container stitch-contact-content-grid">
            <div className="stitch-contact-form-column">
              <p className="stitch-eyebrow">CONTACT &amp; ENQUIRIES</p>
              <h2>Send us a message</h2>
              <ContactEnquiryForm supportEmail={supportEmail} />
            </div>
            <div className="stitch-contact-desks">
              <article className="stitch-contact-desk">
                <span className="stitch-contact-info-icon">
                  <MessageSquareText size={20} aria-hidden="true" />
                </span>
                <div>
                  <h3>Guest Support Desk</h3>
                  <p>
                    Need help with an enquiry? Sign in to review the requests
                    you have submitted.
                  </p>
                  <Link href="/account">
                    View my enquiries <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
              <article className="stitch-contact-desk">
                <span className="stitch-contact-info-icon">
                  <Building2 size={20} aria-hidden="true" />
                </span>
                <div>
                  <h3>Host Onboarding Desk</h3>
                  <p>
                    Owner management tools are a future phase. Learn what
                    property information Safeknap plans to support.
                  </p>
                  <Link href="/owners">
                    Property owner information <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
              <article className="stitch-contact-desk">
                <span className="stitch-contact-info-icon">
                  <CircleHelp size={20} aria-hidden="true" />
                </span>
                <div>
                  <h3>Before you reach out</h3>
                  <p>
                    Read practical guidance about room visits, costs and
                    property enquiries.
                  </p>
                  <Link href="/guides">
                    Read renting guides <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="stitch-contact-faq">
          <div className="stitch-editorial-container stitch-contact-faq-layout">
            <div>
              <p className="stitch-eyebrow">QUICK CLARITY</p>
              <h2>Common questions before reaching out</h2>
            </div>
            <div className="stitch-contact-faq-list">
              {questions.map(({ question, answer }) => (
                <details key={question}>
                  <summary>{question}<span aria-hidden="true">+</span></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter variant="stitch" />
    </div>
  );
}
