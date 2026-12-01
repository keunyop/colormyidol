import Stripe from "stripe";
import { stripe } from "@/lib/billing";
import { uuid } from "@/lib/validation";
import { serviceClient } from "@/lib/supabase/service";

export async function POST(request: Request) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET)
    return new Response(null, { status: 503 });
  const client = stripe();
  let event: Stripe.Event;
  try {
    event = client.webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") || "",
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return new Response(null, { status: 400 });
  }
  const db = serviceClient();
  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object,
      m = session.metadata;
    if (
      session.mode === "payment" &&
      session.payment_status === "paid" &&
      m?.app === "colormyidol" &&
      m.kind === "points" &&
      uuid.safeParse(m.user_id).success &&
      session.client_reference_id === m.user_id
    ) {
      const { error } = await db.rpc("credit_purchase", {
        p_user: m.user_id,
        p_session: session.id,
        p_points: Number(m.points),
      });
      if (error) return new Response(null, { status: 503 });
    }
  } else if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    if (event.data.object.metadata.app !== "colormyidol")
      return new Response(null, { status: 200 });
    const sub = await client.subscriptions.retrieve(event.data.object.id);
    if (!uuid.safeParse(sub.metadata.user_id).success) return new Response(null, { status: 400 });
    const item = sub.items.data.find(
      (i) => i.price.id === process.env.STRIPE_SUBSCRIPTION_PRICE_ID,
    );
    const end = item && ["active", "trialing"].includes(sub.status) ? item.current_period_end : 0;
    const { error } = await db.rpc("sync_subscription", {
      p_user: sub.metadata.user_id,
      p_sub: sub.id,
      p_customer: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
      p_until: new Date(end * 1000).toISOString(),
      p_time: event.created,
    });
    if (error) return new Response(null, { status: 503 });
  }
  return new Response(null, { status: 200 });
}
