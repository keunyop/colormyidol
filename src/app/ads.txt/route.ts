export const dynamic = "force-dynamic";
export function GET() {
  const id = process.env.ADSENSE_CLIENT_ID;
  if (process.env.DEMO_MODE === "true" || !/^ca-pub-\d{16}$/.test(id || ""))
    return new Response(null, { status: 404 });
  return new Response("google.com, " + id!.slice(3) + ", DIRECT, f08c47fec0942fa0\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
