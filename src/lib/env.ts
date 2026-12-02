// Single place that reads deployment settings. Server-side only for anything secret.
// Providers: Zoho ZeptoMail (preferred), SMTP, Resend (email); Zoho CRM (lead storage); Zoho Sign (client e-signature).

/** Public contact address shown on the site. */
export const CONTACT_PUBLIC_EMAIL = "riyaz@stellaragents.in";
/** Where leads and sign-off notices are emailed (comma separated): Riyaz and the shared support inbox. */
export const CONTACT_TO_DEFAULT = `${CONTACT_PUBLIC_EMAIL},support@stellaragents.in`;

export const contactTo = () => (process.env.CONTACT_TO || process.env.CONTACT_TO_EMAIL || CONTACT_TO_DEFAULT).trim();
export const contactFrom = () => (process.env.CONTACT_FROM || process.env.CONTACT_FROM_EMAIL || "").trim();
export const resendKey = () => (process.env.RESEND_API_KEY || "").trim();

/** Zoho ZeptoMail transactional email (HTTPS API). Token looks like "Zoho-enczapikey ...". Secret. */
export const zeptoToken = () => {
  const t = (process.env.ZEPTOMAIL_TOKEN || "").trim();
  if (!t) return "";
  return /^zoho-enczapikey\s/i.test(t) ? t : `Zoho-enczapikey ${t}`;
};
export const zeptoUrl = () => (process.env.ZEPTOMAIL_API_URL || "https://api.zeptomail.in/v1.1/email").trim();

/** SMTP settings (same names as the main stellaragents.in site). Server only; the password is a secret. */
export const smtpConfig = () => {
  const host = (process.env.SMTP_HOST || "").trim();
  const user = (process.env.SMTP_USERNAME || "").trim();
  const pass = process.env.SMTP_PASSWORD || "";
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = (process.env.SMTP_SECURE || (port === 465 ? "ssl" : "tls")).toLowerCase() === "ssl";
  return { host, port, secure, user, pass };
};

/** True when the contact form can really send an email (ZeptoMail, SMTP or Resend). */
export const emailConfigured = () => !!contactTo() && ((!!zeptoToken() && !!contactFrom()) || !!smtpConfig() || !!(resendKey() && contactFrom()));

/** Zoho (India data centre by default). Client id is public; secret and refresh token are secrets. */
export const zohoDc = () => (process.env.ZOHO_DC || "in").trim().toLowerCase();
export const zohoConfigured = () => !!(process.env.ZOHO_CLIENT_ID && process.env.ZOHO_CLIENT_SECRET && process.env.ZOHO_REFRESH_TOKEN);
export const zohoSignTemplateId = () => (process.env.ZOHO_SIGN_TEMPLATE_ID || "").trim();
export const zohoSignConfigured = () => zohoConfigured() && !!zohoSignTemplateId();
export const zohoLeadSource = () => (process.env.ZOHO_LEAD_SOURCE || "Online Store").trim();
