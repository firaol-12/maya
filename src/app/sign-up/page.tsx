import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { getSessionUser } from "@/lib/session";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign up" };

async function SignUpPageContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}): Promise<React.JSX.Element> {
  const next = safeNextPath((await searchParams).next);
  if (await getSessionUser()) redirect(next);
  return (
    <div className="flex justify-center px-4 py-12 sm:py-20">
      <AuthForm mode="sign-up" next={next} />
    </div>
  );
}

export default function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}): React.JSX.Element {
  return (
    <Suspense fallback={<div className="min-h-[24rem]" />}>
      <SignUpPageContent searchParams={searchParams} />
    </Suspense>
  );
}
