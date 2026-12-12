import type { Metadata } from "next";
import { ArrowRight, BadgeCheck, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "About Safeknap | A clearer way to find a PG",
  description:
    "Learn about Safeknap's approach to making PG discovery clearer, more useful and more honest for people moving to Bengaluru.",
};

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className="editorial-page">
        <section className="editorial-hero">
          <p className="eyebrow">A PLACE TO BEGIN</p>
          <h1>Finding a home<br />should feel <em>clearer.</em></h1>
          <p>
            Safeknap is being built around a simple idea: choosing a PG deserves
            better information, a thoughtful search and an honest next step.
          </p>
        </section>
        <section className="editorial-content">
          <div className="editorial-lead">
            <p className="eyebrow">OUR POINT OF VIEW</p>
            <h2>More than a pin<br />on a map.</h2>
          </div>
          <div className="editorial-copy">
            <p>
              A room is part of a bigger decision. Your neighbourhood, commute,
              budget, sharing arrangement and house rules all shape what
              everyday life will feel like.
            </p>
            <p>
              We are building a Bengaluru-first discovery experience that
              presents those details together. As the platform grows, its
              location model is designed to support more cities across India.
            </p>
          </div>
        </section>
        <section className="principle-grid" aria-label="Our principles">
          <article>
            <span><Search size={19} /></span>
            <p className="eyebrow">01 / USEFUL DISCOVERY</p>
            <h2>Find the right fit.</h2>
            <p>Search by place, price, room setup and the details that matter to your stay.</p>
          </article>
          <article>
            <span><BadgeCheck size={19} /></span>
            <p className="eyebrow">02 / CLEAR DETAILS</p>
            <h2>Know what is known.</h2>
            <p>Published room information and recent availability checks are kept distinct.</p>
          </article>
          <article>
            <span><ShieldCheck size={19} /></span>
            <p className="eyebrow">03 / HONEST NEXT STEPS</p>
            <h2>Ask before you commit.</h2>
            <p>An enquiry is only a request. A property must approve it before a stay is confirmed.</p>
          </article>
        </section>
        <section className="editorial-cta">
          <p className="eyebrow">START WITH BENGALURU</p>
          <h2>Your next chapter<br /><em>starts with a search.</em></h2>
          <Link className="text-link" href="/pgs?city=Bengaluru">
            Explore homes <ArrowRight size={16} />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
