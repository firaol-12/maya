import React, { Suspense } from "react";
import type { Metadata } from "next";
import { BecomeSellerButton } from "@/components/dashboard/BecomeSellerButton";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Seller dashboard" };

async function DashboardContent(): Promise<React.JSX.Element> {
  const user = await requireUser();

  if (user.role !== "seller") {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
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

  const productCount = await db.product.count({ where: { sellerId: user.id } });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold">Welcome, {user.name}</h1>
      <p className="mt-1 text-neutral-500">Your seller dashboard.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl bg-brand-50 dark:bg-neutral-900 p-6">
          <p className="text-sm text-neutral-500">Your products</p>
          <p className="mt-1 text-3xl font-bold">{productCount}</p>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage(): React.JSX.Element {
  return (
    <Suspense fallback={<div className="min-h-[24rem]" />}>
      <DashboardContent />
    </Suspense>
  );
}
