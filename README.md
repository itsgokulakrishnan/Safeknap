# Safeknap PG Discovery Platform

Safeknap is a Bengaluru-first PG discovery and booking-enquiry experience built
with Next.js App Router, React, TypeScript, Tailwind CSS, Neon PostgreSQL and
Drizzle ORM. The data model is designed for multiple owner organisations and
future Indian cities; an owner dashboard is not part of this release.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Database setup

Create a Neon PostgreSQL database and set `DATABASE_URL` in `.env.local`.
Generate a strong auth secret with `openssl rand -base64 32` and set
`BETTER_AUTH_SECRET`. Generate a separate secret the same way for
`ENQUIRY_RATE_LIMIT_SECRET`; set `BETTER_AUTH_URL` to the canonical app origin.

```bash
npm run db:generate
npm run db:migrate
```

The application does not seed demo properties. Publish real property and room
records only after they have been reviewed; no sample listing or availability
is presented as real.

## Destination search

To enable search near companies, campuses, stations, landmarks and other
destinations, enable Google Places API (New) for a Google Cloud project and set
`GOOGLE_MAPS_API_KEY` in the server environment (or `.env.local` for local
development). Restrict the key to the Places API. Do not prefix it with
`NEXT_PUBLIC_` or expose it in browser code.

Destination results use the selected place's coordinates and the existing
property-location coordinates. Listings without coordinates are excluded from
radius searches and are not assigned an estimated distance. Existing locality
search works without a Places key. Add verified property coordinates to enable
nearby results; no provider place details are written to the database.

## Optional authentication providers

- Google: `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- Email/password with email verification: `RESEND_API_KEY` and
  `AUTH_EMAIL_FROM`.
- Indian mobile OTP over SMS: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and
  `TWILIO_MESSAGING_SERVICE_SID`.

The sign-in page only offers providers configured for the deployment. Keep
secrets in environment configuration; never commit `.env.local`.

## Current product routes

- `/` — editorial homepage with location search, neighbourhood discovery,
  resident-type entry points and a catalogue-backed recent homes section.
- `/pgs` — searchable published listings with rent, room, gender, resident
  type, amenities, food, furnishing, move-in date and sorting filters.
- `/pgs/[slug]` — property details and room options.
- `/booking/[slug]` — non-binding enquiry request; it never confirms a stay.
- `/login` and `/account` — provider-configured authentication and linked
  customer enquiries and saved PGs.
- `/about`, `/contact`, `/privacy` and `/terms` — company information,
  contact availability and draft legal disclosures.

## Still required before commercial launch

- Configure Neon, auth providers, owner contact/notification delivery and
  Cloudflare R2.
- Connect owner enquiry notifications; requests are stored, but owners are not
  notified automatically in this release.
- Add verified property inventory and an owner-side publishing workflow.
- Implement profile editing and booking lifecycle actions.
- Have privacy and terms reviewed by qualified Indian counsel and complete
  the operating entity, retention and grievance details.
- Test database migrations against a disposable PostgreSQL database, then
  complete provider-backed auth and enquiry acceptance tests.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```
