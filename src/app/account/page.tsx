import Link from "next/link";
import { currentUser } from "@/lib/creator";
import { site, databaseConfigured } from "@/lib/config";
import { serviceClient } from "@/lib/supabase/service";
import { billingReady, packPoints } from "@/lib/billing";
import { authenticate, signOut, makePrivate } from "./actions";
export const metadata = { title: "My account", robots: { index: false } };
const messages: Record<string, string> = {
  confirmation: "Check your email to confirm your account, then sign in.",
  invalid: "Check your email and password and try again.",
  unavailable: "Accounts are unavailable in this preview.",
  processing: "Checkout received. Refresh your account after payment is confirmed.",
  billing: "Payments are not connected yet.",
};
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const user = await currentUser(),
    message = messages[(await searchParams).message || ""];
  if (!user)
    return (
      <section className="container page-space account">
        <h1>My account</h1>
        <p>Sign in to save your photo projects. Family photos start private.</p>
        {message && <p role="status">{message}</p>}
        {site.demo || !databaseConfigured ? (
          <p>
            Accounts are unavailable in this preview.{" "}
            <Link href="/#gallery">Explore free printables</Link>
          </p>
        ) : (
          <form action={authenticate} className="creator-form">
            <label>
              Email
              <input name="email" type="email" required autoComplete="email" />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                minLength={8}
                maxLength={128}
              />
            </label>
            <button name="intent" value="signin" className="button">
              Sign in
            </button>
            <button name="intent" value="signup">
              Create an account
            </button>
          </form>
        )}
      </section>
    );
  const db = serviceClient();
  const [account, sub, pages] = await Promise.all([
    db.from("creator_accounts").select("points,free_used").eq("user_id", user.id).maybeSingle(),
    db
      .from("creator_subscriptions")
      .select("valid_until")
      .eq("user_id", user.id)
      .order("valid_until", { ascending: false })
      .limit(1)
      .maybeSingle(),
    db
      .from("creations")
      .select("id,title,status,visibility")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
  ]);
  if (account.error || sub.error || pages.error)
    throw new Error("Library temporarily unavailable.");
  return (
    <section className="container page-space account">
      <h1>My account</h1>
      <p>{user.email}</p>
      {message && <p role="status">{message}</p>}
      <details className="account-plan">
        <summary>Plan and points · {account.data?.points || 0} points</summary>
        <p>
          <strong>{account.data?.points || 0} points</strong> ·{" "}
          {account.data?.free_used ? "Free conversion used" : "One free conversion available"} ·{" "}
          {sub.data && Date.parse(sub.data.valid_until) > Date.now()
            ? "Subscription active"
            : "Free plan"}
        </p>
        {billingReady() ? (
          <form action="/api/billing/checkout" method="post">
            <button name="kind" value="points">
              Buy {packPoints} points
            </button>{" "}
            <button name="kind" value="subscription">
              Subscribe
            </button>
          </form>
        ) : (
          <p>Point purchases and subscriptions will be available when billing opens.</p>
        )}
        {sub.data && (
          <form action="/api/billing/portal" method="post">
            <button>Manage subscription</button>
          </form>
        )}
      </details>
      <h2>My library</h2>
      <Link className="button" href="/#upload">
        Create a coloring page
      </Link>
      {pages.data.length === 0 ? (
        <p className="library-empty">
          Your library is empty. Create a page from a photo to save it here.
        </p>
      ) : (
        <ul className="library-list">
          {pages.data.map((p) => (
            <li key={p.id}>
              {p.status === "ready" ? <Link href={"/creations/" + p.id}>{p.title}</Link> : p.title}{" "}
              <small>
                {p.status} · {p.visibility === "private" ? "Private library" : "Public gallery"}
              </small>
              {p.status === "ready" && p.visibility === "public" && (
                <form action={makePrivate}>
                  <input type="hidden" name="id" value={p.id} />
                  <button>Make private</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      <form action={signOut}>
        <button>Sign out</button>
      </form>
    </section>
  );
}
