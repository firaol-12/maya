import type Stripe from "stripe";
import { CURRENCY, MAX_CART_LINES, MAX_QUANTITY_PER_ITEM, TAX_RATE } from "@/constants/checkout";
import { db } from "@/lib/db";
import { getStripe, isTestKey } from "@/lib/stripe";

export interface CheckoutLine {
  productId: string;
  quantity: number;
}

export type StartCheckoutResult = { ok: true; url: string } | { ok: false; error: string };

const toCents = (dollars: number): number => Math.round(dollars * 100);

/** Narrows untrusted input from the browser to a clean list of lines. */
export function parseCheckoutLines(input: unknown): CheckoutLine[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_CART_LINES) return null;
  const lines: CheckoutLine[] = [];
  for (const raw of input) {
    if (typeof raw !== "object" || raw === null) return null;
    const { productId, quantity } = raw as Record<string, unknown>;
    if (typeof productId !== "string" || productId.length > 64) return null;
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY_PER_ITEM) {
      return null;
    }
    lines.push({ productId, quantity });
  }
  return lines;
}

/**
 * Creates a Stripe Checkout Session from the cart. Prices and stock come from the database,
 * never from the browser. No order is saved yet: it is created only once Stripe confirms payment.
 */
export async function createCheckoutSession(
  lines: CheckoutLine[],
  buyerId: string | null,
  appUrl: string,
): Promise<StartCheckoutResult> {
  const stripe = getStripe();
  if (!stripe) return { ok: false, error: "Payments are not set up yet. Add STRIPE_SECRET_KEY to .env.local." };
  if (!isTestKey()) return { ok: false, error: "This demo only accepts Stripe test keys (sk_test_...)." };

  const ids = [...new Set(lines.map((l) => l.productId))];
  const products = await db.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, price: true, stock: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  let subtotalCents = 0;
  for (const line of lines) {
    const product = byId.get(line.productId);
    if (!product) return { ok: false, error: "An item in your cart is no longer available. Remove it and try again." };
    if (product.stock < line.quantity) {
      return {
        ok: false,
        error:
          product.stock === 0
            ? `${product.name} is out of stock. Remove it to continue.`
            : `Only ${product.stock} of ${product.name} left. Lower the quantity to continue.`,
      };
    }
    const unitCents = toCents(product.price.toNumber());
    subtotalCents += unitCents * line.quantity;
    lineItems.push({
      quantity: line.quantity,
      price_data: {
        currency: CURRENCY,
        unit_amount: unitCents,
        // productId travels with the payment, so the order can be rebuilt from Stripe's own record.
        product_data: { name: product.name, metadata: { productId: product.id } },
      },
    });
  }
  lineItems.push({
    quantity: 1,
    price_data: {
      currency: CURRENCY,
      unit_amount: Math.round(subtotalCents * TAX_RATE),
      product_data: { name: `Estimated tax (${Math.round(TAX_RATE * 100)}%)`, metadata: { kind: "tax" } },
    },
  });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: lineItems,
    success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/cart?checkout=canceled`,
    metadata: buyerId ? { buyerId } : {},
  });
  if (!session.url) return { ok: false, error: "Stripe did not return a checkout page. Please try again." };
  return { ok: true, url: session.url };
}

export type FulfillResult =
  | { status: "paid"; orderNumber: number; total: number }
  | { status: "unpaid" }
  | { status: "not_found" };

/**
 * Saves the order for a paid Checkout Session. Safe to call more than once (success page and webhook):
 * the session id is stored as a unique `paymentRef`, so the same payment never creates two orders.
 */
export async function fulfillCheckoutSession(sessionId: string): Promise<FulfillResult> {
  const stripe = getStripe();
  if (!stripe || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) return { status: "not_found" };

  const existing = await db.order.findUnique({ where: { paymentRef: sessionId }, select: { number: true, total: true } });
  if (existing) return { status: "paid", orderNumber: existing.number, total: existing.total.toNumber() };

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["line_items.data.price.product"] });
  } catch {
    return { status: "not_found" };
  }
  if (session.payment_status !== "paid") return { status: "unpaid" };

  const items: { productId: string; quantity: number; unitPrice: number }[] = [];
  for (const li of session.line_items?.data ?? []) {
    const product = li.price?.product;
    const productId = typeof product === "object" && product && !("deleted" in product && product.deleted)
      ? (product as Stripe.Product).metadata.productId
      : undefined;
    if (!productId || !li.quantity) continue; // the tax line has no productId
    items.push({ productId, quantity: li.quantity, unitPrice: (li.price?.unit_amount ?? 0) / 100 });
  }

  const buyerId = session.metadata?.buyerId ?? null;
  const total = (session.amount_total ?? 0) / 100;
  try {
    const order = await db.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          paymentRef: session.id,
          status: "paid",
          total,
          buyerId,
          buyerName: session.customer_details?.name || "Guest shopper",
          items: { create: items },
        },
        select: { number: true },
      });
      for (const item of items) {
        await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
      }
      return created;
    });
    return { status: "paid", orderNumber: order.number, total };
  } catch (error: unknown) {
    // Another request (the webhook or a page refresh) saved it first.
    const saved = await db.order.findUnique({ where: { paymentRef: sessionId }, select: { number: true, total: true } });
    if (saved) return { status: "paid", orderNumber: saved.number, total: saved.total.toNumber() };
    throw error;
  }
}
