import "server-only";
import Stripe from "stripe";
export const packPoints = Number(process.env.STRIPE_PACK_POINTS || 10);
export function billingReady() {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
    process.env.STRIPE_WEBHOOK_SECRET &&
    process.env.STRIPE_POINTS_PRICE_ID &&
    process.env.STRIPE_SUBSCRIPTION_PRICE_ID &&
    Number.isInteger(packPoints) &&
    packPoints > 0 &&
    packPoints <= 10000,
  );
}
export function stripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!);
}
