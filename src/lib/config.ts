export const brand = {
  name: "ColorMyIdol",
  tagline: "Color What You Love.",
  seoTitle: "ColorMyIdol – Free Coloring Pages & Photo to Coloring Page",
  subtitle: "K-pop & Sports Coloring Pages",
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
  features: {
    ads:
      process.env.ADS_ENABLED === "true" &&
      /^ca-pub-\d{16}$/.test(process.env.ADSENSE_CLIENT_ID || "") &&
      /^\d+$/.test(process.env.ADSENSE_SLOT_ID || ""),
  },
};
export const databaseConfigured = Boolean(
  !site.demo &&
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
export const generationConfigured = Boolean(process.env.OPENAI_API_KEY);
export function canonical(path: string) {
  return new URL(path, site.url).toString();
}
