import type { Metadata } from "next";
import { ArrowRight, BookOpenCheck } from "lucide-react";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "PG search guides and checklist | Safeknap",
  description:
    "Practical checklists for comparing PG rooms, understanding costs, checking a neighbourhood and sending an enquiry.",
};

const guides = [
  {
    number: "01",
    title: "Before you visit a room",
    description:
      "Compare the room category with the actual room you see. Check ventilation, water, locks, storage, shared areas and whether the photos match the current space.",
    checklist: [
      "Ask which room and occupancy the quoted rent applies to.",
      "Check what is included: meals, Wi-Fi, laundry and utilities.",
      "Read visitor, entry-time and shared-space rules.",
    ],
  },
  {
    number: "02",
    title: "Understand the full monthly cost",
    description:
      "A monthly rent is only one part of your budget. Ask for the complete amount due before move-in and what happens if your plans change.",
    checklist: [
      "Confirm rent, deposit, advance and payment schedule.",
      "Ask whether food, electricity, maintenance or laundry cost extra.",
      "Get notice, cancellation and refund terms in writing.",
    ],
  },
  {
    number: "03",
    title: "Choose an area for your routine",
    description:
      "Look beyond a pin on a map. Think about your commute at the hours you travel and the everyday places you need nearby.",
    checklist: [
      "Check your route to work, campus or transit at a realistic time.",
      "Explore grocery, meals, pharmacy and laundry access.",
      "Visit the locality yourself where possible before committing.",
    ],
  },
  {
    number: "04",
    title: "Send a useful enquiry",
    description:
      "A clear request helps a property respond with the right information. It still does not reserve a bed or confirm your stay.",
    checklist: [
      "Share your preferred move-in date and expected stay length.",
      "Mention room sharing and any important requirements.",
      "Wait for explicit approval and verify the final terms directly.",
    ],
  },
];

const faqs = [
  {
    question: "Does an enquiry reserve a room?",
    answer:
      "No. It is a request for the property to respond. Your stay is not confirmed until the property approves it and you agree on the final details directly.",
  },
  {
    question: "Can I rely on a listing's room category for availability?",
    answer:
      "No. A room type describes an option, not a live bed count. Confirm current availability and the exact room with the property.",
  },
  {
    question: "Should I pay before the property confirms my stay?",
    answer:
      "Do not pay based only on an enquiry or a sample listing. Confirm the property, availability, full charges and written terms directly first.",
  },
];

export default function GuidesPage() {
  return (
    <>
      <SiteHeader />
      <main className="discovery-page">
        <section className="discovery-hero">
          <p className="eyebrow">THE SAFEKNAP FIELD GUIDE</p>
          <h1>Make the details<br />part of your <em>decision.</em></h1>
          <p>
            A practical starting point for comparing PGs, asking better
            questions and feeling more prepared before you commit.
          </p>
          <Link className="discovery-button discovery-button-primary" href="/pgs?city=Bengaluru">
            Search Bengaluru PGs <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </section>

        <section className="discovery-section guide-section">
          <div className="discovery-section-heading">
            <div>
              <p className="eyebrow">BEFORE YOU DECIDE</p>
              <h2>Four useful checklists.</h2>
            </div>
            <BookOpenCheck size={25} aria-hidden="true" />
          </div>
          <div className="guide-grid">
            {guides.map((guide) => (
              <article className="guide-card" key={guide.number}>
                <span>{guide.number} / FIELD NOTE</span>
                <h3>{guide.title}</h3>
                <p>{guide.description}</p>
                <ul>
                  {guide.checklist.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="discovery-section guide-faq" id="questions">
          <div className="discovery-section-heading">
            <div>
              <p className="eyebrow">GOOD QUESTIONS, STRAIGHT ANSWERS</p>
              <h2>Before you send a request.</h2>
            </div>
            <Link className="text-link" href="/contact">
              Contact Safeknap <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="guide-faq-list">
            {faqs.map((faq) => (
              <details key={faq.question}>
                <summary>{faq.question}<span aria-hidden="true">+</span></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
