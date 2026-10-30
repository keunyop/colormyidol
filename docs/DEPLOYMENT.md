# Deployment and infrastructure

No service, domain, or paid plan is provisioned by this repository. No production deployment or Search Console submission is performed automatically.

## Supabase

Use a development project first or the local Supabase stack with Docker. CLI version is pinned. Inspect current help before administrative commands:

```sh
npx supabase --help
npx supabase start --help
npx supabase start
npx supabase db reset --help
npx supabase db reset
```

`db reset` is for a disposable local database and erases its data. For a hosted project, review `supabase/migrations/20261030225548_phase_one.sql`, then apply it through the SQL editor or the linked CLI migration workflow. Do not reset a hosted project. CLI setup and local configuration are included; the migration contains schema, RLS, explicit grants, publication guards, job/limiter/counter functions, and a private storage bucket. The application never needs an exposed private schema.

In Supabase Auth, disable new public signup, anonymous sign-ins, and unused providers. `supabase/config.toml` sets local signup false and JWT expiry to 15 minutes; apply equivalent settings in hosted Auth. Invite/create an operator through the dashboard's trusted administrative interface, set a password, then grant access through a trusted SQL editor:

```sql
insert into public.admin_users(user_id) values ('EXISTING_AUTH_USER_UUID');
```

Never use `raw_user_meta_data` for roles. Remove the membership row to revoke app admin access; the app checks it on every operation. Revoke Auth sessions when removing an account. Sensitive operations call `auth.getUser()` as well as the live role lookup. SSR cookies refresh through `src/proxy.ts` with verified claims. Configure the exact application origin in Auth and disable unused redirect destinations.

Copy `.env.example` to `.env.local`. Fill the publishable URL/key and server-only `SUPABASE_SECRET_KEY` (modern secret key; legacy service-role keys are also accepted by the SDK). Keep server keys only on the trusted server and worker. Generate `RATE_LIMIT_SECRET` locally with a cryptographically secure random generator, for example `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`; store it privately.

Before launch, test with anonymous, ordinary authenticated, and admin sessions against the actual project. Verify PostgREST grants, private object denial, SSR cookie refresh, revoked-admin access, and the complete upload → worker → review → publish → unpublish path. Run Supabase security/performance advisors and review every finding. The embedded SQL tests do not prove hosted provider configuration.

## Vercel

Connect the repository to a chosen Vercel project, use the Next.js preset and Node 24, install with `npm ci`, build with `npm run build`, and keep functions near the Supabase region. `vercel.json` provides the framework/build/function configuration. Use separate development/preview and production Supabase projects. No native-addon conversion runs in a public download request; PDF processing is in the operator worker.

Configure variables in each intended environment before building:

- `DEMO_MODE=false` for the real catalog; the default unconfigured local experience is deliberately demo-only.
- `SITE_URL` set to the actual verified HTTPS canonical origin. Do not infer domain ownership from ColorMyIdol.
- `OPERATOR_NAME`, a real monitored `CONTACT_EMAIL`, and optional `GOOGLE_SITE_VERIFICATION`.
- Supabase URL/publishable key, server-only secret, and `RATE_LIMIT_SECRET` of at least 32 characters.
- Keep `ADS_ENABLED`, `PUBLIC_SIGNUP_ENABLED`, and `SUBSCRIPTIONS_ENABLED` false.
- Provider settings on the trusted worker; the web app needs `OPENAI_API_KEY` present to expose its generation queue button, but never sends the key to a browser.

On Vercel, the application uses the platform-overwritten `x-vercel-forwarded-for` for its short-term HMAC limit. On another host, leave `TRUST_PROXY_IP=false` until the reverse proxy overwrites `x-real-ip`; otherwise clients could forge it. Without a trusted header, the limiter uses a shared bucket and fails conservatively. The database limit is shared across instances; local demo limits are process-local only.

Upload requests are capped at 4 MB plus limited form overhead. Larger production inputs should use a separately designed admin-authorized direct-upload flow, not an increased serverless body limit. All storage is private. Do not enable a public bucket, permissive storage policy, or image proxy for clean assets.

For a private demo preview, use `DEMO_MODE=true` and build with `npm run seed:demo && npm run build`, ensuring generated `.data/demo` assets are included in the server function bundle. Production builds should use real Supabase data, not generated demo files. Protect any preview deployment with the hosting provider's access controls.

Stage the build and run the flow tests before assigning a production domain. If using the Vercel CLI, first read `vercel --help` and the current deployment documentation; do not mix a preview build's environment with production credentials. A production deployment was intentionally not created during implementation.

```sh
npm run check:launch
```

This checks required configuration, private bucket status, an admin, and at least one real published artwork. It does not certify domain ownership, source rights, privacy compliance, or Auth signup settings. Review contact/privacy/terms with the actual operator and infrastructure log retention; verify provider data-processing permissions. A useful editorial starting target is 30–50 reviewed designs across 4–6 substantive collections, not a search-engine requirement.

## Worker hosting

Run `npm run worker` on a trusted operator machine or a supervised Node process that can access Supabase and the provider. Use the same pinned dependencies and environment configuration. Do not run it as an untracked promise after an HTTP response, or assume Vercel will keep it alive. Restarting recovers expired leases conservatively. A periodic `--recover-only` operator run cleans expired security records even when no visitor requests arrive.

For backups, use Supabase database backups and an appropriate private-storage backup plan. Document access, retention, and recovery with the operator; no backup product or paid monitoring service is automatically provisioned.
