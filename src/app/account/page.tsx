import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { SignOutButton } from "@/app/account/sign-out-button";
import { FavouriteButton } from "@/components/favourite-button";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getDatabase, isDatabaseConfigured } from "@/db";
import {
  bookingEnquiries,
  favourites,
  properties,
  propertyLocations,
} from "@/db/schema";
import { getAuth, getAuthCapabilities } from "@/lib/auth";

type EnquiryStatus = (typeof bookingEnquiries.$inferSelect)["status"];

const enquiryStatusDetails = {
  submitted: {
    label: "Sent to property",
    description: "Your request was received. The property has not responded yet.",
  },
  owner_review: {
    label: "Under review",
    description: "The property is reviewing your enquiry.",
  },
  approved: {
    label: "Property approved",
    description:
      "The property approved your enquiry. Confirm availability and final terms directly before committing.",
  },
  rejected: {
    label: "Property declined",
    description:
      "The property declined this enquiry. You can explore other homes.",
  },
  withdrawn: {
    label: "Withdrawn",
    description:
      "This enquiry is marked as withdrawn. You can send a new request if your plans change.",
  },
} satisfies Record<EnquiryStatus, { label: string; description: string }>;

export const metadata: Metadata = {
  title: "My account | Safeknap",
  description: "Manage your Safeknap profile and property enquiries.",
};

