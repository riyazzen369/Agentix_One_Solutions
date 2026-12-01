// Single place that reads deployment settings. Server-side only for anything secret.
// Both the new names and the older ones are accepted so existing Vercel settings keep working.

/** Public contact address shown on the site. */
export const CONTACT_PUBLIC_EMAIL = "riyaz@stellaragents.in";
/** Where leads and sign-off notices are emailed (comma separated): Riyaz and the shared support inbox. */
export const CONTACT_TO_DEFAULT = `${CONTACT_PUBLIC_EMAIL},support@stellaragents.in`;

export const contactTo = () => (process.env.CONTACT_TO || process.env.CONTACT_TO_EMAIL || CONTACT_TO_DEFAULT).trim();
export const contactFrom = () => (process.env.CONTACT_FROM || process.env.CONTACT_FROM_EMAIL || "").trim();
export const resendKey = () => (process.env.RESEND_API_KEY || "").trim();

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

/** True when the contact form can really send an email (SMTP or Resend). */
export const emailConfigured = () => !!contactTo() && (!!smtpConfig() || !!(resendKey() && contactFrom()));

export const supabaseUrl = () => (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim().replace(/\/$/, "");
export const supabaseAnonKey = () => (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || "").trim();
/** Server only. Never expose to the browser. Optional: used for server-side sign-off inserts when set. */
export const supabaseServiceKey = () => (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

export const supabaseConfigured = () => !!(supabaseUrl() && supabaseAnonKey());

/** Admin sign-in email (Supabase Auth user). Defaults to the contact address. */
export const adminEmail = () => (process.env.ADMIN_EMAIL || CONTACT_PUBLIC_EMAIL).split(",")[0].trim().toLowerCase();
