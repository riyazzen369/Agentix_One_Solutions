# Security notes (Agentix One site)

- **No user accounts.** There is no login, admin area or password anywhere, so nothing is hashed or stored. The two
  write endpoints are public by design: `/api/contact` (lead form) and `/api/signoff` (client typed-name sign-off).
- **Secrets** are read only in `src/lib/env.ts` (marked `server-only`): `ZEPTOMAIL_TOKEN`, `ZOHO_CLIENT_SECRET`,
  `ZOHO_REFRESH_TOKEN`, `SMTP_PASSWORD`, `RESEND_API_KEY`. The only `NEXT_PUBLIC_` value is `NEXT_PUBLIC_SITE_URL`.
  Browser-safe constants live in `src/lib/public-config.ts`. Never add `NEXT_PUBLIC_` to a secret.
- **Abuse protection** on both endpoints: same-origin check, body size cap enforced while reading, zod validation with
  length limits and allow-listed choices, HTML/control-character stripping, single-line email headers, honeypot field,
  minimum fill time, and rate limits (`src/lib/rate-limit.ts`): per IP, per email address and a global cap.
  The limiter is in memory, so limits are per serverless instance and reset on cold starts. For a hard global limit
  add Upstash Redis (or Vercel Firewall rate-limit rules) later.
- **Headers** (`next.config.mjs`): CSP (self-hosted only; `'unsafe-inline'` for scripts because Next.js uses inline
  hydration scripts on static pages), HSTS with includeSubDomains (no preload: that needs the apex domain), frame
  blocking, nosniff, Referrer-Policy, Permissions-Policy, COOP, and `Access-Control-Allow-Origin` pinned to the real domain.
  If you add analytics, embeds or a third-party script, add its origin to the CSP first.
