"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Check } from "lucide-react";
import {
  submitBookingEnquiry,
  type EnquiryFormState,
} from "@/app/booking/actions";
import { formatRupees } from "@/lib/format";

type RoomOption = {
  id: string;
  name: string;
  monthlyRentPaise: number;
};

const initialState: EnquiryFormState = { status: "idle", message: "" };

export function EnquiryForm({
  propertySlug,
  propertyName,
  roomOptions,
  defaultRoomCategoryId,
}: {
  propertySlug: string;
  propertyName: string;
  roomOptions: RoomOption[];
  defaultRoomCategoryId: string;
}) {
  const [state, formAction, pending] = useActionState(
    submitBookingEnquiry,
    initialState,
  );

  if (state.status === "success") {
    return (
      <section className="enquiry-confirmation" role="status" aria-live="polite">
        <span className="confirmation-icon"><Check size={19} /></span>
        <p className="eyebrow">REQUEST RECEIVED</p>
        <h2>This is a first step,<br /><em>not a confirmed booking.</em></h2>
        <p>{state.message}</p>
        <p className="enquiry-reference">Reference <strong>{state.reference}</strong></p>
        {(state.propertyPhone || state.propertyEmail) && (
          <div className="enquiry-property-contact">
            <span>Follow up with {propertyName}</span>
            {state.propertyPhone && <a href={`tel:${state.propertyPhone}`}>{state.propertyPhone}</a>}
            {state.propertyEmail && <a href={`mailto:${state.propertyEmail}`}>{state.propertyEmail}</a>}
          </div>
        )}
        <Link className="text-link" href={`/pgs/${propertySlug}`}>
          Back to property details <ArrowRight size={15} />
        </Link>
      </section>
    );
  }

  return (
    <form className="enquiry-form" action={formAction}>
      <input type="hidden" name="propertySlug" value={propertySlug} />
      <label className="honeypot-field" aria-hidden="true">
        Leave this field empty
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>

      <label>
        <span>Room option</span>
        <select
          name="roomCategoryId"
          defaultValue={defaultRoomCategoryId}
          required
        >
          {roomOptions.map((room) => (
            <option value={room.id} key={room.id}>
              {room.name} · {formatRupees(room.monthlyRentPaise)} / month
            </option>
          ))}
        </select>
      </label>
      <div className="enquiry-form-grid">
        <label>
          <span>Your name</span>
          <input name="customerName" autoComplete="name" minLength={2} maxLength={100} required />
          {state.fieldErrors?.customerName?.[0] && (
            <small>{state.fieldErrors.customerName[0]}</small>
          )}
        </label>
        <label>
          <span>Email address</span>
          <input name="customerEmail" type="email" autoComplete="email" maxLength={254} required />
          {state.fieldErrors?.customerEmail?.[0] && (
            <small>{state.fieldErrors.customerEmail[0]}</small>
          )}
        </label>
        <label>
          <span>Mobile number</span>
          <input
            name="customerPhone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="+91 98765 43210"
            maxLength={20}
            required
          />
          {state.fieldErrors?.customerPhone?.[0] && (
            <small>{state.fieldErrors.customerPhone[0]}</small>
          )}
        </label>
        <label>
          <span>Move-in date</span>
          <input name="moveInDate" type="date" min={new Date().toISOString().slice(0, 10)} required />
          {state.fieldErrors?.moveInDate?.[0] && (
            <small>{state.fieldErrors.moveInDate[0]}</small>
          )}
        </label>
        <label>
          <span>Expected stay</span>
          <select name="stayMonths" defaultValue="6" required>
            <option value="1">1 month</option>
            <option value="3">3 months</option>
            <option value="6">6 months</option>
            <option value="9">9 months</option>
            <option value="12">12 months</option>
            <option value="18">18 months</option>
            <option value="24">24 months</option>
            <option value="36">36 months</option>
          </select>
        </label>
      </div>
      <label>
        <span>Anything the property should know? <small>Optional</small></span>
        <textarea name="message" rows={3} maxLength={1000} placeholder="Share a question or a helpful detail." />
      </label>
      {state.message && state.status === "error" && (
        <p className="enquiry-error" role="alert">{state.message}</p>
      )}
      <p className="enquiry-consent">
        By sending this request, you agree that your details may be used to
        respond to this enquiry. See the <Link href="/privacy">Privacy Policy</Link>.
      </p>
      <button className="primary-button" type="submit" disabled={pending}>
        {pending ? "Sending request…" : "Send booking request"}
        {!pending && <ArrowRight size={16} />}
      </button>
      <p className="enquiry-form-note">
        No payment is taken. Your stay is only confirmed after property approval.
      </p>
    </form>
  );
}
