import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getAdmin } from "@/lib/auth";
import { serviceClient } from "@/lib/supabase/service";
import { generationConfigured } from "@/lib/config";
import { difficulties, styles, type AssetManifest } from "@/lib/types";
import { uuid } from "@/lib/validation";
function Hidden({ id, action }: { id: string; action: string }) {
  return (
    <>
      <input type="hidden" name="page_id" value={id} />
      <input type="hidden" name="action" value={action} />
    </>
  );
}
export default async function Editor({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  if (!(await getAdmin())) redirect("/admin");
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const query = await searchParams;
  const db = serviceClient();
  const [p, s, c, links, assets, jobs] = await Promise.all([
    db.from("pages").select("*").eq("id", id).single(),
    db.from("sources").select("*").eq("page_id", id).single(),
    db.from("collections").select("id,title"),
    db.from("page_collections").select("collection_id").eq("page_id", id),
    db
      .from("asset_versions")
      .select("*")
      .eq("page_id", id)
      .order("created_at", { ascending: false }),
    db
      .from("generation_jobs")
      .select(
        "id,status,kind,attempts,model,prompt_version,input_hash,error,ambiguous,cost_usd,cost_basis,provider_request_id,output_width,output_height",
      )
      .eq("page_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  if (p.error || !p.data) notFound();
  if (s.error || c.error || links.error || assets.error || jobs.error)
    throw new Error("Private content data could not be loaded.");
  const page = p.data;
  const source = s.data;
  const current = assets.data.find((a) => a.version === page.asset_version);
  const manifest = current?.manifest as AssetManifest | undefined;
  const locked = page.status === "published" || page.status === "archived";
  return (
    <div className="container page-space">
      <Link className="text-link" href="/admin">
        ← Back to studio
      </Link>
      <div className="admin-toolbar">
        <div>
          <p className="eyebrow violet">{page.status} · PRIVATE CONTENT WORKFLOW</p>
          <h1>{page.title}</h1>
        </div>
        {page.status === "published" && (
          <Link className="button secondary" href={`/coloring-pages/${page.slug}`}>
            View published page
          </Link>
        )}
      </div>
      {query.error && (
        <p role="alert" className="error-message">
          {query.error}
        </p>
      )}
      {query.notice && (
        <p role="status" className="success-message">
          Changes saved. Current status: {page.status}.
        </p>
      )}
      <nav className="workflow-nav" aria-label="Artwork review steps">
        <a href="#rights">Rights review</a>
        <a href="#proof">Print proof</a>
        <a href="#publication">Publication</a>
      </nav>
      {locked && (
        <p className="admin-notice">
          Unpublish or restore this page before editing metadata, rights, or assets.
        </p>
      )}
      <section className="admin-panel">
        <h2>1. Describe the artwork</h2>
        <form className="admin-form" action="/api/admin/mutate" method="post">
          <Hidden id={id} action="metadata" />
          <fieldset disabled={locked} className="admin-form">
            <div className="form-row">
              <label>
                Title
                <input
                  name="title"
                  required
                  minLength={4}
                  maxLength={140}
                  defaultValue={page.title}
                />
              </label>
              <label>
                Permanent slug
                <input
                  name="slug"
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  defaultValue={page.slug}
                />
              </label>
            </div>
            <label>
              Useful original description
              <textarea
                name="description"
                required
                minLength={40}
                maxLength={1200}
                defaultValue={page.description}
              />
            </label>
            <div className="form-row">
              <label>
                Difficulty
                <select name="difficulty" defaultValue={page.difficulty}>
                  {difficulties.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
              <label>
                Style
                <select name="style" defaultValue={page.style}>
                  {styles.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="form-row">
              <label>
                Member / subject
                <input name="member" defaultValue={page.member} />
              </label>
              <label>
                Search aliases, comma separated
                <input name="aliases" defaultValue={page.aliases.join(", ")} />
              </label>
            </div>
            <label>
              Descriptive tags, comma separated
              <input name="tags" defaultValue={page.tags.join(", ")} />
            </label>
            <fieldset>
              <legend>Collections</legend>
              {c.data.map((collection) => (
                <label className="checkbox-label" key={collection.id}>
                  <input
                    type="checkbox"
                    name="collections"
                    value={collection.id}
                    defaultChecked={links.data.some((l) => l.collection_id === collection.id)}
                  />
                  {collection.title}
                </label>
              ))}
            </fieldset>
            <button className="button">Save draft metadata</button>
          </fieldset>
        </form>
      </section>
      <section className="admin-panel">
        <h2 id="rights">2. Source & rights review</h2>
        <p>
          Record actual evidence and scope. A checkbox or fan-art disclaimer is not permission.
          Photo permissions and recognizable people, names, logos, or trademarks need separate
          review.
        </p>
        <form className="admin-form" action="/api/admin/mutate" method="post">
          <Hidden id={id} action="rights" />
          <fieldset disabled={locked} className="admin-form">
            {[
              ["owner_source", "Owner / source"],
              [
                "evidence",
                "Permission or license evidence (document reference, grant text, date, parties)",
              ],
              ["transformation_scope", "Permitted transformations"],
              ["distribution_scope", "Permitted distribution"],
              ["monetization_scope", "Monetization scope / limitations"],
              ["provider_processing_scope", "Permission for external image-provider processing"],
              [
                "recognizable_review",
                "Separate recognizable-person, name, logo & trademark review",
              ],
            ].map(([name, label]) => (
              <label key={name}>
                {label}
                <textarea name={name} defaultValue={source[name]} maxLength={10000} />
              </label>
            ))}
            <label>
              Required attribution (preserved in all exports)
              <input name="attribution" maxLength={200} defaultValue={source.attribution} />
            </label>
            <div className="form-row">
              <label>
                Territory
                <input name="territory" defaultValue={source.territory} placeholder="Worldwide" />
              </label>
              <label>
                Permission expires (UTC)
                <input
                  name="expires_at"
                  type="datetime-local"
                  defaultValue={source.expires_at?.slice(0, 16) || ""}
                />
              </label>
            </div>
            <p className="fine-print">
              Phase 1 publishes worldwide. Territory-restricted material cannot be published without
              a separate distribution design. Attribution changes require preparing assets again.
            </p>
            <label>
              Rights decision
              <select name="rights_status" defaultValue={source.rights_status}>
                <option value="pending">Pending review</option>
                <option value="approved">Approved based on recorded evidence</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>
            <label>
              <input type="checkbox" name="share_original" defaultChecked={source.share_original} />{" "}
              I have distribution rights to include the original photo in public previews and
              downloads.
            </label>
            <button className="button">Save rights review</button>
          </fieldset>
        </form>
      </section>
      <div className="admin-grid">
        <section className="admin-panel">
          <h2>3. Source photo</h2>
          <p className="fine-print">
            JPEG, PNG, or WebP, up to 4 MB; 512–10,000 pixels per side and 40 megapixels maximum.
            Metadata is stripped. Uploading a new source resets rights approval.
          </p>
          <form
            className="admin-form"
            action="/api/admin/mutate"
            method="post"
            encType="multipart/form-data"
          >
            <Hidden id={id} action="upload-source" />
            <label>
              Permitted source image
              <input
                disabled={locked}
                type="file"
                name="file"
                accept="image/jpeg,image/png,image/webp"
                required
              />
            </label>
            <button disabled={locked} className="button">
              Upload private source
            </button>
          </form>
          {source.source_key && (
            <a
              className="text-link"
              href={`/api/admin/previews/${id}?asset=source`}
              target="_blank"
              rel="noopener"
            >
              Open private source →
            </a>
          )}
          <form className="admin-form" action="/api/admin/mutate" method="post">
            <Hidden id={id} action="generate" />
            <p className="fine-print">
              {generationConfigured
                ? "Generation sends this permitted source to the configured provider. The worker runs the paid request; outputs remain drafts."
                : "Generation is unavailable. Configure OPENAI_API_KEY or use manual import."}
            </p>
            <button
              disabled={locked || !generationConfigured || !source.source_key}
              className="button secondary"
            >
              Queue photo-to-line-art generation
            </button>
          </form>
        </section>
        <section className="admin-panel">
          <h2>Import artwork versions</h2>
          <form
            className="admin-form"
            action="/api/admin/mutate"
            method="post"
            encType="multipart/form-data"
          >
            <Hidden id={id} action="upload-colored" />
            <label>
              Colored example
              <input
                type="file"
                name="file"
                accept="image/png,image/jpeg,image/webp"
                required
                disabled={locked}
              />
            </label>
            <button disabled={locked}>Save colored example</button>
          </form>
          <p className="fine-print">
            Import an externally created, permitted raster illustration through the same review
            process. Use roughly 2400 × 3100 pixels for full-page detail near 300 DPI. Upscaling
            does not create detail.
          </p>
          <form
            className="admin-form"
            action="/api/admin/mutate"
            method="post"
            encType="multipart/form-data"
          >
            <Hidden id={id} action="import-line-art" />
            <label>
              Line-art image
              <input
                disabled={locked}
                type="file"
                name="file"
                accept="image/jpeg,image/png,image/webp"
                required
              />
            </label>
            <button disabled={locked} className="button">
              Import & queue exports
            </button>
          </form>
          {source.line_art_key && (
            <form action="/api/admin/mutate" method="post">
              <Hidden id={id} action="prepare" />
              <p className="fine-print">
                Changed attribution? Prepare a new version before reviewing.
              </p>
              <button className="button secondary" disabled={locked}>
                Rebuild exports
              </button>
            </form>
          )}
        </section>
      </div>
      <section className="admin-panel">
        <h2 id="proof">4. Preview & human review</h2>
        {current ? (
          <>
            <p>
              Version <code>{current.version}</code> · {manifest?.width} × {manifest?.height} pixels
              · Letter {manifest?.dpi.letter} DPI / A4 {manifest?.dpi.a4} DPI
            </p>
            {manifest && Math.min(manifest.dpi.letter, manifest.dpi.a4) < 250 && (
              <p className="error-message">
                This artwork is below the approximate 300 DPI target. Inspect print quality at
                actual size; enlarging pixels adds no detail.
              </p>
            )}
            <div className="private-previews">
              {[
                ["preview", "Watermarked preview"],
                ["letter", "Free Letter PDF"],
                ["a4", "Free A4 PDF"],
                ["clean-letter", "Private clean Letter"],
                ["clean-a4", "Private clean A4"],
              ].map(([key, label]) => (
                <a
                  href={`/api/admin/previews/${id}?asset=${key}`}
                  key={key}
                  target="_blank"
                  rel="noopener"
                >
                  {label}
                </a>
              ))}
            </div>
            <img
              src={`/api/admin/previews/${id}?asset=preview`}
              alt="Private current watermarked artwork for content review"
              width="300"
              height="392"
            />
            <form className="admin-form" action="/api/admin/mutate" method="post">
              <Hidden id={id} action="review" />
              {[
                ["likeness", "Recognizable subject, names, and marks match the rights review"],
                ["anatomy", "Hands, eyes, facial features, and anatomy are suitable"],
                ["clothing", "Clothing and subject matter are age appropriate"],
                ["closed_shapes", "Contours are clean and coloring regions are usable"],
                ["margins", "Safe margins and attribution have been checked"],
                ["print_quality", "Both page-size PDFs were inspected at actual print size"],
              ].map(([name, label]) => (
                <label className="checkbox-label" key={name}>
                  <input
                    disabled={locked}
                    type="checkbox"
                    name={name}
                    required
                    defaultChecked={current.content_checks[name] === true}
                  />
                  {label}
                </label>
              ))}
              <button disabled={locked} className="button">
                Record content approval
              </button>
            </form>
          </>
        ) : (
          <p>Prepared assets will appear here after the operator worker finishes the job.</p>
        )}
      </section>
      <section className="admin-panel">
        <h2 id="publication">5. Publication</h2>
        <p>
          Rights evidence, valid scope, current assets, required attribution, and all six human
          checks must pass. Demo records never enter the production catalog.
        </p>
        <div className="admin-actions">
          {[
            ["approve", "Approve for publication"],
            ["publish", "Publish to public gallery"],
            ["unpublish", "Unpublish"],
            ["archive", "Archive"],
            ["restore", "Restore to draft"],
          ].map(([action, label]) => (
            <form key={action} action="/api/admin/mutate" method="post">
              <Hidden id={id} action={action} />
              <button className={action === "publish" ? "button" : "button secondary"}>
                {label}
              </button>
            </form>
          ))}
        </div>
        <p className="fine-print">
          Unpublishing immediately denies new requests to the catalog, preview, sitemap, and
          download service. Already received files or in-flight responses cannot be recalled. This
          implementation does not issue public signed PDF links.
        </p>
      </section>
      <section className="admin-panel">
        <h2>Generation &amp; preparation history</h2>
        {!jobs.data.length && <p>No jobs have been queued for this artwork.</p>}
        {jobs.data.map((j) => (
          <div key={j.id} className="small-tip">
            <p>
              <strong>
                {j.kind} · {j.status}
              </strong>{" "}
              · Attempt {j.attempts}/3 · {j.model || "Local PDF preparation"}
            </p>
            <p className="job-code">
              Job {j.id}
              <br />
              Input SHA-256 {j.input_hash}
              <br />
              Prompt {j.prompt_version} · Request {j.provider_request_id || "not reported"}
              <br />
              Output {j.output_width || "—"} × {j.output_height || "—"}
            </p>
            <p>
              Cost: {j.cost_usd === null ? "unknown" : `estimated $${j.cost_usd} USD`} ·{" "}
              {j.cost_basis || "No reported estimate"}
            </p>
            {j.error && (
              <p className="error-message">
                {j.error}
                {j.ambiguous && " Provider billing review is required before a deliberate retry."}
              </p>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
