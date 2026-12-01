# Agentix One Solutions — Stellar Agents update (2 Dec 2026)

This file lists what changed in the `stellar-fixes` branch, what is switched off until real values exist,
and what accounts, keys and DNS steps are still needed. Older docs in `docs/` describe the previous
yellow theme, the WhatsApp contact and the Bengaluru details; where they disagree, this file wins.

## What changed

1. **Name**: "Agentix One Solutions" everywhere (pages, metadata, Open Graph image, manifest, logo labels, package name).
   "by Stellar Agents" shows in the header, footer, contact page, metadata and structured data.
2. **Contact**: all personal Gmail, WhatsApp and phone details were removed. The public address is `riyaz@stellaragents.in`.
   The WhatsApp buttons became "Email us" links. The form asks for a phone number instead of a WhatsApp number.
3. **Contact form** (`/api/contact`): checks the input on the server, has a honeypot, a 3-second timing check,
   a same-origin check and a basic per-IP rate limit. It sends mail with Resend. If Resend is not set up it shows a clear
   message and an email link to riyaz@stellaragents.in. Nothing is dropped silently.
   **Client sign-off** (`/api/signoff`) saves to Supabase and also emails support@. If neither is set up the page says so and offers email.
   **Admin** (`/admin`) signs in with a Supabase Auth user. Admin rights now come from the `app_admins` table, not one hard-coded email.
4. **Placeholders**: testimonials removed from the home page. Legal entity, address (city only) and email come from known facts.
   (Update 2 Dec, later: the GSTIN, full office address and "Last updated 2 December 2026" date were added from Stellar Agents' own records; grievance contact is riyaz@stellaragents.in.) Signatory and PAN stay hidden. Sample client text (the "Godfather Menswear" SOW)
   was replaced with generic wording. Fixed legal numbers (late-fee rate, kill fee, warranty days, notice period, confidentiality years,
   court city, refund percentage) now say "as stated in the SOW".
5. **Footer year** is the current year (computed at render time).
6. **Sticky header**: solid background, `scroll-padding` and `scroll-margin` of 6 rem on top and bottom, so anchors and focused
   fields (including after a failed submit) land below the header and above the mobile bottom bar.
7. **Link back** to https://stellaragents.in in the header, mobile menu, footer and contact page.
8. **Theme**: black (`#050505`) with teal (`#2dd4bf`) like stellaragents.in. Square-ish cards with hairline borders, no hard shadows.
   The hero robot is now a short, polite greeting with "Book free call" and "Email us" (the old joke scenes with WhatsApp pop-ups were removed).

## Deployment settings (Vercel → Project → Environment Variables)

| Name | Secret? | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | no | `https://agentix.stellaragents.in` |
| `RESEND_API_KEY` | **yes** | Resend API key (server only) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USERNAME` / `SMTP_PASSWORD` | no | Optional alternative to Resend, same names as the main stellaragents.in site (its PHP handler uses SMTP). Password is secret |
| `CONTACT_TO` | no | Comma separated. Defaults to `riyaz@stellaragents.in,support@stellaragents.in` |
| `CONTACT_FROM` | no | e.g. `Agentix One Solutions <leads@stellaragents.in>` on a Resend-verified domain |
| `NEXT_PUBLIC_SUPABASE_URL` | no | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | no | Public anon key (RLS limits it to INSERT on sign-offs) |
| `SUPABASE_SERVICE_ROLE_KEY` | **yes** | Optional. Server-only; used for sign-off inserts when set |
| `ADMIN_EMAIL` | no | Defaults to `riyaz@stellaragents.in` |

Old names (`CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`) still work.
`NEXT_PUBLIC_CONTACT_EMAIL` and `NEXT_PUBLIC_WHATSAPP_NUMBER` are no longer read and can be deleted.

## Accounts, keys and DNS still needed

**Resend**
1. A Resend account for Stellar Agents (an owner login only Stellar Agents holds).
2. Add and verify the sending domain `stellaragents.in` (or a subdomain such as `mail.stellaragents.in`). This needs DNS records at the
   DNS host: the SPF (TXT) and DKIM (CNAME/TXT) records Resend shows, plus an optional DMARC TXT record. **Do not add them without Pavithra's yes.**
3. Create an API key with "Sending access" only → `RESEND_API_KEY`. Choose `CONTACT_FROM` on the verified domain.
4. Make sure the mailbox `riyaz@stellaragents.in` exists and can receive mail.

**Supabase**
1. A Supabase project for Stellar Agents (region: Mumbai / ap-south-1 if data should stay in India).
2. Run the SQL files in `supabase/migrations/` in order. The last one, `20261202_stellar_agents_admin_and_phone.sql`, renames the
   WhatsApp column to `phone` and moves admin rights to `app_admins`.
3. Authentication → Users → add `riyaz@stellaragents.in` (or another admin) with a strong password, and turn off public sign-ups.
   Add the same email to `app_admins` if it is not `riyaz@stellaragents.in`.
4. Copy Project URL, anon key (and optionally the service-role key) into the Vercel settings above.

## Values still needed from Stellar Agents (hidden on the site until supplied)

- Added from Stellar Agents' own records: GSTIN 33ABQCS1066G1Z9, office address (WeWork Olympia Cyberspace, Guindy, Chennai 600032), policy "Last updated" date, grievance contact (riyaz@stellaragents.in). The company's CIN is deliberately never shown.
- Still needed: authorised signatory's name and title (the sign-off block stays blank); a named Grievance Officer (only the support@ mailbox is shown); confirmation that the office address above is also the registered office on the incorporation certificate.
- Business hours and a phone number, if you want to show them.
- Social links (LinkedIn, X, etc.) for the footer.
- Real client testimonials with written permission (the section is removed until then).
- Legal review of the policies, MSA and sign-off text (they were adapted from a freelancer's template). The following are still
  Riyaz's draft wording and need your confirmation: 40–50 % advance, invoice terms, liability cap, data stays "in India", the
  refund rules, and the list of services and typical timelines.
- A named jurisdiction (court city) if you want one stated in the policies.
