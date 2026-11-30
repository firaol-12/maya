"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

interface SocialButtonsProps {
  callbackURL: string;
}

export function SocialButtons({ callbackURL }: SocialButtonsProps): React.JSX.Element {
  const [pending, setPending] = useState<"google" | "github" | null>(null);

  async function signIn(provider: "google" | "github"): Promise<void> {
    setPending(provider);
    const { error } = await authClient.signIn.social({ provider, callbackURL });
    if (error) setPending(null);
  }

  return (
    <div className="grid gap-3">
      <Button variant="outline" disabled={pending !== null} onClick={() => signIn("google")}>
        {pending === "google" ? "Redirecting..." : "Continue with Google"}
      </Button>
      <Button variant="outline" disabled={pending !== null} onClick={() => signIn("github")}>
        {pending === "github" ? "Redirecting..." : "Continue with GitHub"}
      </Button>
    </div>
  );
}
