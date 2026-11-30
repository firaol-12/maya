"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  next: string;
}

const INPUT_CLASS =
  "w-full h-11 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-4 text-sm outline-none focus:ring-[3px] focus:ring-brand-500/30";

export function AuthForm({ mode, next }: AuthFormProps): React.JSX.Element {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>("shopper");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isSignUp = mode === "sign-up";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    const result = isSignUp
      ? await authClient.signUp.email({
          name: String(form.get("name")),
          email,
          password,
          role,
        })
      : await authClient.signIn.email({ email, password });

    setLoading(false);
    if (result.error) {
      setError(result.error.message ?? "Something went wrong");
      return;
    }
    router.push(isSignUp && role === "seller" && next === "/" ? "/dashboard" : next);
    router.refresh();
  }

  return (
    <div className="w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 shadow-sm p-6 sm:p-8">
      <h1 className="text-2xl font-bold">{isSignUp ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {isSignUp ? "Join Maya to try on and sell glasses." : "Sign in to continue."}
      </p>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        {isSignUp && (
          <>
            <div role="radiogroup" aria-label="Account type" className="grid grid-cols-2 gap-2">
              {(["shopper", "seller"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={role === r}
                  onClick={() => setRole(r)}
                  className={cn(
                    "h-11 rounded-full border-2 text-sm font-semibold capitalize transition-colors",
                    role === r
                      ? "border-brand-500 bg-brand-500 text-white"
                      : "border-neutral-200 dark:border-neutral-700 hover:border-brand-500",
                  )}
                >
                  {r === "shopper" ? "I'm a shopper" : "I'm a seller"}
                </button>
              ))}
            </div>
            <input name="name" required placeholder="Full name" autoComplete="name" className={INPUT_CLASS} />
          </>
        )}
        <input name="email" type="email" required placeholder="Email" autoComplete="email" className={INPUT_CLASS} />
        <input
          name="password"
          type="password"
          required
          minLength={8}
          placeholder="Password (min 8 characters)"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          className={INPUT_CLASS}
        />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" disabled={loading}>
          {loading ? "Please wait..." : isSignUp ? "Sign up" : "Sign in"}
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-neutral-400">
        <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
        or
        <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
      </div>

      <SocialButtons callbackURL={next} />

      <p className="mt-6 text-center text-sm text-neutral-500">
        {isSignUp ? "Already have an account?" : "New to Maya?"}{" "}
        <Link
          href={`${isSignUp ? "/sign-in" : "/sign-up"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-brand-500 hover:underline"
        >
          {isSignUp ? "Sign in" : "Sign up"}
        </Link>
      </p>
    </div>
  );
}
