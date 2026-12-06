import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MayaLoader } from "@/components/ui/MayaLoader";
import { ClearCartOnMount } from "@/components/cart/ClearCartOnMount";
import { fulfillCheckoutSession } from "@/lib/checkout";
import type { FulfillResult } from "@/lib/checkout";

export const metadata: Metadata = { title: "Order confirmed" };

interface SuccessPageProps {
  searchParams: Promise<{ session_id?: string }>;
}

async function Confirmation({ searchParams }: SuccessPageProps): Promise<React.JSX.Element> {
  const { session_id: sessionId } = await searchParams;
  let result: FulfillResult = { status: "not_found" };
  if (sessionId) {
    try {
      result = await fulfillCheckoutSession(sessionId);
    } catch (error: unknown) {
      console.error("[Maya] Could not save paid order:", error);
    }
  }

  if (result.status !== "paid") {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <CircleAlert className="size-12 text-brand-500" aria-hidden="true" />
        <h1 className="text-2xl font-bold">
          {result.status === "unpaid" ? "Payment not completed" : "We couldn't find this payment"}
        </h1>
        <p className="max-w-sm text-sm text-neutral-500">
          {result.status === "unpaid"
            ? "Stripe has not confirmed this payment yet. Your cart is unchanged, so you can try again."
            : "If you were charged, your order will still appear once Stripe confirms it."}
        </p>
        <Button asChild>
          <Link href="/cart">Back to cart</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <ClearCartOnMount />
      <span className="flex size-16 items-center justify-center rounded-full bg-brand-50">
        <CircleCheck className="size-9 text-brand-500" aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-bold sm:text-3xl">Thank you, your order is confirmed</h1>
      <p className="text-sm text-neutral-500">
        Order <span className="font-semibold text-foreground">#{result.orderNumber}</span> · Paid ${result.total.toFixed(2)} with Stripe (test mode)
      </p>
      <Button asChild size="lg" className="mt-2">
        <Link href="/">Continue shopping</Link>
      </Button>
    </div>
  );
}

export default function CheckoutSuccessPage(props: SuccessPageProps): React.JSX.Element {
  return (
    <main className="relative mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-16">
      <Suspense fallback={<MayaLoader label="Confirming your payment…" />}>
        <Confirmation {...props} />
      </Suspense>
    </main>
  );
}
