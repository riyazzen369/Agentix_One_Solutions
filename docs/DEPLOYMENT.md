> **Superseded (2 Dec 2026):** Supabase, Resend and the admin pages were replaced by Zoho ZeptoMail, Zoho CRM and Zoho Sign. See `HANDOFF.md` for the current variables and steps.

# Deployment Guide

## Current production setup

| Item | Value |
|---|---|
| Host | Vercel (Hobby plan) |
| Team / project | `the-obscene-agents` / `agentix_one_solutions` |
| Git repository | `riyazzen369/Agentix_One_Solutions` (GitHub). Stellar Agents deploys from the `stellar-fixes` branch as a Vercel preview; see `HANDOFF.md` |
| Production branch | `main` — every push deploys to production automatically |
| Framework preset | Next.js (pinned in `vercel.json`) |
| Build / install / output | defaults (`next build`, `npm install`, `.next`) — **leave the Output Directory override off** |
| Live URL | https://agentix.stellaragents.in (custom domain; the old `agentixonesolutions.vercel.app` still works, aliases: `agentixonesolutions-the-obscene-agents.vercel.app`, `agentixonesolutions-git-main-the-obscene-agents.vercel.app`) |
| Deployment protection | Vercel Authentication **disabled** (site is public) |
| Region | iad1 (default) |

## Environment variables

Set in Vercel → Project → **Settings → Environment Variables** (Production, Preview, Development). Never commit real secrets; `.env.local` is git-ignored.

| Variable | Type | Note |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | public | `https://agentix.stellaragents.in` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USERNAME` | public | Optional. SMTP, same names as the main stellaragents.in site. Used before Resend when `SMTP_PASSWORD` is set |
| `SMTP_PASSWORD` | secret | Not set yet |
| `RESEND_API_KEY` | secret | Not set yet. See `HANDOFF.md` |
| `CONTACT_TO` | public | Comma separated. Defaults to `riyaz@stellaragents.in,support@stellaragents.in` |
| `CONTACT_FROM` | public | Sender on a Resend-verified domain. Not set yet |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Not set yet |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Not set yet. INSERT-only by row-level security |
| `SUPABASE_SERVICE_ROLE_KEY` | secret | Optional, server only |
| `ADMIN_EMAIL` | public | Defaults to `riyaz@stellaragents.in` |
| `GOOGLE_SITE_VERIFICATION` | optional | Token from Search Console "HTML tag" verification; omitted when unset |

(Older names `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` still work.)

`NEXT_PUBLIC_*` values are embedded in the built pages, so **redeploy after changing them**.

### Contact form email setup (still needed)

Until `RESEND_API_KEY` and `CONTACT_FROM_EMAIL` exist, form submissions show an error to visitors (by design, so leads are never silently lost). Visitors are shown an email link to riyaz@stellaragents.in instead.

1. Create a free account at https://resend.com and add + verify your sending domain (needed to send from your own address).
2. Create an API key; add it to Vercel as `RESEND_API_KEY`.
3. Add `CONTACT_FROM_EMAIL` (an address on the verified domain).
4. Redeploy, then submit a test lead from the live site and confirm the email arrives.

## Supabase (client sign-offs)

| Item | Value |
|---|---|
| Project | `agentix-one-solutions` (separate from the Godfather project) |
| Project ref / region | `kgujijfpoucohmtlrbzn` / `ap-south-1` (Mumbai) |
| Table | `public.client_signoffs` — created by the two SQL files in `supabase/migrations/` (run them in order) |
| Access rule | Row-level security on; the public key may **only insert**. Select / update / delete are not granted. |
| Security advisor | No issues reported when created |

To recreate on a new Supabase project: create the project, run the migration SQL (SQL editor), copy the project URL and publishable key into `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in Vercel, then redeploy.

### Admin page setup (one time)

1. Supabase dashboard → project `agentix-one-solutions` → **Authentication → Users → Add user → Create new user**. Use the `ADMIN_EMAIL` address, a strong password, and tick **Auto Confirm User**.
2. **Authentication → Sign In / Providers** (or Settings) → switch **off** "Allow new users to sign up", so nobody else can create accounts.
3. Open `https://<your-site>/admin`, sign in, and use the Pricing, Offers and Signed agreements tabs.
4. To change the admin email: create the new user in Supabase, update `ADMIN_EMAIL` in Vercel, and add a migration that replaces the email in the policies from `20261125_*`.
5. To reset the admin password: Supabase → Authentication → Users → the user → send recovery / set a new password.

## Daily workflow (work directly on `main`)

```bash
git pull origin main
# ...edit...
npm run lint && npm run typecheck && npm run build
git add -A && git commit -m "Describe the change" && git push origin main
```

