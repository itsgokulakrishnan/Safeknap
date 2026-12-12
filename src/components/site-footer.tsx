import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function SiteFooter() {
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
