import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000"),
  title: "Safeknap — Find a place to feel at home",
  description:
    "A more considered way to discover PG accommodation in Bengaluru. Explore neighbourhoods and get clear about your next move.",
  applicationName: "Safeknap",
  openGraph: {
    title: "Safeknap — Find a place to feel at home",
    description:
      "Discover PG accommodation in Bengaluru with clear room, rent and enquiry details.",
    siteName: "Safeknap",
    locale: "en_IN",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth" className="font-sans">
      <body>{children}</body>
    </html>
  );
}
