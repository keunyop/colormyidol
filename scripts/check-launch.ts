import { site, databaseConfigured } from "../src/lib/config";
import { serviceClient } from "../src/lib/supabase/service";
import { S3Client, GetPublicAccessBlockCommand } from "@aws-sdk/client-s3";
const issues: string[] = [];
if (site.demo) issues.push("Set DEMO_MODE=false for production.");
if (!process.env.SITE_URL?.startsWith("https://") || !site.operator || !site.email.includes("@"))
  issues.push("Set the verified HTTPS SITE_URL, OPERATOR_NAME and CONTACT_EMAIL.");
if (!process.env.RATE_LIMIT_SECRET || process.env.RATE_LIMIT_SECRET.length < 32)
  issues.push("Configure RATE_LIMIT_SECRET (32+ random characters).");
if (!databaseConfigured || !process.env.SUPABASE_SECRET_KEY)
  issues.push("Configure the Supabase project URL, publishable key and server secret.");
else {
  const db = serviceClient();
  const [pages, admin, accounts] = await Promise.all([
    db
      .from("pages")
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .eq("is_demo", false),
    db.from("admin_users").select("user_id").limit(1),
    db.from("creator_accounts").select("user_id").limit(1),
  ]);
  if (pages.error || !pages.count) issues.push("Publish a reviewed studio design.");
  if (admin.error || !admin.data?.length)
    issues.push("Grant an operator access to the ColorMyIdol studio.");
  if (accounts.error) issues.push("Verify colormyidol schema access and migrations.");
}
if (!process.env.AWS_S3_BUCKET || !process.env.AWS_REGION)
  issues.push("Configure the private AWS bucket and region.");
else
  try {
    const result = await new S3Client({}).send(
      new GetPublicAccessBlockCommand({ Bucket: process.env.AWS_S3_BUCKET }),
    );
    const policy = result.PublicAccessBlockConfiguration;
    if (
      !policy?.BlockPublicAcls ||
      !policy.BlockPublicPolicy ||
      !policy.IgnorePublicAcls ||
      !policy.RestrictPublicBuckets
    )
      issues.push("Enable all four Block Public Access settings on the S3 bucket.");
  } catch {
    issues.push("Bucket privacy could not be verified with this operator identity.");
  }
if (!process.env.OPENAI_API_KEY)
  issues.push("Configure the image generation provider and verify a real conversion.");
if (!process.env.STRIPE_SECRET_KEY)
  console.log("Billing is deferred. Purchases remain unavailable.");
for (const item of issues) console.error("Pending — " + item);
if (issues.length) process.exitCode = 1;
else
  console.log(
    "Infrastructure checks passed. Verify signup, paid conversion, payment and consent on the deployed domain.",
  );
