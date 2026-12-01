# Earlier verification record

The tests below describe the Phase 1 build. Current release verification runs against the studio catalog, creator schema and Stripe entitlements described in [deployment setup](DEPLOYMENT.md).

# Verification record

Verified locally on October 30, 2026, with Node 24.13.0 on Windows. This record describes completed checks, not an assertion that unconfigured external services have passed.

## Working flow

A guest browses original fictional artwork, filters the catalog, opens a permanent artwork page, selects paper size, downloads a prepared watermarked PDF, and opens the same authorized PDF in the print view. No generation request is made during this flow.

| Check               | Result and evidence                                                                                                                                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production build    | `npm run build` passed with Next.js 16.4.3; all required public/admin/API routes compiled.                                                                                                                                                               |
| Type checking       | `npm run typecheck` passed.                                                                                                                                                                                                                              |
| Focused tests       | `npm test`: **13 passed**, including actual PostgreSQL/RLS execution through PGlite.                                                                                                                                                                     |
| Browser flow        | `npm run test:browser`: **8 passed**, on desktop 1440×1000 and mobile 360×800 using installed Chrome.                                                                                                                                                    |
| Public browsing     | Artwork images, aliases, difficulty/style filtering, URL preservation, pagination, empty results, keyboard skip link, and true artwork 404 checked. No horizontal overflow on the 360px home view.                                                       |
| Download / print    | Real A4 download from the UI; print route points to the same authorized variant; server response is PDF, private/no-store, noindex. Browser fallback handling was exercised.                                                                             |
| PDF integrity       | Easy, Chibi, and Detailed examples checked in both sizes. Letter is 612×792 points; A4 is 595.28×841.89. Each free PDF has exactly one embedded image whose decoded bytes match the flattened free raster and differ from the clean master.              |
| Print quality       | Six representative PDF pages were rendered with PyMuPDF and visually inspected. White background, intact outlines, aspect ratio, safe margins, and visible footer branding confirmed. Demo vectors provide 308 DPI Letter / 317 DPI A4 at embedded size. |
| Access control      | Anonymous and non-admin roles cannot read private tables or mutate catalog data. A user cannot grant itself admin membership. Private storage is default-deny. Guest admin mutation/private preview requests return 403.                                 |
| Publication         | Missing evidence/assets/reviews, restricted territory, expired rights, and active jobs block publication. Demo rows stay outside production RLS. Published metadata/source edits require withdrawal.                                                     |
| Job integrity       | Atomic/exclusive claiming, uniqueness/idempotency, input edit freezes, claim-token validation, atomic draft completion, and expired ambiguous paid-call failure checked.                                                                                 |
| Generation failures | Missing key returns an explicit unavailable error. Local retries stop at three attempts; an ambiguous paid timeout never automatically retries. No external paid call was made.                                                                          |
| Withdrawal          | SQL policies remove public page/collection/relationship visibility. Browser test withdraws a demo fixture after viewing it and verifies fresh detail/preview/download 404s and search removal, then restores the fixture.                                |
| Abuse / counters    | Shared database limit behavior checked. Authorization and response-preparation counts are separate; neither is labeled completed download/print.                                                                                                         |
| Dependency audit    | `npm audit --omit=dev --audit-level=high`: 0 known vulnerabilities reported at verification time.                                                                                                                                                        |
| Client bundle       | No server credential environment identifiers or service-role code found in emitted browser chunks.                                                                                                                                                       |
| Launch guard        | Ran without credentials and correctly failed for demo mode, missing Supabase setup, canonical HTTPS origin, operator/contact details, and rate-limit secret.                                                                                             |

Browser checks found a real PDF-frame loading issue: some browser PDF plugins do not emit an iframe load event. The print control now remains usable and opens the PDF viewer when direct printing is unavailable. No completed print is inferred from a dialog invocation.

Screenshots and rendered PDFs are reproducible local artifacts under ignored `test-results/`. Run browser tests first, because Playwright clears that output directory, then run:

```sh
python -m pip install --target .tools/pdf pymupdf==2.0
python scripts/render-pdf-review.py
```

The optional render script also uses Pillow. It is QA tooling only, not an application dependency. The npm pipeline tests verify PDF structures and embedded pixels without Python.

## Explicitly not verified

- Live Supabase Auth login, refresh/revocation against a real project, PostgREST deployment grants, real Storage uploads/downloads, and live database advisors. The migration was executed and checked in an embedded PostgreSQL environment; Auth/Storage infrastructure is represented by minimal schema fixtures there.
- The complete authenticated browser studio sequence against a configured Supabase service. Its routes compile, authorization denial paths are browser-tested, and its database invariants are exercised independently.
- A paid OpenAI image-editing call, provider account/model access, provider output quality, provider billing reconciliation, or provider data-retention settings. The adapter uses the official SDK and documented editing endpoint; unavailable-key behavior is tested. Manual import does not establish provider success.
- A physical printer, Safari/iOS-native PDF behavior, or a completed paper print. Browser automation tests call/fallback behavior and PDF bytes; they do not certify a printer device.
- Live Vercel deployment, CDN/header behavior, custom domain ownership, email delivery, Search Console ownership, or production content/legal approvals.

Before launch, complete those infrastructure checks, configure an actual monitored operator contact, review privacy/terms against actual logging and provider settings, and add cleared editorial content. No mocked conversion or fictional permission grant is represented as production-ready.
