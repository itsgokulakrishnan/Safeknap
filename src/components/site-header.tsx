import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ClipboardList,
  Heart,
  House,
  MapPin,
  Menu,
  Search,
  UserRound,
} from "lucide-react";
import { lifestylePages, neighbourhoods } from "@/lib/discovery-content";

export function SiteHeader({
  variant = "default",
}: {
  variant?:
    | "default"
    | "stitch"
    | "stitch-editorial"
    | "stitch-property"
    | "stitch-explore";
}) {
  const isStitchHomepage = variant === "stitch";
  const isStitchExplore = variant === "stitch-explore";
  const isStitchVariant = variant !== "default";

  return (
    <header className={`site-header${isStitchVariant ? " stitch-site-header" : ""}`}>
      <Link className="wordmark" href="/" aria-label="Safeknap home">
        <span className="wordmark-mark" aria-hidden="true">
          <House size={19} strokeWidth={1.8} />
          <span className="wordmark-mark-accent" />
        </span>
        {isStitchExplore ? (
          <span className="stitch-wordmark-copy">
            <span>SAFekNAP</span>
            <small>Flexible Stays</small>
          </span>
        ) : (
          <span>{isStitchVariant ? "SAFekNAP" : "Safeknap"}</span>
        )}
        <span className="wordmark-period">.</span>
      </Link>
      <Link
        className="header-city-link"
        href={isStitchHomepage ? "#localities" : "/locations"}
        aria-label="Browse Bengaluru locations"
      >
        <MapPin size={15} aria-hidden="true" />
        <span>Bengaluru</span>
        <ChevronDown size={14} aria-hidden="true" />
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        {isStitchVariant ? (
          <StitchNavigationLinks isHomepage={isStitchHomepage} />
        ) : (
          <NavigationLinks />
        )}
      </nav>
      {isStitchVariant ? (
        <div className="stitch-explore-header-actions">
          <span className="stitch-currency-label">₹ INR</span>
          <Link className="stitch-saved-link" href="/account">
            <Heart size={17} aria-hidden="true" />
            <span>Saved</span>
          </Link>
          <Link className="stitch-signin-link" href="/login">
            <UserRound size={17} aria-hidden="true" />
            <span>Sign In</span>
          </Link>
        </div>
      ) : (
        <>
          <Link className="mobile-find-link" href="/pgs" aria-label="Find a PG">
            <Search size={16} aria-hidden="true" />
            <span>Find a PG</span>
          </Link>
          <div className="header-actions">
            <Link className="account-link" href="/account" aria-label="My enquiries">
              <ClipboardList size={16} aria-hidden="true" />
              <span>My enquiries</span>
            </Link>
            <Link className="header-link" href="/owners">
              <span className="owner-link-full">List your property</span>
              <span className="owner-link-short">For owners</span>
              <ArrowUpRight size={15} strokeWidth={1.8} />
            </Link>
          </div>
        </>
      )}
      {isStitchVariant && (
        <Link className="stitch-mobile-signin" href="/login">
          <UserRound size={16} aria-hidden="true" />
          Sign In
        </Link>
      )}
      <details className="site-mobile-menu">
        <summary aria-label="Open navigation menu">
          <Menu size={19} aria-hidden="true" />
          <span>Menu</span>
        </summary>
        <div className="mobile-menu-panel">
          <nav
            className="main-nav mobile-main-nav"
            aria-label="Mobile navigation"
          >
            {isStitchVariant ? (
              <StitchNavigationLinks
                includeSignIn
                includeSaved
                isHomepage={isStitchHomepage}
              />
            ) : (
              <NavigationLinks includeSecondaryPages />
            )}
          </nav>
          {!isStitchHomepage && !isStitchExplore && (
            <Link className="mobile-owner-link" href="/owners">
              For property owners <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </details>
    </header>
  );
}

function StitchNavigationLinks({
  includeSignIn = false,
  includeSaved = false,
  isHomepage,
}: {
  includeSignIn?: boolean;
  includeSaved?: boolean;
  isHomepage: boolean;
}) {
  return (
    <>
      <Link className="nav-explore-link" href="/pgs">
        <Search size={15} aria-hidden="true" />
        <span>Explore Stays</span>
      </Link>
      <Link href={isHomepage ? "#localities" : "/locations"}>Localities</Link>
      <Link href={isHomepage ? "#how-it-works" : "/how-it-works"}>
        How it Works
      </Link>
      <Link
        className="stitch-owner-nav-link"
        href={isHomepage ? "#list-property" : "/owners"}
      >
        List Your Property
      </Link>
      {includeSaved && <Link href="/account">Saved</Link>}
      {includeSignIn && <Link href="/login">Sign In</Link>}
    </>
  );
}

function NavigationLinks({
  includeSecondaryPages = false,
}: {
  includeSecondaryPages?: boolean;
}) {
  return (
    <>
      <Link className="nav-explore-link" href="/pgs">
        <Search size={15} aria-hidden="true" />
        <span>Explore Stays</span>
      </Link>
      <details className="nav-dropdown">
        <summary>
          <span>Localities</span>
          <ChevronDown size={14} aria-hidden="true" />
        </summary>
        <div className="nav-dropdown-panel">
          <p>EXPLORE BENGALURU</p>
          {neighbourhoods.map((area) => (
            <Link
              href={`/pgs?city=Bengaluru&locality=${encodeURIComponent(area.name)}`}
              key={area.name}
            >
              {area.name}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ))}
          <Link className="nav-dropdown-feature" href="/locations">
            All Bengaluru areas <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </details>
      <details className="nav-dropdown">
        <summary>
          <span>Find your fit</span>
          <ChevronDown size={14} aria-hidden="true" />
        </summary>
        <div className="nav-dropdown-panel">
          <p>PGs BY LIFESTYLE</p>
          {Object.entries(lifestylePages).map(([slug, page]) => (
            <Link href={`/pgs-for/${slug}`} key={slug}>
              {page.navLabel}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </details>
      <Link href="/how-it-works">How it works</Link>
      <Link href="/guides">Guides</Link>
      {includeSecondaryPages && (
        <>
          <Link href="/account">My enquiries</Link>
          <Link href="/about">About Safeknap</Link>
          <Link href="/contact">Contact</Link>
        </>
      )}
    </>
  );
}
