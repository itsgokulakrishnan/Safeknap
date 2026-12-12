import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getAuthCapabilities } from "@/lib/auth";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Sign in or create an account | Safeknap",
  description: "Securely access your Safeknap customer account.",
};

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<LoginLoading />}>
        <LoginContent />
      </Suspense>
      <SiteFooter />
    </>
  );
}

async function LoginContent() {
  await connection();
  return (
    <main className="auth-page">
      <section className="auth-intro">
        <p className="eyebrow">YOUR NEXT CHAPTER, IN ONE PLACE</p>
        <h1>A little more<br /><em>personal.</em></h1>
        <p>
          Sign in to keep your property enquiries and account details
          together. You can still browse without an account.
        </p>
      </section>
      <SignInForm capabilities={getAuthCapabilities()} />
    </main>
  );
}

function LoginLoading() {
  return (
    <main className="auth-page">
      <div className="auth-service-note" role="status">
        Preparing secure sign-in…
      </div>
    </main>
  );
}
