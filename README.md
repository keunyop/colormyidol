# ColorMyIdol

Color What You Love. An English-language printable gallery and AI photo-to-coloring-page studio built on Next.js, Supabase Auth/Postgres, private AWS S3 and Stripe Checkout.

Run `npm ci`, `npm run seed:demo` and `npm run dev` with Node 24. The local gallery serves four original studio designs without credentials. Studio source images are outside the public directory. Vercel preview builds prepare the same catalog. Demo deployments disable indexing and accounts.

Guests choose line art, a colored version or the original reference using the dots, then download the selected version as a watermarked Letter or A4 PDF. Members can save private creations or explicitly publish all three versions. The first successful conversion is free. Further conversions cost one point or use an active subscription. One point unlocks every version and size of a single design. Subscription access expires with the paid period.

The app uses the `colormyidol` schema, including atomic entitlement and credit functions. User conversions run inside a bounded Vercel request. The separate operator worker processes editorial preparation jobs. Production requires the accounts and configuration in [deployment setup](docs/DEPLOYMENT.md).

Run `npm test`, `npm run typecheck` and `npm run build`. With the local server running, `npm run test:browser` checks desktop and mobile using installed Chrome. Set `TEST_BASE_URL` to use another port. Run the browser suite only against a disposable local catalog because one test temporarily withdraws a sample.
