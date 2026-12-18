import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { EnquiryForm } from "@/app/booking/enquiry-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getPublishedPropertyBySlug } from "@/lib/properties";
import { formatRupees } from "@/lib/format";
import {
  parseListingFilters,
  type ListingSearchParams,
} from "@/lib/listing-filters";

export const metadata: Metadata = {
  title: "Send a PG booking request | Safeknap",
  description:
    "Send a non-binding enquiry to a PG property. A booking is only confirmed after owner approval.",
};

type BookingSearchParams = {
  roomCategory?: string | string[];
} & ListingSearchParams;

export default function BookingPage(
  props: PageProps<"/booking/[slug]"> & {
    searchParams: Promise<BookingSearchParams>;
  },
) {
  return (
    <>
      <SiteHeader />
      <main className="booking-page">
        <Suspense fallback={<BookingLoading />}>
          <BookingContent params={props.params} searchParams={props.searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function BookingContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<BookingSearchParams>;
}) {
  await connection();
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const parsedAvailability = parseListingFilters(query);
  const property = await getPublishedPropertyBySlug(
    slug,
    parsedAvailability.success ? parsedAvailability.data : undefined,
  );
  if (!property) notFound();
  const parsedStaySearch = parseListingFilters({
    ...query,
    city: property.city,
  });
  const stayDates = parsedStaySearch.success
    ? {
        moveInDate: parsedStaySearch.data.moveInDate ?? "",
        expectedMoveOutDate:
          parsedStaySearch.data.expectedMoveOutDate ?? "",
      }
    : { moveInDate: "", expectedMoveOutDate: "" };
  const propertyHref = buildStayHref(
    `/pgs/${property.slug}`,
    stayDates,
  );

  if (property.rooms.length === 0) {
    return (
      <section className="service-state property-unavailable" role="status">
        <p className="eyebrow">ROOM OPTIONS NOT PUBLISHED</p>
        <h1>This home isn&apos;t accepting room requests yet.</h1>
        <p>Room types must be published before an enquiry can be submitted.</p>
        <Link className="primary-button" href={`/pgs/${property.slug}`}>
          Back to property details
        </Link>
      </section>
    );
  }

  const requestedRoomCategory = Array.isArray(query.roomCategory)
    ? query.roomCategory[0]
    : query.roomCategory;
  const defaultRoomCategoryId =
    property.rooms.find((room) => room.id === requestedRoomCategory)?.id ??
    property.rooms[0].id;
  const selectedRoom =
    property.rooms.find((room) => room.id === defaultRoomCategoryId) ??
    property.rooms[0];

  return (
    <>
      <div className="booking-breadcrumb">
        <Link href={propertyHref}><ArrowLeft size={15} /> Property details</Link>
        <span>{property.locality}, {property.city}</span>
      </div>
      <ol className="booking-progress" aria-label="Enquiry progress">
        <li className="is-complete"><span>1</span><span>Choose a PG</span></li>
        <li className="is-current" aria-current="step">
          <span>2</span><span>{property.isDemo ? "Request preview" : "Your request"}</span>
        </li>
        <li>
          <span>3</span>
          <span>{property.isDemo ? "Approval preview" : "Property response"}</span>
        </li>
      </ol>
      <div className="booking-content">
        <section className="booking-intro">
          <p className="eyebrow">
            {property.isDemo ? "SAMPLE REQUEST FLOW" : "A REQUEST, NOT A RESERVATION"}
          </p>
          <h1>
            {property.isDemo
              ? <>Preview a request<br /><em>without sending one.</em></>
              : <>Start a conversation<br /><em>about your stay.</em></>}
          </h1>
          <p>{property.isDemo
            ? "This fictional listing demonstrates the enquiry journey only. No request or personal information will be sent."
            : <>Tell {property.name} what you&apos;re looking for. They must review and approve your request before any booking is confirmed.</>
          }</p>
          <div className="booking-safety-note">
            <ShieldCheck size={18} />
            <span>
              {property.isDemo
                ? "No personal details or payments are collected in demo mode."
                : "No payment is collected on this page."}
            </span>
          </div>
        </section>
        <section className="booking-form-card">
          <div className="booking-form-heading">
            <div>
              <p className="eyebrow">{property.isDemo ? "SAMPLE REQUEST" : "YOUR ENQUIRY"}</p>
              <h2>{property.name}</h2>
            </div>
            <span>{property.locality}</span>
          </div>
          {property.isDemo ? (
            <div className="demo-booking-note" role="note">
              <p className="eyebrow">DEMO ONLY · NO REQUEST SENT</p>
              <h3>Sample enquiry preview</h3>
              <p>
                {selectedRoom.name} · {formatRupees(selectedRoom.monthlyRentPaise)} / month.
                This is sample pricing for a fictional PG; no contact or room
                availability has been verified.
              </p>
              <Link className="text-link" href={`/pgs/${property.slug}`}>
                Back to sample property details <ArrowLeft size={15} />
              </Link>
            </div>
          ) : (
            <EnquiryForm
              propertySlug={property.slug}
              propertyName={property.name}
              roomOptions={property.rooms.map((room) => ({
                id: room.id,
                name: room.name,
                monthlyRentPaise: room.monthlyRentPaise,
              }))}
              defaultRoomCategoryId={defaultRoomCategoryId}
              defaultMoveInDate={stayDates.moveInDate}
              defaultExpectedMoveOutDate={stayDates.expectedMoveOutDate}
            />
          )}
        </section>
      </div>
    </>
  );
}

function buildStayHref(
  path: string,
  stayDates: { moveInDate: string; expectedMoveOutDate: string },
) {
  const params = new URLSearchParams();
  if (stayDates.moveInDate) params.set("moveInDate", stayDates.moveInDate);
  if (stayDates.expectedMoveOutDate) {
    params.set("expectedMoveOutDate", stayDates.expectedMoveOutDate);
  }
  const query = params.toString();
  return `${path}${query ? `?${query}` : ""}`;
}

function BookingLoading() {
  return (
    <div className="service-state loading-state" role="status">
      <span className="loading-dot" />
      <p>Preparing your enquiry…</p>
    </div>
  );
}
