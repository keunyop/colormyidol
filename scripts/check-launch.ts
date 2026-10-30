import { site, databaseConfigured } from "../src/lib/config";
import { serviceClient } from "../src/lib/supabase/service";
const failures: string[] = [];
if (site.demo) failures.push("DEMO_MODE must be false for a real catalog launch.");
if (!databaseConfigured || !process.env.SUPABASE_SECRET_KEY)
  failures.push("Supabase publishable and server credentials are required.");
if (
  !process.env.SITE_URL ||
  !site.url.startsWith("https://") ||
  /localhost|127\.0\.0\.1/.test(site.url)
)
  failures.push(
    "Set SITE_URL to the verified HTTPS canonical origin; domain ownership is not inferred.",
  );
if (!site.operator || !site.email || !/^\S+@\S+\.\S+$/.test(site.email))
  failures.push("Configure a real operator and monitored contact email.");
if (!process.env.RATE_LIMIT_SECRET || process.env.RATE_LIMIT_SECRET.length < 32)
  failures.push("Set a random RATE_LIMIT_SECRET with at least 32 characters.");
for (const name of ["ADS_ENABLED", "PUBLIC_SIGNUP_ENABLED", "SUBSCRIPTIONS_ENABLED"])
  if (process.env[name] && process.env[name] !== "false")
    failures.push(`${name} must remain false in Phase 1.`);
if (databaseConfigured && process.env.SUPABASE_SECRET_KEY) {
  const db = serviceClient();
  const [pages, admins, bucket] = await Promise.all([
    db.from("pages").select("id").eq("status", "published").eq("is_demo", false),
    db.from("admin_users").select("user_id"),
    db.storage.getBucket("artwork-private"),
  ]);
  if (pages.error || !pages.data?.length)
    failures.push("Publish at least one reviewed, non-demo printable before launch.");
  if (admins.error || !admins.data?.length)
    failures.push("Invite and authorize at least one administrator.");
  if (bucket.error || bucket.data?.public !== false)
    failures.push("The artwork-private bucket must exist and be private.");
}
if (!process.env.OPENAI_API_KEY)
  console.log(
    "Image generation is unconfigured. Manual import can support Phase 1; do not claim automated generation has been tested.",
  );
if (failures.length) {
  for (const message of failures) console.error(`BLOCKER: ${message}`);
  process.exitCode = 1;
} else
  console.log(
    "Automated launch checks passed. Complete the human content, privacy, live-auth, storage, and provider verification in docs/DEPLOYMENT.md.",
  );