Vercel builds each push (typically 1–3 minutes; builds may wait in a queue on the free plan). Check **Deployments** in the dashboard — a green *Ready* means it is live. If a build fails, open it and read **Build Logs**; fix and push again. A failed build never replaces the live site, so the previous version stays up.

**Rollback:** Deployments → pick an earlier *Ready* deployment → *Promote to Production* (or *Instant Rollback*).

**Clean rebuild / cache:** Deployments → ⋯ on a deployment → *Redeploy* and untick *Use existing Build Cache*.

## Rebuild everything from scratch on a new Vercel account

1. Clone or fork this repository to your GitHub account.
2. Vercel → **Add New → Project** → import the repo. The framework is detected as Next.js; keep default build settings.
3. Add the environment variables above, then **Deploy**.
4. (Optional) Settings → Domains → add your domain and follow the DNS instructions; then update `NEXT_PUBLIC_SITE_URL` and redeploy.
5. If the site should be public, ensure Settings → Deployment Protection → Vercel Authentication is **off**.

## Custom domain checklist

- Add the domain in Vercel (Settings → Domains) and set DNS as instructed.
- Update `NEXT_PUBLIC_SITE_URL` to `https://<your-domain>` and redeploy (fixes canonical URLs, sitemap, share previews, structured data).
- Verify the domain in Resend for email sending.
- Submit `https://<your-domain>/sitemap.xml` to Google Search Console.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Build error: *No Output Directory named "public" found* | Project preset is "Other". Settings → Build and Deployment → Framework Preset → **Next.js**, Output Directory override **off**, then redeploy. (`vercel.json` now pins this.) |
| Visitors are asked to log in to Vercel | Deployment Protection is on. Turn **Vercel Authentication** off. |
| Pages show `example.com` URLs | `NEXT_PUBLIC_SITE_URL` not set; set it and redeploy. |
| Contact form says it cannot send | `RESEND_API_KEY` or `CONTACT_FROM` is not set; set both and redeploy. |
| Form shows "couldn't send your request" | Resend variables missing or the sender domain is not verified. |
| Admin page or sign-off form stops saving | Free Supabase projects pause when inactive. Open the Supabase dashboard and restore the project. |
| `npm run build` fails locally on TypeScript | Keep TypeScript on major 5 (TS 6 breaks the Next 15 build). |

## Verification checklist after each deploy

- Home, Pricing, Client Agreement and Contact pages load; no console errors.
- Footer and Contact show the right email, phone, hours and LinkedIn link.
- "Book free call" opens the lead form; a test lead arrives by email (once Resend is configured).
- Mobile: menu opens, sticky "Book free call" bar visible, no horizontal scroll.

## Search Console

1. Add the property at https://search.google.com/search-console (URL-prefix: `https://agentix.stellaragents.in`).
2. Verify with the **HTML tag** method: copy only the `content` value into Vercel as `GOOGLE_SITE_VERIFICATION`, redeploy, then click Verify.
3. Sitemaps → submit `sitemap.xml`. Check Pages → Indexing for any excluded URLs.

## Live deploy from GitHub (agentix.stellaragents.in)

`.github/workflows/deploy-live.yml` deploys `main` to the live Vercel project (Stellar Agents account) on every push.
It stays inactive until these three repository secrets exist (GitHub -> Settings -> Secrets and variables -> Actions):

| Secret | Where to get it (in the Stellar Agents Vercel account) |
|---|---|
| `VERCEL_TOKEN` | vercel.com/account/tokens -> Create token |
| `VERCEL_ORG_ID` | Team (or account) Settings -> General -> Team ID / Your ID |
| `VERCEL_PROJECT_ID` | Project -> Settings -> General -> Project ID |

The project's own environment variables (email, Supabase, `NEXT_PUBLIC_SITE_URL`) stay in Vercel and are pulled at deploy time.
To deploy by hand: GitHub -> Actions -> "Deploy to live site (Vercel)" -> Run workflow.

### Where the live site actually runs (confirmed 2 Dec 2026)

- Domain and DNS: Hostinger. Record `CNAME agentix -> 8cb41439f2529ca1.vercel-dns-017.com`. Do not change it.
- Hosting: Vercel project `agentix-preview` in the Fungi Techs team (Sarath). Its GitHub link cannot reuse Riyaz's Vercel connection, so GitHub `main` reaches it through the Action above.
- Zoho settings (ZEPTOMAIL_TOKEN, ZOHO_*) are set in that Vercel project, not in GitHub.
- Deploy secrets (VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID) are saved in GitHub; the token expires 2 Dec 2027 — create a new one then and update the secret.
