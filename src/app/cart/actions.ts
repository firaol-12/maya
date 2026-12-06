"use server";
import { headers } from "next/headers";
import { createCheckoutSession, parseCheckoutLines } from "@/lib/checkout";
import type { StartCheckoutResult } from "@/lib/checkout";
import { getSessionUser } from "@/lib/session";

/** Starts Stripe Checkout for the cart and returns the hosted payment page URL. */
export async function startCheckout(input: unknown): Promise<StartCheckoutResult> {
  const lines = parseCheckoutLines(input);
  if (!lines) return { ok: false, error: "Your cart could not be read. Refresh the page and try again." };

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const appUrl = host ? `${proto}://${host}` : (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");

  const user = await getSessionUser();
  try {
    return await createCheckoutSession(lines, user?.id ?? null, appUrl);
  } catch (error: unknown) {
    console.error("[Maya] Stripe checkout failed:", error);
    return { ok: false, error: "Checkout could not start. Check your Stripe test key and try again." };
  }
}
