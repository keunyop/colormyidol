import { currentUser, cleanAccess, sameOrigin } from "@/lib/creator";
import { accessibleArtwork } from "@/lib/catalog";
export async function POST(request: Request, { params }: { params: Promise<{ pageId: string }> }) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to unlock this page." }, { status: 401 });
  const { pageId } = await params;
  if (!(await accessibleArtwork(pageId))) return new Response(null, { status: 404 });
  if (!(await cleanAccess(user.id, pageId, true)))
    return Response.json(
      { error: "You need one point. Visit My account to add points." },
      { status: 402 },
    );
  return Response.json({ unlocked: true });
}
