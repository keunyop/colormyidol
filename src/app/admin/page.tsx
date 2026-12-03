import Link from "next/link";
import { getAdmin } from "@/lib/auth";
import { databaseConfigured, generationConfigured, site } from "@/lib/config";
import { serviceClient } from "@/lib/supabase/service";
import { signIn, signOut } from "./auth-actions";
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const admin = await getAdmin();
  const query = await searchParams;
  if (!admin)
    return (
      <div className="container page-space">
        <div className="prose">
          <p className="eyebrow violet">PRIVATE WORKSPACE</p>
          <h1>The ColorMyIdol studio</h1>
          <p>Sign in with an invited administrator account to prepare and review artwork.</p>
          {query.error && (
            <p className="error-message" role="alert">
              {query.error}
            </p>
          )}
          {!databaseConfigured ? (
            <div className="admin-notice">
              <h2>Admin authentication is not configured</h2>
              <p>
                Set the Supabase environment variables, apply the migration, and grant an invited
                operator access. Public demo browsing works without credentials.
              </p>
            </div>
          ) : (
            <form className="admin-form admin-panel" action={signIn}>
              <label>
                Admin email
                <input name="email" type="email" autoComplete="username" required />
              </label>
              <label>
                Password
                <input name="password" type="password" autoComplete="current-password" required />
              </label>
              <button className="button" type="submit">
                Sign in to the studio
              </button>
            </form>
          )}
          <Link className="text-link" href="/account">
            Go to my photo library
          </Link>
        </div>
      </div>
    );
  const db = serviceClient();
  const [pages, jobs] = await Promise.all([
    db
      .from("pages")
      .select("id,title,slug,status,difficulty,style,asset_version,is_demo")
      .order("updated_at", { ascending: false }),
    db
      .from("generation_jobs")
      .select("id,page_id,kind,status,attempts,error,ambiguous,created_at")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  if (pages.error || jobs.error)
    throw new Error("Studio data could not be loaded. Check migrations and credentials.");
  return (
    <div className="container page-space">
      <div className="admin-toolbar">
        <div>
          <p className="eyebrow violet">PRIVATE WORKSPACE</p>
          <h1>ColorMyIdol studio</h1>
        </div>
        <form action={signOut}>
          <button className="button secondary">Sign out</button>
        </form>
      </div>
      {query.error && (
        <p className="error-message" role="alert">
          {query.error}
        </p>
      )}
      {query.notice && (
        <p className="success-message" role="status">
          Changes saved.
        </p>
      )}
      <p>
        Generation:{" "}
        <strong>
          {generationConfigured
            ? "Configured — external credentials still require a successful live run"
            : "Not configured — manual line-art import is available"}
        </strong>
        . {site.demo && "The public catalog is currently showing local development demos."}
      </p>
      <nav className="workflow-nav" aria-label="Studio tasks">
        <a href="#artwork">Review artwork</a>
        <a href="#new-draft">Start a draft</a>
        <a href="#jobs">Check jobs</a>
      </nav>
      <div id="artwork" className="admin-panel">
        <h2>Artwork</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Difficulty / style</th>
                <th>Assets</th>
              </tr>
            </thead>
            <tbody>
              {pages.data.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/pages/${p.id}`}>{p.title}</Link>
                    {p.is_demo && " (demo)"}
                  </td>
                  <td>{p.status}</td>
                  <td>
                    {p.difficulty} / {p.style}
                  </td>
                  <td>{p.asset_version ? "Prepared" : "Needed"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!pages.data.length && <p>No drafts yet. Create your first artwork below.</p>}
      </div>
      <div className="admin-grid">
        <section className="admin-panel">
          <h2 id="new-draft">Start a draft</h2>
          <form className="admin-form" action="/api/admin/mutate" method="post">
            <input type="hidden" name="action" value="create" />
            <label>
              Working title
              <input
                name="title"
                minLength={4}
                maxLength={140}
                required
                placeholder="A useful descriptive title"
              />
            </label>
            <button className="button">Create draft</button>
          </form>
        </section>
        <section className="admin-panel">
          <h2>Create a collection</h2>
          <p className="fine-print">
            A collection appears publicly only after it contains published, non-demo artwork.
          </p>
          <form className="admin-form" action="/api/admin/mutate" method="post">
            <input type="hidden" name="action" value="create-collection" />
            <div className="form-row">
              <label>
                Title
                <input name="title" required minLength={3} />
              </label>
              <label>
                Slug
                <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
              </label>
            </div>
            <label>
              Original collection guidance
              <textarea name="description" minLength={40} required />
            </label>
            <div className="form-row">
              <label>
                Category
                <select name="category">
                  <option value="kpop">K-pop</option>
                  <option value="pop">Pop</option>
                  <option value="sports">Sports</option>
                  <option value="babies">Babies</option>
                  <option value="pets">Pets</option>
                  <option value="animals">Animals</option>
                </select>
              </label>
              <label>
                Aliases, comma separated
                <input name="aliases" />
              </label>
            </div>
            <button className="button">Save collection</button>
          </form>
        </section>
      </div>
      <section className="admin-panel">
        <h2 id="jobs">Recent jobs</h2>
        {!jobs.data.length && <p>No generation or export jobs yet.</p>}
        <p className="fine-print">
          Run the operator worker to process pending jobs. Failed ambiguous generations require
          billing review before any retry.
        </p>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Job / artwork</th>
                <th>Kind</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {jobs.data.map((j) => (
                <tr key={j.id}>
                  <td>
                    <Link href={`/admin/pages/${j.page_id}`} className="job-code">
                      {j.id}
                    </Link>
                  </td>
                  <td>{j.kind}</td>
                  <td>{j.status}</td>
                  <td>{j.attempts}/3</td>
                  <td>
                    {j.ambiguous ? "Ambiguous paid outcome. " : ""}
                    {j.error || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
