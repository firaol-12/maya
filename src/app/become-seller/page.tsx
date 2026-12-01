import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BecomeSellerButton } from "@/components/dashboard/BecomeSellerButton";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sellers only" };

async function BecomeSellerContent(): Promise<React.JSX.Element> {
  const user = await requireUser();
  if (user.role === "seller") redirect("/dashboard");
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Sellers only</h1>
      <p className="mt-2 text-neutral-500">
        The dashboard is available to seller accounts. You are signed in as a shopper.
      </p>
      <div className="mt-6 flex justify-center">
        <BecomeSellerButton />
      </div>
    </div>
  );
}

export default function BecomeSellerPage(): React.JSX.Element {
  return (
    <Suspense fallback={<div className="min-h-[24rem]" />}>
      <BecomeSellerContent />
    </Suspense>
  );
}
