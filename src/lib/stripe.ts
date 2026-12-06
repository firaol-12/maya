import Stripe from "stripe";

/**
 * Stripe server client. Server only: `STRIPE_SECRET_KEY` must never reach the browser.
 * Returns null when the key is not set, so the shop still runs and checkout shows a clear message.
 */
let client: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client ??= new Stripe(key, { appInfo: { name: "Maya" } });
  return client;
}

/** True for test-mode keys (`sk_test_...`). The demo refuses live keys so no real card is ever charged. */
export function isTestKey(): boolean {
  return process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ?? false;
}
