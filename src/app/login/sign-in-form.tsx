"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";

type AuthCapabilities = {
  ready: boolean;
  email: boolean;
  google: boolean;
  phone: boolean;
};

export function SignInForm({ capabilities }: { capabilities: AuthCapabilities }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackURL = getSafeCallbackURL(searchParams.get("next"));
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [phoneStep, setPhoneStep] = useState<"number" | "code">("number");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const clearFeedback = () => {
    setMessage("");
    setError("");
  };

  async function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearFeedback();
    setPending(true);
    try {
      if (mode === "signup") {
        const result = await authClient.signUp.email({
          name,
          email,
          password,
          callbackURL,
        });
        if (result.error) setError(result.error.message ?? "We couldn't create your account.");
        else setMessage("Check your email for a verification link before signing in.");
      } else {
        const result = await authClient.signIn.email({
          email,
          password,
          callbackURL,
        });
        if (result.error) setError(result.error.message ?? "We couldn't sign you in.");
        else router.replace("/account");
      }
    } catch {
      setError("The sign-in service could not complete that request. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function signInWithGoogle() {
    clearFeedback();
    setPending(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL,
      });
      if (result.error) {
        setError(result.error.message ?? "Google sign-in could not be started.");
      }
    } catch {
      setError("Google sign-in could not be started. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function sendPhoneCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearFeedback();
    const digits = phone.replace(/\D/g, "");
    const internationalPhone =
      digits.length === 10
        ? `+91${digits}`
        : digits.length === 12 && digits.startsWith("91")
          ? `+${digits}`
          : "";

    if (!internationalPhone) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setPending(true);
    try {
      const result = await authClient.phoneNumber.sendOtp({
        phoneNumber: internationalPhone,
      });
      if (result.error) {
        setError(result.error.message ?? "We couldn't send a code to that number.");
      } else {
        setPhone(internationalPhone);
        setPhoneStep("code");
        setMessage("A verification code has been sent to your mobile.");
      }
    } catch {
      setError("The mobile sign-in service could not complete that request.");
    } finally {
      setPending(false);
    }
  }

  async function verifyPhoneCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearFeedback();
    setPending(true);
    try {
      const result = await authClient.phoneNumber.verify({
        phoneNumber: phone,
        code,
      });
      if (result.error) {
        setError(result.error.message ?? "That code could not be verified.");
      } else {
        router.replace(callbackURL);
      }
    } catch {
      setError("The mobile sign-in service could not complete that request.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="auth-heading">
      <p className="eyebrow">SAFEKNAP ACCOUNT</p>
      <h2 id="auth-heading">{mode === "signin" ? "Welcome back." : "Create your account."}</h2>

      {!capabilities.ready && (
        <div className="auth-service-note" role="status">
          Account sign-in is not connected for this deployment. Browse homes
          without an account while the database and session secret are configured.
        </div>
      )}

      {capabilities.ready && (
        <>
          {capabilities.google && (
            <button
              className="auth-provider-button"
              type="button"
              onClick={signInWithGoogle}
              disabled={pending}
            >
              Continue with Google <ArrowRight size={16} />
            </button>
          )}

          {capabilities.email && (
            <form className="auth-form" onSubmit={submitEmail}>
              {mode === "signup" && (
                <label>
                  <span>Your name</span>
                  <input
                    autoComplete="name"
                    maxLength={100}
                    onChange={(event) => setName(event.target.value)}
                    required
                    value={name}
                  />
                </label>
              )}
              <label>
                <span>Email address</span>
                <input
                  autoComplete="email"
                  maxLength={254}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  type="email"
                  value={email}
                />
              </label>
              <label>
                <span>Password</span>
                <input
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  maxLength={128}
                  minLength={8}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  type="password"
                  value={password}
                />
              </label>
              <button className="primary-button" disabled={pending} type="submit">
                {pending ? <LoaderCircle className="auth-spinner" size={16} /> : null}
                {mode === "signin" ? "Sign in with email" : "Create account"}
              </button>
            </form>
          )}

          {capabilities.phone && (
            <div className="phone-auth">
              <p className="auth-divider"><span>OR USE YOUR MOBILE</span></p>
              {phoneStep === "number" ? (
                <form className="auth-form" onSubmit={sendPhoneCode}>
                  <label>
                    <span>Indian mobile number</span>
                    <input
                      autoComplete="tel"
                      inputMode="tel"
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="+91 98765 43210"
                      required
                      value={phone}
                    />
                  </label>
                  <button className="auth-secondary-button" disabled={pending} type="submit">
                    Send verification code <ArrowRight size={15} />
                  </button>
                </form>
              ) : (
                <form className="auth-form" onSubmit={verifyPhoneCode}>
                  <p className="auth-phone-summary">
                    Code sent to {phone}.{" "}
                    <button
                      className="auth-inline-button"
                      onClick={() => {
                        setPhoneStep("number");
                        setCode("");
                        clearFeedback();
                      }}
                      type="button"
                    >
                      Change number
                    </button>
                  </p>
                  <label>
                    <span>Verification code</span>
                    <input
                      autoComplete="one-time-code"
                      inputMode="numeric"
                      maxLength={6}
                      minLength={6}
                      onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                      required
                      value={code}
                    />
                  </label>
                  <button className="primary-button" disabled={pending} type="submit">
                    {pending ? <LoaderCircle className="auth-spinner" size={16} /> : null}
                    Verify and continue
                  </button>
                </form>
              )}
            </div>
          )}

          {!capabilities.email && !capabilities.google && !capabilities.phone && (
            <div className="auth-service-note" role="status">
              Authentication is enabled but no sign-in provider is configured.
              Add Google, email delivery or SMS credentials to enable sign-in.
            </div>
          )}
        </>
      )}

      {error && <p className="auth-feedback auth-feedback-error" role="alert">{error}</p>}
      {message && <p className="auth-feedback" role="status">{message}</p>}

      {capabilities.email && (
        <p className="auth-mode-switch">
          {mode === "signin" ? "New to Safeknap?" : "Already have an account?"}{" "}
          <button
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              clearFeedback();
            }}
            type="button"
          >
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      )}
      <p className="auth-privacy-note">
        By continuing, you agree to our <a href="/terms">Terms</a> and
        acknowledge our <a href="/privacy">Privacy Policy</a>.
      </p>
    </section>
  );
}

function getSafeCallbackURL(next: string | null) {
  if (!next?.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return "/account";
  }

  const origin = "https://safeknap.invalid";
  const destination = new URL(next, origin);
  if (destination.origin !== origin) return "/account";

  return `${destination.pathname}${destination.search}${destination.hash}`;
}
