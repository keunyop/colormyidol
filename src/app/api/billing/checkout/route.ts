import { currentUser, sameOrigin } from "@/lib/creator";
import { stripe, packPoints, billingReady } from "@/lib/billing";
import { site } from "@/lib/config";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const user = await currentUser();
  if (!user) return Response.redirect(site.url + "/account", 303);
  if (!billingReady()) return Response.redirect(site.url + "/account?message=billing", 303);
  const kind = (await request.formData()).get("kind");
  if (kind !== "points" && kind !== "subscription") return new Response(null, { status: 400 });
  const recurring = kind === "subscription";
  const metadata = { app: "colormyidol", user_id: user.id, kind, points: String(packPoints) };
  const session = await stripe().checkout.sessions.create({
    mode: recurring ? "subscription" : "payment",
    line_items: [
      {
        price: recurring
          ? process.env.STRIPE_SUBSCRIPTION_PRICE_ID!
          : process.env.STRIPE_POINTS_PRICE_ID!,
        quantity: 1,
      },
    ],
    metadata,
    customer_email: user.email,
    client_reference_id: user.id,
    integration_identifier: "colormyidol_hqkudbxa",
    ...(recurring ? { subscription_data: { metadata } } : {}),
    success_url: site.url + "/account?message=processing",
    cancel_url: site.url + "/account",
  });
  return Response.redirect(session.url!, 303);
}
