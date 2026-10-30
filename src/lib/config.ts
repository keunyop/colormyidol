export const brand = {
  name: "ColorMyIdol",
  tagline: "Color your favorite stars.",
  subtitle: "K-pop & Pop Star Coloring Pages",
} as const;
const url = process.env.SITE_URL || "http://localhost:3000";
export const site = {
  ...brand,
  url: new URL(url).origin,
  demo:
    process.env.DEMO_MODE === "true" ||
    (process.env.DEMO_MODE !== "false" && !process.env.NEXT_PUBLIC_SUPABASE_URL),
  operator: process.env.OPERATOR_NAME || "",
  email: process.env.CONTACT_EMAIL || "",
  verification: process.env.GOOGLE_SITE_VERIFICATION || undefined,
  // Phase 1 is server-disabled even if an environment switch is set prematurely.
  features: { ads: false, publicSignup: false, subscriptions: false },
};
export const databaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
export const generationConfigured = Boolean(process.env.OPENAI_API_KEY);
export function canonical(path: string) {
  return new URL(path, site.url).toString();
}
