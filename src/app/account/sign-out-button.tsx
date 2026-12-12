"use client";

import { authClient } from "@/lib/auth-client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function SignOutButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <div className="account-signout-wrap">
      <button
        className="account-signout"
        onClick={async () => {
          setError("");
          try {
            const result = await authClient.signOut();
            if (result.error) {
              setError("We couldn't sign you out. Please try again.");
            } else {
              router.replace("/");
            }
          } catch {
            setError("We couldn't sign you out. Please try again.");
          }
        }}
        type="button"
      >
        Sign out
      </button>
      {error && <span className="signout-error" role="alert">{error}</span>}
    </div>
  );
}
