import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser, cleanAccess, findCreation } from "@/lib/creator";
import { uuid } from "@/lib/validation";
import { DetailArtworkPreview } from "@/components/artwork-preview";
export const metadata = { title: "Saved coloring page", robots: { index: false, follow: false } };
export default async function Creation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const user = await currentUser(),
    row = await findCreation(id, user?.id);
  if (!row) notFound();
  const url = "/api/previews/" + id;
  return (
    <section className="container page-space account">
      {user && (
        <Link className="text-link" href="/account">
          ← My library
        </Link>
      )}
      <h1>{row.title}</h1>
      <DetailArtworkPreview
        id={id}
        slug={id}
        title={row.title}
        lineUrl={url}
        coloredUrl={url + "?format=colored"}
        originalUrl={url + "?format=original"}
        width={row.manifest.width}
        height={row.manifest.height}
        clean={!!user && (await cleanAccess(user.id, id))}
        signedIn={!!user}
      />
    </section>
  );
}
