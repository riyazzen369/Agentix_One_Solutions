// Single place that reads deployment settings. Server-side only for anything secret.
// Both the new names and the older ones are accepted so existing Vercel settings keep working.

/** Where leads and sign-off notices are emailed. Public address, safe default. */
export const CONTACT_TO_DEFAULT = "support@stellaragents.in";

export const contactTo = () => (process.env.CONTACT_TO || process.env.CONTACT_TO_EMAIL || CONTACT_TO_DEFAULT).trim();
export const contactFrom = () => (process.env.CONTACT_FROM || process.env.CONTACT_FROM_EMAIL || "").trim();
export const resendKey = () => (process.env.RESEND_API_KEY || "").trim();

/** True when the contact form can really send an email. */
export const emailConfigured = () => !!(resendKey() && contactFrom() && contactTo());

export const supabaseUrl = () => (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim().replace(/\/$/, "");
export const supabaseAnonKey = () => (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || "").trim();
/** Server only. Never expose to the browser. Optional: used for server-side sign-off inserts when set. */
export const supabaseServiceKey = () => (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

export const supabaseConfigured = () => !!(supabaseUrl() && supabaseAnonKey());

/** Admin sign-in email (Supabase Auth user). Defaults to the support address. */
export const adminEmail = () => (process.env.ADMIN_EMAIL || CONTACT_TO_DEFAULT).split(",")[0].trim().toLowerCase();
