import { currentUser, sameOrigin } from "@/lib/creator";
import { stripe } from "@/lib/billing";
import { site } from "@/lib/config";
import { serviceClient } from "@/lib/supabase/service";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const user = await currentUser();
  if (!user) return Response.redirect(site.url + "/account", 303);
  const { data } = await serviceClient()
    .from("creator_subscriptions")
    .select("customer_id")
    .eq("user_id", user.id)
    .order("valid_until", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return new Response(null, { status: 404 });
  const session = await stripe().billingPortal.sessions.create({
    customer: data.customer_id,
    return_url: site.url + "/account",
  });
  return Response.redirect(session.url, 303);
}
