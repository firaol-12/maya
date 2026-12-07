"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { NETWORK_ERROR, authErrorMessage } from "@/lib/auth-errors";

interface SocialButtonsProps {
  callbackURL: string;
  /** Page the provider sends the user back to with `?error=...` when sign-in fails. */
  errorCallbackURL: string;
  /** Called with a message when the redirect can't start, or with null when a new attempt starts. */
  onError: (message: string | null) => void;
  disabled?: boolean;
}

export function SocialButtons({ callbackURL, errorCallbackURL, onError, disabled }: SocialButtonsProps): React.JSX.Element {
  const [pending, setPending] = useState<"google" | "github" | null>(null);

  async function signIn(provider: "google" | "github"): Promise<void> {
    onError(null);
    setPending(provider);
    try {
      const { error } = await authClient.signIn.social({ provider, callbackURL, errorCallbackURL });
      if (error) {
        setPending(null);
        onError(authErrorMessage(error));
      }
      // On success the browser is redirected to the provider, so the button stays in its pending state.
    } catch {
      setPending(null);
      onError(NETWORK_ERROR);
    }
  }

  return (
    <div className="grid gap-3">
      <Button variant="outline" disabled={disabled || pending !== null} onClick={() => void signIn("google")}>
        {pending === "google" ? "Redirecting..." : "Continue with Google"}
      </Button>
      <Button variant="outline" disabled={disabled || pending !== null} onClick={() => void signIn("github")}>
        {pending === "github" ? "Redirecting..." : "Continue with GitHub"}
      </Button>
    </div>
  );
}
