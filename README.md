# ColorMyIdol

Phase 1 of an English-language music-themed printable coloring-page catalog. Built with Next.js App Router, TypeScript, Tailwind CSS, Supabase Postgres/Auth/Storage, Sharp, and pdf-lib. Exact dependency versions and `package-lock.json` are included.

## Run locally

Use Node.js 22 or newer (developed with Node 24). On Windows PowerShell, use `npm.cmd` / `npx.cmd` if script execution policy blocks npm's PowerShell wrapper.

```sh
npm ci
npm run seed:demo
npm run dev
```

Open `http://localhost:3000`. No external credentials are needed for the development catalog, its 12 original fictional illustrations, or its real Letter/A4 downloads. Originals and prepared files live outside `public/`. Demo mode has an explicit banner, `noindex`, disallow-all robots, and an empty sitemap.

To configure the studio, copy `.env.example` to `.env.local` and follow [deployment setup](docs/DEPLOYMENT.md). Never put a server secret in a `NEXT_PUBLIC_` variable. Supabase Auth and Storage are real integrations; no administrator bypass is included.

```sh
npm run build
npm run start
npm run typecheck
npm test
# With the server running; uses installed Google Chrome by default:
npm run test:browser
```

`npm test` expects `npm run seed:demo` first. SQL/RLS tests run the migration in PGlite (real embedded PostgreSQL), with a small Auth/Storage schema fixture. They do not replace live Supabase Auth, PostgREST, or Storage integration tests.

## Implemented

- Server-rendered home, useful category hubs, collections, artwork detail, search with aliases/member/tags, URL filters, and crawlable pagination.
- Letter/A4 selection, guest PDF downloads, a print view using the same authorized PDF, and a browser PDF fallback.
- Protected studio: drafts, source uploads, line-art import, recorded rights evidence, output previews, human review, approve/publish/unpublish/archive.
- OpenAI Images API editing adapter with an environment-driven model. Default: `gpt-image-2.5-sunburst`, as documented when implemented. Calls run only in an operator worker, never in downloads or untracked HTTP background work.
- Persistent jobs, atomic claims, input hashes, unique idempotency keys, bounded retries, explicit failures, saved paid output checkpoints, and manual reconciliation for ambiguous paid outcomes.
- Raster signature/dimension/size validation and EXIF removal; immutable versioned exports, flattened watermarks, approximately 0.35-inch margins, preserved attribution, and preview/OG derivatives.
- RLS with public safe metadata only, live administrator membership, default-deny client writes/private storage, server-only entitlements, short-lived hashed abuse limits, and aggregate counters.
- Metadata, canonical configuration, breadcrumbs, CreativeWork/ImageObject data, robots and XML/image sitemap; truthful parent/contact/privacy copy.

The homepage title is **K-pop & Pop Star Coloring Pages — ColorMyIdol**. The canonical domain, operator identity, contact address, and verification token come from configuration, not an assumed brand domain.

## Content operations

Read [CONTENT-OPERATIONS.md](docs/CONTENT-OPERATIONS.md) before using source material. The demo vector originals and their provenance are in [content/DEMO-PROVENANCE.md](content/DEMO-PROVENANCE.md). They are fictional development examples, not celebrity likenesses or fabricated permission records.

```sh
# Optional: load fictional examples as PRIVATE, unreviewed Supabase demo drafts.
npm run seed:supabase
# Process one job, or keep a dedicated operator process running.
npm run worker -- --once
npm run worker
# Recover expired leases without calling the provider.
npm run worker -- --recover-only
# Deliberate retry after reviewing a failed request and provider billing:
npx tsx --env-file=.env.local scripts/retry-job.ts JOB_UUID --reviewed-provider-outcome
```

The worker requires `.env.local`. Keep it running on a trusted operator machine or supervised server with Node and Sharp; it is not a Vercel request handler. For provider generation, set `OPENAI_API_KEY`, `IMAGE_MODEL`, `IMAGE_SIZE`, and `IMAGE_QUALITY`. A provider key is optional if using manual line-art import. An optional operator cost estimate is stored only with its explicit basis; unknown costs are not presented as zero.

## Architecture and boundaries

| Area                                            | Location                                  |
| ----------------------------------------------- | ----------------------------------------- |
| Public UI and route handlers                    | `src/app`, `src/components`               |
| Site configuration / feature boundary           | `src/lib/config.ts`                       |
| PDF preparation and storage                     | `src/lib/assets`                          |
| Image editing provider / worker                 | `src/lib/generation`, `scripts/worker.ts` |
| Schema, RLS, publication invariants, job claims | `supabase/migrations`                     |
| Focused SQL, asset and browser tests            | `tests`                                   |

All live assets use the **private** `artwork-private` bucket. Safe watermarked previews are served through a publication-checked endpoint. This deliberately favors prompt withdrawal over a public-bucket URL that can continue serving a cached copy. Original/source/master/clean exports never enter client props, an unrestricted image optimizer, or public storage. Public PDF responses are streamed with `private, no-store` and `X-Robots-Tag: noindex`; public signed PDF URLs are not issued. In-flight responses and already saved files cannot be recalled. If signed delivery is introduced later, cap its lifetime at 60 seconds and document that revocation window.

Public catalog reads use a publishable-key client and RLS. React caching deduplicates rendering within a request only; catalog, download authorization and previews have no persistent shared cache. Publication changes also invalidate Next's layout cache. Unpublishing denies new previews, downloads, detail/search/catalog entries, and sitemap entries.

Phase 1 never enables public signup, subscriptions, ads, public uploads, online coloring, profiles, comments, notifications, or bulk packs. Server feature switches remain false even if an environment variable is accidentally set. No advertising or third-party analytics SDK is installed.

## Verification and launch status

See [VERIFICATION.md](docs/VERIFICATION.md) for actual checks and limits. A production launch still needs a configured Supabase project, invited admins, a verified canonical origin, monitored contact details, suitable reviewed content, operational retention choices, and live infrastructure tests. The paid image-editing path has not been called without credentials and must not be described as production-tested.

## Official references checked

- [Next.js App Router installation](https://nextjs.org/docs/app/getting-started/installation)
- [Tailwind with PostCSS](https://tailwindcss.com/docs/installation/using-postcss)
- [Supabase SSR clients and session refresh](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
- [Supabase storage bucket access](https://supabase.com/docs/guides/storage/buckets/fundamentals)
- [OpenAI image editing](https://developers.openai.com/api/docs/guides/image-generation)

The npm registry and installed SDK types were checked, rather than assuming compatibility from remembered version numbers. See [ROADMAP.md](docs/ROADMAP.md) for the small set of deferred capabilities.
