"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { authClient } from "@/lib/auth-client";
import { NETWORK_ERROR, authErrorMessage, validateAuthFields } from "@/lib/auth-errors";
import type { AuthFieldErrors, AuthFields } from "@/lib/auth-errors";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  next: string;
  /** Message for a failed Google or GitHub sign-in, from the `?error=` query parameter. */
  initialError?: string | null;
}

const inputClass = (error?: string): string =>
  cn(
    "w-full h-11 rounded-full border bg-white dark:bg-neutral-900 px-4 text-sm outline-none focus:ring-[3px]",
    error
      ? "border-destructive focus:ring-destructive/20"
      : "border-neutral-200 dark:border-neutral-700 focus:ring-brand-500/30",
  );

function FieldError({ id, message }: { id: string; message?: string }): React.JSX.Element | null {
  if (!message) return null;
  return (
    <p id={id} className="-mt-2 px-4 text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

export function AuthForm({ mode, next, initialError = null }: AuthFormProps): React.JSX.Element {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>("shopper");
  const [fields, setFields] = useState<AuthFields>({ name: "", email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);
  const isSignUp = mode === "sign-up";
  const query = next !== "/" ? `?next=${encodeURIComponent(next)}` : "";

  const setField = (key: keyof AuthFields, value: string): void => {
    setFields((f) => ({ ...f, [key]: value }));
    // Clear a field's message as soon as the user edits it.
    if (fieldErrors[key]) setFieldErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError(null);

    const errors = validateAuthFields(fields, mode);
    setFieldErrors(errors);
    const firstInvalid = (Object.keys(errors) as (keyof AuthFields)[])[0];
    if (firstInvalid) {
      document.getElementById(`auth-${firstInvalid}`)?.focus();
      return;
    }

    setLoading(true);
    const email = fields.email.trim();
    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name: fields.name.trim(), email, password: fields.password, role })
        : await authClient.signIn.email({ email, password: fields.password });

      if (result.error) {
        setError(authErrorMessage(result.error));
        setLoading(false);
        return;
      }
    } catch {
      // The request never reached the server (offline, DNS, blocked by an extension).
      setError(NETWORK_ERROR);
      setLoading(false);
      return;
    }

    // Keep the loading state while the next page loads.
    router.push(isSignUp && role === "seller" && next === "/" ? "/dashboard" : next);
    router.refresh();
  }

  return (
    <div className="w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 shadow-sm p-6 sm:p-8">
      <h1 className="text-2xl font-bold">{isSignUp ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {isSignUp ? "Join Maya to try on and sell glasses." : "Sign in to continue."}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-2xl border-2 border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={(e) => void onSubmit(e)} noValidate className="mt-6 grid gap-4">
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
            <input
              id="auth-name"
              name="name"
              value={fields.name}
              onChange={(e) => setField("name", e.target.value)}
              placeholder="Full name"
              autoComplete="name"
              aria-label="Full name"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "auth-name-error" : undefined}
              className={inputClass(fieldErrors.name)}
            />
            <FieldError id="auth-name-error" message={fieldErrors.name} />
          </>
        )}
        <input
          id="auth-email"
          name="email"
          type="email"
          value={fields.email}
          onChange={(e) => setField("email", e.target.value)}
          placeholder="Email"
          autoComplete="email"
          aria-label="Email"
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
          className={inputClass(fieldErrors.email)}
        />
        <FieldError id="auth-email-error" message={fieldErrors.email} />
        <input
          id="auth-password"
          name="password"
          type="password"
          value={fields.password}
          onChange={(e) => setField("password", e.target.value)}
          placeholder={isSignUp ? "Password (min 8 characters)" : "Password"}
          autoComplete={isSignUp ? "new-password" : "current-password"}
          aria-label="Password"
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby={fieldErrors.password ? "auth-password-error" : undefined}
          className={inputClass(fieldErrors.password)}
        />
        <FieldError id="auth-password-error" message={fieldErrors.password} />
        <Button type="submit" size="lg" disabled={loading}>
          {loading ? "Please wait..." : isSignUp ? "Sign up" : "Sign in"}
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-neutral-400">
        <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
        or
        <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-700" />
      </div>

      <SocialButtons
        callbackURL={next}
        errorCallbackURL={`/${mode}${query}`}
        onError={setError}
        disabled={loading}
      />

      <p className="mt-6 text-center text-sm text-neutral-500">
        {isSignUp ? "Already have an account?" : "New to Maya?"}{" "}
        <Link href={`${isSignUp ? "/sign-in" : "/sign-up"}${query}`} className="font-semibold text-brand-500 hover:underline">
          {isSignUp ? "Sign in" : "Sign up"}
        </Link>
      </p>
    </div>
  );
}
