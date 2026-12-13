import Link from "next/link";
import { cacheLife } from "next/cache";
import { ArrowUpRight } from "lucide-react";

export function SiteFooter({
  variant = "default",
}: {
  variant?: "default" | "stitch" | "stitch-search";
}) {
  if (variant === "stitch") {
    return <StitchSiteFooter />;
  }
  if (variant === "stitch-search") {
    return (
      <footer className="stitch-search-footer">
        <span>SAFekNAP · Bengaluru Accommodation Discovery</span>
        <span>Availability requires property confirmation · Enquiries are not bookings</span>
      </footer>
    );
  }

  return (
    <footer className="site-footer">
      <Link className="wordmark footer-wordmark" href="/" aria-label="Safeknap home">
        <span className="wordmark-mark" aria-hidden="true">S</span>
        <span>Safeknap</span><span className="wordmark-period">.</span>
      </Link>
      <p>A more considered way to find your place in Bengaluru.</p>
      <div className="footer-bottom">
        <span>© Safeknap. Made for the next chapter.</span>
        <Link href="/pgs">Explore homes <ArrowUpRight size={14} /></Link>
        <Link href="/locations">Locations</Link>
        <Link href="/how-it-works">How it works</Link>
        <Link href="/guides">Guides</Link>
        <Link href="/account">My account</Link>
        <Link href="/owners">For owners</Link>
        <Link href="/about">About</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <span className="footer-note">A clearer way to find your next PG.</span>
      </div>
    </footer>
  );
}

async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

async function StitchSiteFooter() {
  const currentYear = await getCurrentYear();

  return (
    <footer className="site-footer stitch-site-footer">
      <div className="stitch-footer-grid">
        <div className="stitch-footer-brand">
          <Link className="wordmark footer-wordmark" href="/" aria-label="Safeknap home">
            <span className="wordmark-mark" aria-hidden="true">S</span>
            <span>SAFekNAP</span>
            <span className="wordmark-period">.</span>
          </Link>
          <p>
            Flexible PG and co-living discovery, starting with Bengaluru.
          </p>
        </div>
        <div className="stitch-footer-column">
          <h3>Stay Durations</h3>
          <Link href="/pgs?city=Bengaluru&stayMode=daily">Daily stay search</Link>
          <Link href="/pgs?city=Bengaluru&stayMode=weekly">Weekly stay search</Link>
          <Link href="/pgs?city=Bengaluru&stayMode=monthly">Monthly stay search</Link>
          <Link href="/pgs?city=Bengaluru&stayMode=long_term">Long-term stay search</Link>
        </div>
        <div className="stitch-footer-column">
          <h3>Bengaluru Hubs</h3>
          <Link href="/pgs?city=Bengaluru&locality=Indiranagar">Indiranagar &amp; Domlur</Link>
          <Link href="/pgs?city=Bengaluru&locality=Koramangala">Koramangala &amp; HSR Layout</Link>
          <Link href="/pgs?city=Bengaluru&locality=Whitefield">Whitefield &amp; Bellandur</Link>
          <Link href="/pgs?city=Bengaluru&locality=Jayanagar">Jayanagar &amp; BTM Layout</Link>
        </div>
        <div className="stitch-footer-column">
          <h3>Company &amp; Guides</h3>
          <Link href="/about">About SAFekNAP</Link>
          <Link href="/guides">Bengaluru living guides</Link>
          <Link href="/contact">Contact Support</Link>
          <Link href="/owners">List Your Property</Link>
        </div>
        <div className="stitch-footer-column">
          <h3>Bengaluru Desk</h3>
          <p>Neighbourhood-first discovery for flexible stays across Bengaluru.</p>
          <Link href="/locations">Browse localities</Link>
          <Link href="/pgs?city=Bengaluru">Explore published stays</Link>
        </div>
      </div>
      <div className="stitch-footer-bottom">
        <span>© {currentYear} Safeknap. All rights reserved.</span>
        <div>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/pgs">Explore Stays <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </div>
      </div>
    </footer>
  );
}
