import Link from "next/link";
import { ArrowUpRight, ClipboardList, Search } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="wordmark" href="/" aria-label="Safeknap home">
        <span className="wordmark-mark" aria-hidden="true">S</span>
        <span>Safeknap</span>
        <span className="wordmark-period">.</span>
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        <Link className="nav-explore-link" href="/pgs">
          <Search size={15} aria-hidden="true" />
          <span>Explore PGs</span>
        </Link>
        <Link href="/#approach">How it works</Link>
        <Link href="/about">About Safeknap</Link>
      </nav>
      <Link className="mobile-find-link" href="/pgs">
        <Search size={16} aria-hidden="true" />
        <span>Find a PG</span>
      </Link>
      <div className="header-actions">
        <Link className="account-link" href="/account" aria-label="My enquiries">
          <ClipboardList size={16} aria-hidden="true" />
          <span>My enquiries</span>
        </Link>
        <Link className="header-link" href="/#owners">
          <span className="owner-link-full">List your property</span>
          <span className="owner-link-short">For owners</span>
          <ArrowUpRight size={15} strokeWidth={1.8} />
        </Link>
      </div>
    </header>
  );
}
