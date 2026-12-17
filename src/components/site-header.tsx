import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  ChevronDown,
  GraduationCap,
  Heart,
  House,
  Mars,
  MapPin,
  Menu,
  Search,
  UsersRound,
  UserRound,
  Venus,
} from "lucide-react";
import { lifestylePages, neighbourhoods } from "@/lib/discovery-content";
import { SiteHeaderMenuBehavior } from "@/components/site-header-menu-behavior";

export function SiteHeader() {
  return (
    <header className="site-header stitch-site-header">
      <Link className="wordmark" href="/" aria-label="Safeknap home">
        <span className="wordmark-mark" aria-hidden="true">
          <House size={19} strokeWidth={1.8} />
          <span className="wordmark-mark-accent" />
        </span>
        <span>SAFekNAP</span>
        <span className="wordmark-period">.</span>
      </Link>
      <Link
        className="header-city-link"
        href="/locations"
        aria-label="Browse Bengaluru locations"
      >
        <MapPin size={15} aria-hidden="true" />
        <span>Bengaluru</span>
        <ChevronDown size={14} aria-hidden="true" />
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        <NavigationLinks />
      </nav>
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
      <Link className="stitch-mobile-signin" href="/login">
        <UserRound size={16} aria-hidden="true" />
        Sign In
      </Link>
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
            <NavigationLinks includeSecondaryPages />
          </nav>
        </div>
      </details>
      <SiteHeaderMenuBehavior />
    </header>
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
      <details className="nav-dropdown" name="site-header-dropdown">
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
      <details className="nav-dropdown" name="site-header-dropdown">
        <summary>
          <span>Find your fit</span>
          <ChevronDown size={14} aria-hidden="true" />
        </summary>
        <div className="nav-dropdown-panel">
          <p>PGs BY LIFESTYLE</p>
          {(
            [
              ["students", GraduationCap],
              ["working-professionals", BriefcaseBusiness],
              ["women", Venus],
              ["men", Mars],
              ["co-living", UsersRound],
            ] as const
          ).map(([slug, Icon]) => (
            <Link
              className={`lifestyle-nav-link lifestyle-nav-link-${slug}`}
              href={`/pgs-for/${slug}`}
              key={slug}
            >
              <span className="lifestyle-nav-link-content">
                <span className="lifestyle-nav-icon" aria-hidden="true">
                  <Icon size={18} strokeWidth={2} />
                </span>
                <span>{lifestylePages[slug].navLabel}</span>
              </span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </details>
      <Link href="/how-it-works">How it works</Link>
      <Link href="/guides">Guides</Link>
      <Link className="stitch-owner-nav-link" href="/owners">
        List your property
      </Link>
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
