/** Pricing rules shared by the cart summary and Stripe Checkout, so the shopper pays what the cart shows. */
export const TAX_RATE = 0.08;
export const CURRENCY = "usd";

/** Basic abuse limits for one checkout. */
export const MAX_CART_LINES = 20;
export const MAX_QUANTITY_PER_ITEM = 10;

/** Stripe test card for the demo. See https://docs.stripe.com/testing */
export const STRIPE_TEST_CARD = "4242 4242 4242 4242";
