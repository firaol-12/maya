import { NextResponse } from "next/server";
import { fulfillCheckoutSession } from "@/lib/checkout";
import { getStripe } from "@/lib/stripe";

/**
 * Stripe webhook: saves the order even if the shopper closes the tab before the success page loads.
 * Optional for the demo. Locally, run `stripe listen --forward-to localhost:3000/api/stripe/webhook`
 * and put the printed signing secret in STRIPE_WEBHOOK_SECRET.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!stripe || !secret || !signature) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });
  }

  let event;
  try {
    // The signature is checked against the raw body, so read it as text, not JSON.
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await fulfillCheckoutSession(event.data.object.id);
  }
  return NextResponse.json({ received: true });
}
