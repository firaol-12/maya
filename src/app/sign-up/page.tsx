import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { getSessionUser } from "@/lib/session";
import { safeNextPath } from "@/lib/safe-redirect";
import { oauthErrorMessage } from "@/lib/auth-errors";

export const metadata: Metadata = { title: "Sign up" };

async function SignUpPageContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}): Promise<React.JSX.Element> {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  // Set by Better Auth when a Google or GitHub sign-in fails. Only mapped messages are shown.
  const oauthError = oauthErrorMessage(typeof params.error === "string" ? params.error : undefined);
  if (await getSessionUser()) redirect(next);
  return (
    <div className="flex justify-center px-4 py-12 sm:py-20">
      <AuthForm mode="sign-up" next={next} initialError={oauthError} />
    </div>
  );
}

export default function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}): React.JSX.Element {
  return (
    <Suspense fallback={<div className="min-h-[24rem]" />}>
      <SignUpPageContent searchParams={searchParams} />
    </Suspense>
  );
}
