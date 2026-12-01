# Content operations

## Source and scope

Only an invited, authorized operator can create drafts, upload sources, queue generation, or open private previews. Sign in through `/admin`. Administrative membership is read live from `admin_users`; editable user metadata cannot grant access.

Create a collection with original useful guidance, then a draft with a descriptive title and a permanent slug. Add subject/member, aliases, tags, difficulty, style, and collection membership. Do not create empty real-celebrity landing pages. Fictional characters must remain clearly identified as fictional.

Record the source/owner, actual evidence (grant text or a private document reference, parties and date), permitted transformation and distribution, monetization limits, attribution, expiry, and territory. A checkbox alone is not evidence. Review recognizable people, names, logos, and trademarks separately from photo permissions. The public catalog is worldwide, so territory-restricted sources are blocked in Phase 1. An expiry removes public access through RLS even if an operator forgets to manually unpublish.

Do not scrape social networks, competitor drawings, album/press photographs, official logos, or film characters. A fan-art disclaimer does not replace clearance. Do not use material whose required branding is inconsistent with a future watermark-free product promise. Record noncommercial restrictions accurately; Downloads can be unlocked with points or a subscription. Review the commercial distribution rights before publication.

Private evidence can be recorded as detailed text or a reference to an operator-controlled private document. There is no public evidence attachment endpoint. Never paste credentials into evidence fields.

## Import or generate

Source and line-art uploads accept only signature-verified JPEG, PNG, or WebP up to 4 MB; minimum 512 pixels per side, maximum 10,000 per side and 40 megapixels. Animated/multipage input and SVG uploads are rejected. Images are oriented, flattened onto white, and re-encoded without EXIF. Four MB keeps uploads within Vercel's request-body boundary including modest multipart overhead.

For automated editing, first approve the actual source rights and record permission for external provider processing. Review the provider's account terms and retention before sending source material. Queue the job, then run the worker. The current adapter calls OpenAI's documented `images.edit` API; it does not simulate a conversion. Model, size, and quality are environment-driven and snapshotted in the job. Jobs store provider, prompt version, settings, input hash, timestamps, dimensions, request identifier when returned, usage, and a cost estimate with its basis (or an explicit unknown).

If the key is absent, use **Import & queue exports** for permitted externally produced line art. This exercises the output/review path, not the untested provider integration. Generated images are often below full-page 300 DPI at the default 1024×1536 size. The studio displays effective print DPI; enlarging pixels does not manufacture detail. Obtain genuinely higher-resolution source art or a supported larger provider output when needed, and inspect actual print quality.

## Worker recovery

Use `npm run worker -- --once` for one job or `npm run worker` for a supervised operator process. Polling is local and persistent job state is in Postgres. Claims use row locks and `SKIP LOCKED`; only one active job per page and one job per exact input/settings/attribution key are permitted. Normal local preparation failures and explicit provider 429s have at most three attempts and bounded backoff. Provider SDK automatic retries are disabled.

After 20 minutes, expired leases are recovered at worker startup or with `--recover-only`. A paid call that may have started but has no persisted output is marked failed/ambiguous, never automatically retried. The synchronous Images API has no job-status polling contract used by this adapter. Review provider request logs/billing before a deliberate retry. If the provider completed but the process died before saving output, another request can cost money; do not assume internal idempotency means provider billing idempotency.

A successfully saved provider result is checkpointed before PDF work. Retries reuse that result. To deliberately requeue a failed job after investigation, run the documented `retry-job.ts` command; it creates a new audit record rather than erasing the old attempts. Manual retry is an operator-only CLI using server credentials. Archive/unpublish operations do not cancel a provider call already in flight; an archived page cannot accept the completed job as its current version.

## Review and publish

1. Inspect the watermarked preview and both Letter/A4 PDFs. Private clean PDFs are available only to authorized admins.
2. Check likeness/marks against rights review, hands/eyes/anatomy, age-appropriate clothing, clean useful coloring shapes, margin clearance, and actual print quality.
3. Record all six content checks for the current asset version. Metadata and rights changes invalidate content approval. Attribution changes require rebuilding exports.
4. Approve, then publish. The database refuses missing evidence, expired/restricted rights, missing assets, attribution mismatches, active jobs, or missing human checks even if the web UI is bypassed.
5. Verify the public detail page, collection count, previews, both download sizes, and sitemap.

Each asset version contains a clean master, flattened free raster, two clean PDFs, two free PDFs, preview and OG image. Only the flattened derivative enters free PDFs, previews, and OG images. Both tiers retain legally required attribution. Artwork is fitted without stretching into approximately 0.35-inch margins. Demo vectors render at 308 DPI on Letter and 317 DPI on A4 at their actual embedded size.

## Withdraw, archive, and retention

Unpublish before editing a live page. New catalog/search/detail/sitemap requests stop showing it, and fresh preview/download authorizations fail. No signed public PDF links are issued in this implementation; there is no outstanding signed-link lifetime. In-flight bytes, browser-held images, screenshots, and already saved files cannot be recalled. If a signed-link delivery adapter is later added, enforce a maximum 60-second lifetime and update this notice.

Archive keeps private evidence and audit history for operator review. It is not permanent deletion. Set an organizational retention policy for sources, evidence, provider outputs, job records, and backups before launch. Deletion is an operator maintenance operation using trusted tools; do not remove evidence needed for an active concern. Rate-limit rows expire within 10/15 minutes and are deleted on the next limiter or worker recovery run. Daily aggregates are retained until the operator prunes them and contain no visitor IPs.

The studio seed importer creates private editorial drafts from the fictional reference set in content/studio. Inspect all three images and approve the associated rights record before publishing. See DEPLOYMENT.md for the current production flow.
