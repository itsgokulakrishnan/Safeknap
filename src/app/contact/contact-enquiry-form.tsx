"use client";

import { type FormEvent } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";

export function ContactEnquiryForm({
  supportEmail,
}: {
  supportEmail: string | undefined;
}) {
  if (!supportEmail) {
    return (
      <div className="stitch-contact-form-unavailable" role="status">
        <ShieldCheck size={20} aria-hidden="true" />
        <div>
          <strong>General email support is not configured yet.</strong>
          <p>
            For a property question, use the enquiry option on its listing.
            You can also review your requests or contact a property owner
            through the available routes.
          </p>
          <div>
            <Link href="/pgs?city=Bengaluru">Browse stays</Link>
            <Link href="/account">My enquiries</Link>
          </div>
        </div>
      </div>
    );
  }

  function openEmailDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const subject = `Safeknap enquiry: ${formData.get("enquiryType")}`;
    const body = [
      `Name: ${formData.get("name")}`,
      `Email or phone: ${formData.get("contact")}`,
      `Enquiry type: ${formData.get("enquiryType")}`,
      `Preferred locality: ${formData.get("locality") || "Not specified"}`,
      "",
      "Message:",
      String(formData.get("message") ?? ""),
    ].join("\n");

    window.location.href = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <form className="stitch-contact-form" onSubmit={openEmailDraft}>
      <div className="stitch-contact-form-grid">
        <label>
          <span>Full name</span>
          <input name="name" type="text" autoComplete="name" required />
        </label>
        <label>
          <span>Email or phone</span>
          <input name="contact" type="text" autoComplete="email" required />
        </label>
        <label>
          <span>Enquiry type</span>
          <select name="enquiryType" defaultValue="Guest booking help">
            <option>Guest booking help</option>
            <option>Property owner listing</option>
            <option>Group or internship</option>
          </select>
        </label>
        <label>
          <span>Preferred Bengaluru locality</span>
          <select name="locality" defaultValue="">
            <option value="">Choose a locality (optional)</option>
            <option>Indiranagar</option>
            <option>Koramangala</option>
            <option>HSR Layout</option>
            <option>Whitefield</option>
            <option>Jayanagar</option>
            <option>Other Bengaluru locality</option>
          </select>
        </label>
        <label className="stitch-contact-form-message">
          <span>How can we help?</span>
          <textarea name="message" rows={5} required />
        </label>
      </div>
      <button className="stitch-primary-button" type="submit">
        Submit enquiry <ArrowRight size={16} aria-hidden="true" />
      </button>
      <p className="stitch-contact-form-note">
        This opens your email app with the message details. It is sent only
        when you review and send the email.
      </p>
    </form>
  );
}
