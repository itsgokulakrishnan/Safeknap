import Link from "next/link";
import {
  ArrowRight,
  CalendarRange,
  ChevronRight,
  CircleDollarSign,
  Compass,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

const principles = [
  {
    icon: CalendarRange,
    title: "True duration flexibility",
    description:
      "Choose the dates and length of stay that fit your plans. Confirm accepted durations and rates with the property.",
  },
  {
    icon: CircleDollarSign,
    title: "Upfront fee breakdown",
    description:
      "Compare published rent, deposits and food details, then verify every charge and term before you commit.",
  },
  {
    icon: MessageCircle,
    title: "Direct host requests",
    description:
      "Send a booking request to the property. It is an enquiry—not a reservation—and needs the property’s approval.",
  },
  {
    icon: MapPin,
    title: "Bengaluru-first context",
    description:
      "Explore neighbourhoods across Bengaluru and use the locality information to guide your search.",
  },
];

const neighbourhoods = [
  { name: "Indiranagar", image: "indiranagar.jpg", note: "Metro, studios & cafes" },
  { name: "Koramangala", image: "koramangala.jpg", note: "South-east Bengaluru" },
  { name: "HSR Layout", image: "hsr-layout.jpg", note: "Parks & residences" },
  { name: "Whitefield", image: "whitefield.jpg", note: "East Bengaluru" },
];

export default function AboutPage() {
  return (
    <div className="stitch-theme stitch-editorial-page stitch-about-page">
      <SiteHeader variant="stitch-editorial" />
      <main>
        <section className="stitch-editorial-hero stitch-about-hero">
          <div className="stitch-editorial-container stitch-about-hero-grid">
            <div className="stitch-about-hero-copy">
              <span className="stitch-about-hero-badge">
                <Compass size={14} aria-hidden="true" />
                About SAFekNAP · Built for Bengaluru
              </span>
              <h1>Rethinking how Bengaluru finds flexible, transparent stays</h1>
              <p className="stitch-editorial-lede">
                Compare published property details, room options and costs in
                one place. Send an enquiry to confirm current availability,
                accepted stay lengths and final terms with the property.
              </p>
              <div className="stitch-about-hero-actions">
                <Link className="stitch-primary-button" href="/pgs?city=Bengaluru">
                  Browse Bengaluru Stays <ChevronRight size={17} aria-hidden="true" />
                </Link>
                <Link className="stitch-light-button" href="/contact">
                  Talk to our team
                </Link>
              </div>
            </div>
            <div
              className="stitch-about-hero-image"
              role="img"
              aria-label="Illustrative shared accommodation photography"
              style={{ backgroundImage: "url('/images/stitch-current/hero.jpg')" }}
            />
          </div>
        </section>

        <section className="stitch-editorial-section stitch-about-principles">
          <div className="stitch-editorial-container">
            <div className="stitch-editorial-heading">
              <p className="stitch-eyebrow">OUR APPROACH</p>
              <h2>Designed around clarity, not guesswork</h2>
              <p>
                Finding a short or longer stay can mean unclear terms and
                scattered conversations. We bring the important published
                information together and keep the request process explicit.
              </p>
            </div>
            <div className="stitch-about-principle-grid">
              {principles.map(({ icon: Icon, title, description }) => (
                <article className="stitch-about-principle" key={title}>
                  <span className="stitch-about-principle-icon">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="stitch-editorial-section stitch-about-neighbourhoods">
          <div className="stitch-editorial-container">
            <div className="stitch-editorial-heading stitch-editorial-heading-row">
              <div>
                <p className="stitch-eyebrow">WHERE WE FOCUS</p>
                <h2>Rooted in Bengaluru&apos;s key neighbourhoods</h2>
              </div>
              <Link className="stitch-text-link" href="/locations">
                Explore all localities <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="stitch-about-neighbourhood-grid">
              {neighbourhoods.map((neighbourhood) => (
                <Link
                  className="stitch-about-neighbourhood"
                  href={`/pgs?city=Bengaluru&locality=${encodeURIComponent(neighbourhood.name)}`}
                  key={neighbourhood.name}
                >
                  <span
                    className="stitch-about-neighbourhood-image"
                    role="img"
                    aria-label={`Illustrative ${neighbourhood.name} neighbourhood photography`}
                    style={{
                      backgroundImage: `url('/images/stitch-current/${neighbourhood.image}')`,
                    }}
                  />
                  <span className="stitch-about-neighbourhood-copy">
                    <span>{neighbourhood.note}</span>
                    <strong>{neighbourhood.name}</strong>
                    <span className="stitch-card-link">
                      Explore stays <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="stitch-editorial-section stitch-about-requests">
          <div className="stitch-editorial-container stitch-about-requests-grid">
            <div className="stitch-about-request-row">
              <div className="stitch-about-request-copy">
                <p className="stitch-eyebrow">HOW REQUESTS WORK</p>
                <h2>Request-first booking for accurate room availability</h2>
                <p>
                  Property teams manage their own room availability. A request
                  gives them your dates and room preferences so they can respond
                  with current information.
                </p>
                <ol>
                  <li><span>01</span><strong>Choose a stay and room option</strong></li>
                  <li><span>02</span><strong>Send your dates and enquiry</strong></li>
                  <li><span>03</span><strong>Confirm details with the property</strong></li>
                </ol>
                <p className="stitch-about-request-note">
                  A request does not reserve a room or confirm a booking.
                </p>
              </div>
              <div
                className="stitch-about-request-image"
                role="img"
                aria-label="Illustrative PG room photography"
                style={{ backgroundImage: "url('/images/stitch-current/private-studio.jpg')" }}
              />
            </div>
            <div className="stitch-about-partnership">
              <div className="stitch-about-partnership-copy">
                <p className="stitch-eyebrow">PARTNER WITH US</p>
                <h2>Operate a PG, hostel, or serviced residence in Bengaluru?</h2>
                <p>
                  Learn how to share accurate property, room and pricing
                  information with Safeknap.
                </p>
                <div className="stitch-about-partnership-actions">
                  <Link className="stitch-primary-button" href="/owners">
                    Contact onboarding team <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link className="stitch-text-link" href="/guides">
                    Read Bengaluru living guides <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <div
                className="stitch-about-partnership-image"
                role="img"
                aria-label="Illustrative shared dining and lounge space"
                style={{ backgroundImage: "url('/images/stitch-current/relocation.jpg')" }}
              />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter variant="stitch" />
    </div>
  );
}