export default function AccountPage() {
  return (
    <>
      <SiteHeader />
      <main className="account-page">
        <Suspense fallback={<AccountLoading />}>
          <AccountContent />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function AccountContent() {
  await connection();
  if (!isDatabaseConfigured() || !getAuthCapabilities().ready) {
    return (
      <section className="service-state account-service-state" role="status">
        <p className="eyebrow">ACCOUNT NOT CONNECTED</p>
        <h1>Accounts are not ready yet.</h1>
        <p>Connect the database and authentication secret to access customer accounts.</p>
        <Link className="primary-button" href="/login">Go to sign in</Link>
      </section>
    );
  }

  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login?next=%2Faccount");

  const database = getDatabase();
  const [enquiries, savedProperties] = await Promise.all([
    database
      .select({
        id: bookingEnquiries.id,
        reference: bookingEnquiries.reference,
        status: bookingEnquiries.status,
        moveInDate: bookingEnquiries.moveInDate,
        expectedMoveOutDate: bookingEnquiries.expectedMoveOutDate,
        createdAt: bookingEnquiries.createdAt,
        statusUpdatedAt: bookingEnquiries.statusUpdatedAt,
        ownerResponse: bookingEnquiries.ownerResponse,
        requestedRoomName: bookingEnquiries.requestedRoomName,
        requestedMonthlyRentPaise: bookingEnquiries.requestedMonthlyRentPaise,
        propertyName: properties.name,
        propertySlug: properties.slug,
      })
      .from(bookingEnquiries)
      .innerJoin(properties, eq(properties.id, bookingEnquiries.propertyId))
      .where(eq(bookingEnquiries.userId, session.user.id))
      .orderBy(desc(bookingEnquiries.createdAt))
      .limit(50),
    database
      .select({
        propertyId: favourites.propertyId,
        propertySlug: properties.slug,
        propertyName: properties.name,
        propertyStatus: properties.status,
        locality: propertyLocations.locality,
        city: propertyLocations.city,
        savedAt: favourites.createdAt,
      })
      .from(favourites)
      .innerJoin(properties, eq(properties.id, favourites.propertyId))
      .innerJoin(propertyLocations, eq(propertyLocations.propertyId, properties.id))
      .where(eq(favourites.userId, session.user.id))
      .orderBy(desc(favourites.createdAt))
      .limit(50),
  ]);

  return (
    <div className="account-content">
      <div className="account-heading">
        <div>
          <p className="eyebrow">YOUR SAFEKNAP ACCOUNT</p>
          <h1>Hello, <em>{session.user.name.split(" ")[0]}.</em></h1>
          <p>{session.user.email}</p>
        </div>
        <SignOutButton />
      </div>
      <section className="account-section">
        <div className="account-section-heading">
          <div>
            <p className="eyebrow">YOUR SHORTLIST</p>
            <h2>Saved PGs</h2>
          </div>
          <Link className="text-link" href="/pgs">
            Find another home <ArrowRight size={16} />
          </Link>
        </div>
        {savedProperties.length === 0 ? (
          <div className="account-empty-state">
            <p className="eyebrow">KEEP YOUR OPTIONS CLOSE</p>
            <h3>No saved PGs yet.</h3>
            <p>
              Save a published home from its listing or details page, and it
              will be waiting here when you return.
            </p>
            <Link href="/pgs?city=Bengaluru">
              Explore Bengaluru <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="saved-properties-list">
            {savedProperties.map((saved) => (
              <article className="saved-property-card" key={saved.propertyId}>
                <div>
                  <p className="eyebrow">SAVED {formatDate(saved.savedAt)}</p>
                  <h3>{saved.propertyName}</h3>
                  <p>{saved.locality}, {saved.city}</p>
                </div>
                <div className="saved-property-actions">
                  {saved.propertyStatus === "published" ? (
                    <Link href={`/pgs/${saved.propertySlug}`}>
                      View PG <ArrowRight size={14} />
                    </Link>
                  ) : (
                    <span className="saved-property-unavailable">
                      This listing is no longer published
                    </span>
                  )}
                  <FavouriteButton
                    propertyId={saved.propertyId}
                    propertySlug={saved.propertySlug}
                    isFavourite
                    authReady
                    isAuthenticated
                    variant="remove"
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <section className="account-section">
        <div className="account-section-heading">
          <div>
            <p className="eyebrow">YOUR REQUESTS</p>
            <h2>Enquiries & bookings</h2>
          </div>
          <Link className="text-link" href="/pgs">
            Explore homes <ArrowRight size={16} />
          </Link>
        </div>
        {enquiries.length === 0 ? (
          <div className="account-empty-state">
            <p className="eyebrow">A FRESH START</p>
            <h3>No enquiries linked to this account.</h3>
            <p>
              When you send your next request while signed in, it will appear
              here. A request is not a confirmed booking.
            </p>
            <Link href="/pgs?city=Bengaluru">Explore Bengaluru <ArrowRight size={15} /></Link>
          </div>
        ) : (
          <div className="enquiry-list">
            {enquiries.map((enquiry) => (
              <article className="enquiry-history-card" key={enquiry.id}>
                <div>
                  <p className="eyebrow">REFERENCE {enquiry.reference}</p>
                  <h3>{enquiry.propertyName}</h3>
                  <p>
                    {enquiry.requestedRoomName ?? "Room option"} · Move-in{" "}
                    {enquiry.moveInDate}
                    {enquiry.expectedMoveOutDate &&
                      ` · Move-out ${enquiry.expectedMoveOutDate}`}
                  </p>
                </div>
                <div className="enquiry-history-status">
                  <span className={`enquiry-status enquiry-status-${enquiry.status}`}>
                    {enquiryStatusDetails[enquiry.status].label}
                  </span>
                  <p>{enquiryStatusDetails[enquiry.status].description}</p>
                  {enquiry.ownerResponse && (
                    <p className="enquiry-owner-response">
                      <strong>Property response:</strong> {enquiry.ownerResponse}
                    </p>
                  )}
                  <small>Updated {formatDate(enquiry.statusUpdatedAt)}</small>
                </div>
                <div className="enquiry-history-meta">
                  {enquiry.requestedMonthlyRentPaise !== null && (
                    <span>{formatRupees(enquiry.requestedMonthlyRentPaise)} / month</span>
                  )}
                  <Link href={`/pgs/${enquiry.propertySlug}`}>View property <ArrowRight size={14} /></Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <p className="account-disclosure">
        Enquiries submitted as a guest before signing in are not automatically
        associated with this account.
      </p>
    </div>
  );
}

function formatRupees(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(date);
}

function AccountLoading() {
  return (
    <div className="service-state loading-state" role="status">
      <span className="loading-dot" />
      <p>Loading your account…</p>
    </div>
  );
}
