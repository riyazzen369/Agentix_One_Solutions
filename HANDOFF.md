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
   a same-origin check and a basic per-IP rate limit. On submit it (a) emails the team through Zoho ZeptoMail (SMTP and Resend remain
   as fallbacks), (b) creates a Lead in Zoho CRM, and (c) sends the visitor a short confirmation email. It succeeds if at least one of
   (a) or (b) worked. If neither is set up it shows a clear message and an email link to riyaz@stellaragents.in. Nothing is dropped silently.
   **Client sign-off** (`/api/signoff`): the visitor types name, email, phone and address and ticks four boxes. The server notes it on the
   matching Zoho CRM Lead (or creates one), emails the team, and, if `ZOHO_SIGN_TEMPLATE_ID` is set, sends a formal Zoho Sign request to the client.
   **Supabase and the `/admin` pages were removed.** Leads and sign-offs are viewed in Zoho CRM; prices are edited in `src/content/`.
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
| `CONTACT_TO` | no | Comma separated. Defaults to `riyaz@stellaragents.in,support@stellaragents.in` |
| `CONTACT_FROM` | no | `Agentix One Solutions <noreply@stellaragents.in>` (or riyaz@). Must be on a ZeptoMail-verified domain |
| `ZEPTOMAIL_TOKEN` | **yes** | ZeptoMail "Send Mail token" (looks like `Zoho-enczapikey ...`) |
| `ZEPTOMAIL_API_URL` | no | Only to override. Default `https://api.zeptomail.in/v1.1/email` (India) |
| `ZOHO_DC` | no | `in` (India). Others: `com`, `eu`, `au`, `jp` |
| `ZOHO_CLIENT_ID` | no | Self Client id from api-console.zoho.in |
| `ZOHO_CLIENT_SECRET` | **yes** | Self Client secret |
| `ZOHO_REFRESH_TOKEN` | **yes** | Refresh token from the one-time grant code (scopes below) |
| `ZOHO_SIGN_TEMPLATE_ID` | no | Zoho Sign template id for the client sign-off agreement |
| `ZOHO_SIGN_PROVIDER_EMAIL` | no | Optional. Counter-signer if the template has a second role. Default: first `CONTACT_TO` address |
| `ZOHO_LEAD_SOURCE` | no | Optional. Lead Source picklist value. Default `Online Store` (the CRM has no "Web Site" value) |
| `SMTP_*`, `RESEND_API_KEY` | secret | Optional fallbacks, used only if ZeptoMail is not set. Order: ZeptoMail, SMTP, Resend |

Scopes for the Self Client: `ZohoCRM.modules.leads.CREATE,ZohoCRM.modules.leads.READ,ZohoCRM.modules.notes.CREATE,ZohoSign.documents.ALL,ZohoSign.templates.READ`.
`NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_WHATSAPP_NUMBER` and any Supabase variables are not read and can be deleted.

## Accounts, keys and DNS still needed

**Zoho CRM / Sign OAuth**: api-console.zoho.in → Self Client → paste the scopes above → generate code (10 minutes) → exchange for a refresh token
(`POST https://accounts.zoho.in/oauth/v2/token` with `grant_type=authorization_code`, client id, secret and the code). Paste the three values
into Vercel yourself.

**ZeptoMail (India)**: create a Mail Agent, add the domain `stellaragents.in`, then publish the DKIM and (optional) bounce records ZeptoMail shows,
and add `include:zeptomail.in` to the existing SPF record at the DNS host (the current SPF only allows Microsoft 365). DNS for stellaragents.in is
hosted at Hostinger (`orbit.dns-parking.com` / `horizon.dns-parking.com`). **Do not add records without Pavithra's yes.**

**Zoho Sign template**: create a template with a text field for each of `Client name`, `Client email`, `Client phone`, `Client address`,
`Reference`, `Date` (the labels must match exactly), one signer role for the client (and an optional second role for Stellar), then copy the template id.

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
