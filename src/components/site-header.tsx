import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  ClipboardList,
  ChevronDown,
  GraduationCap,
  Heart,
  House,
  Info,
  Mars,
  MapPin,
  Menu,
  MessageCircle,
  Search,
  Sparkles,
  UsersRound,
  UserRound,
  Venus,
  Workflow,
  X,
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
        <summary aria-label="Toggle navigation menu">
          <Menu
            className="mobile-menu-open-icon"
            size={19}
            aria-hidden="true"
          />
          <X
            className="mobile-menu-close-icon"
            size={19}
            aria-hidden="true"
          />
          <span>Menu</span>
          <span className="mobile-menu-close-label">Close</span>
        </summary>
          <button
            className="mobile-menu-backdrop"
            type="button"
            aria-label="Close navigation menu"
            tabIndex={-1}
          />
        <div className="mobile-menu-panel">
          <div className="mobile-menu-heading">
            <span className="mobile-menu-heading-icon" aria-hidden="true">
              <MapPin size={19} />
            </span>
            <span>
              <span>SAFEKNAP MENU</span>
              <strong>Find your next stay</strong>
            </span>
            <button
              className="mobile-menu-dismiss-button"
              type="button"
              aria-label="Close navigation menu"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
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
          <span className="mobile-nav-icon" aria-hidden="true">
            <MapPin size={17} />
          </span>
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
              <span className="mobile-nav-link-content">
                <span className="mobile-nav-icon" aria-hidden="true">
                  <MapPin size={16} />
                </span>
                <span>{area.name}</span>
              </span>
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
          <span className="mobile-nav-icon" aria-hidden="true">
            <Sparkles size={17} />
          </span>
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
      <Link href="/how-it-works">
        <span className="mobile-nav-link-content">
          <span className="mobile-nav-icon" aria-hidden="true">
            <Workflow size={17} />
          </span>
          <span>How it works</span>
        </span>
      </Link>
      <Link href="/guides">
        <span className="mobile-nav-link-content">
          <span className="mobile-nav-icon" aria-hidden="true">
            <BookOpen size={17} />
          </span>
          <span>Guides</span>
        </span>
      </Link>
      <Link className="stitch-owner-nav-link" href="/owners">
        <span className="mobile-nav-link-content">
          <span className="mobile-nav-icon" aria-hidden="true">
            <Building2 size={17} />
          </span>
          <span>List your property</span>
        </span>
      </Link>
      {includeSecondaryPages && (
        <>
          <p className="mobile-menu-section-label">MORE FROM SAFEKNAP</p>
          <Link href="/account">
            <span className="mobile-nav-link-content">
              <span className="mobile-nav-icon" aria-hidden="true">
                <ClipboardList size={17} />
              </span>
              <span>My enquiries</span>
            </span>
          </Link>
          <Link href="/about">
            <span className="mobile-nav-link-content">
              <span className="mobile-nav-icon" aria-hidden="true">
                <Info size={17} />
              </span>
              <span>About Safeknap</span>
            </span>
          </Link>
          <Link href="/contact">
            <span className="mobile-nav-link-content">
              <span className="mobile-nav-icon" aria-hidden="true">
                <MessageCircle size={17} />
              </span>
              <span>Contact</span>
            </span>
          </Link>
        </>
      )}
    </>
  );
}
