import type { Metadata } from "next";
import { ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { neighbourhoods } from "@/lib/discovery-content";

export const metadata: Metadata = {
  title: "Bengaluru PG locations | Safeknap",
  description:
    "Explore Bengaluru neighbourhoods for your PG search and compare the areas that fit your daily routine.",
};

export default function LocationsPage() {
  return (
    <>
      <SiteHeader />
      <main className="discovery-page">
        <section className="discovery-hero">
          <p className="eyebrow">BENGALURU, AREA BY AREA</p>
          <h1>Start with the place<br />you want to <em>call home.</em></h1>
          <p>
            Every neighbourhood has a different rhythm. Explore the areas in
            our Bengaluru-first guide, then search PG listings by locality.
          </p>
          <Link className="discovery-button discovery-button-primary" href="/pgs?city=Bengaluru">
            <MapPin size={17} aria-hidden="true" />
            Explore Bengaluru PGs
          </Link>
        </section>

        <section className="discovery-section" aria-labelledby="location-heading">
          <div className="discovery-section-heading">
            <div>
              <p className="eyebrow">A GOOD PLACE TO BEGIN</p>
              <h2 id="location-heading">Bengaluru neighbourhoods</h2>
            </div>
            <p>
              Local areas are starting points for your search, not guarantees
              that a live room is available there.
            </p>
          </div>
          <div className="location-page-grid">
            {neighbourhoods.map((area, index) => (
              <Link
                className="location-page-card"
                href={`/pgs?city=Bengaluru&locality=${encodeURIComponent(area.name)}`}
                key={area.name}
              >
                <div
                  className="location-page-image"
                  role="img"
                  aria-label={`Illustrative neighbourhood image for ${area.name}`}
                  style={{ backgroundImage: `url("${area.image}")` }}
                >
                  <span>0{index + 1}</span>
                </div>
                <div className="location-page-card-copy">
                  <div>
                    <h3>{area.name}</h3>
                    <p>{area.note}</p>
                  </div>
                  <ArrowRight size={18} aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
          <p className="discovery-disclaimer">
            Bengaluru is the first market. Sample listings are clearly marked;
            photographs and area descriptions are illustrative.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
