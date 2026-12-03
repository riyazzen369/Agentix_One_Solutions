import "server-only";
import { contactTo, zohoConfigured, zohoDc, zohoLeadSource, zohoSignTemplateId } from "./env";

/*
  Zoho CRM (lead storage) and Zoho Sign (client e-signature) over HTTPS, using one self-client refresh token.
  Data centre comes from ZOHO_DC (default "in" = India). Secrets: ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN.
  Scopes needed: ZohoCRM.modules.leads.CREATE, ZohoCRM.modules.leads.READ, ZohoCRM.modules.notes.CREATE,
  ZohoSign.documents.ALL, ZohoSign.templates.READ.
*/

const TLD: Record<string, string> = { in: "in", com: "com", us: "com", eu: "eu", au: "com.au", jp: "jp", ca: "ca", sa: "sa", uk: "uk" };
const tld = () => TLD[zohoDc()] ?? "in";
const accountsUrl = () => `https://accounts.zoho.${tld()}`;
const crmUrl = () => `https://www.zohoapis.${tld()}/crm/v6`;
const signUrl = () => `https://sign.zoho.${tld()}/api/v1`;

let cached: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string | null> {
  if (!zohoConfigured()) return null;
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  try {
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: process.env.ZOHO_CLIENT_ID!.trim(),
      client_secret: process.env.ZOHO_CLIENT_SECRET!.trim(),
      refresh_token: process.env.ZOHO_REFRESH_TOKEN!.trim(),
    });
    const res = await fetch(`${accountsUrl()}/oauth/v2/token`, { method: "POST", body, signal: AbortSignal.timeout(8000), cache: "no-store" });
    const json = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
    if (!res.ok || !json.access_token) {
      console.error("[zoho] token error", res.status, json.error ?? "");
      return null;
    }
    cached = { token: json.access_token, exp: Date.now() + (json.expires_in ?? 3600) * 1000 };
    return cached.token;
  } catch (e) {
    console.error("[zoho] token request failed", e);
    return null;
  }
}

const auth = (t: string) => ({ Authorization: `Zoho-oauthtoken ${t}` });

export function splitName(full: string): { first: string; last: string } {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 2) return { first: "", last: parts[0] || "Website visitor" };
  return { first: parts.slice(0, -1).join(" "), last: parts[parts.length - 1] };
}

export type CrmLead = { name: string; email?: string; phone?: string; company?: string; description: string };

/** Creates a Lead. Returns its id, or null on any failure (callers fall back to email). */
export async function createLead(l: CrmLead): Promise<string | null> {
  const t = await accessToken();
  if (!t) return null;
  const { first, last } = splitName(l.name);
  try {
    const res = await fetch(`${crmUrl()}/Leads`, {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: { ...auth(t), "Content-Type": "application/json" },
      body: JSON.stringify({
        data: [{
          ...(first ? { First_Name: first } : {}),
          Last_Name: last,
          ...(l.email ? { Email: l.email } : {}),
          ...(l.phone ? { Phone: l.phone } : {}),
          Company: l.company || "Not provided",
          Lead_Source: zohoLeadSource(),
          Description: l.description.slice(0, 30000),
        }],
        trigger: ["workflow"],
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { data?: { code?: string; details?: { id?: string } }[] };
    const row = json.data?.[0];
    if (!res.ok || row?.code !== "SUCCESS") {
      console.error("[zoho] lead error", res.status, row?.code ?? "");
      return null;
    }
    return row.details?.id ?? null;
  } catch (e) {
    console.error("[zoho] lead request failed", e);
    return null;
  }
}

async function findLeadByEmail(t: string, email: string): Promise<string | null> {
  try {
    const res = await fetch(`${crmUrl()}/Leads/search?email=${encodeURIComponent(email)}&per_page=1`, { headers: auth(t), signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (res.status === 204 || !res.ok) return null;
    const json = (await res.json().catch(() => ({}))) as { data?: { id?: string }[] };
    return json.data?.[0]?.id ?? null;
  } catch {
    return null;
  }
}

/** Adds a Note to a Lead. */
export async function addLeadNote(leadId: string, title: string, content: string): Promise<boolean> {
  const t = await accessToken();
  if (!t) return false;
  try {
    const res = await fetch(`${crmUrl()}/Notes`, {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: { ...auth(t), "Content-Type": "application/json" },
      body: JSON.stringify({ data: [{ Note_Title: title.slice(0, 120), Note_Content: content.slice(0, 30000), Parent_Id: { module: { api_name: "Leads" }, id: leadId } }] }),
    });
    const json = (await res.json().catch(() => ({}))) as { data?: { code?: string }[] };
    if (!res.ok || json.data?.[0]?.code !== "SUCCESS") console.error("[zoho] note error", res.status, json.data?.[0]?.code ?? "");
    return res.ok && json.data?.[0]?.code === "SUCCESS";
  } catch (e) {
    console.error("[zoho] note request failed", e);
    return false;
  }
}

/** Records a client sign-off in CRM: reuse the Lead with the same email, or create one, then add a Note. */
export async function logSignoff(c: { name: string; email: string; phone: string; address: string }, note: { title: string; content: string }): Promise<boolean> {
  const t = await accessToken();
  if (!t) return false;
  let id = await findLeadByEmail(t, c.email);
  if (!id) id = await createLead({ name: c.name, email: c.email, phone: c.phone, company: c.address, description: "Created from the Agentix client sign-off form." });
  if (!id) return false;
  return addLeadNote(id, note.title, note.content);
}

/**
 * Sends a Zoho Sign request from the template ZOHO_SIGN_TEMPLATE_ID. The template's text fields are filled by label:
 * "Client name", "Client email", "Client phone", "Client address", "Reference", "Date". The first signing role is the
 * client; any further role gets ZOHO_SIGN_PROVIDER_EMAIL (default: first CONTACT_TO address).
 */
export async function sendSignRequest(c: { name: string; email: string; phone: string; address: string; ref: string; date: string }): Promise<string | null> {
  const t = await accessToken();
  const tpl = zohoSignTemplateId();
  if (!t || !tpl) return null;
  try {
    const info = await fetch(`${signUrl()}/templates/${encodeURIComponent(tpl)}`, { headers: auth(t), signal: AbortSignal.timeout(10000), cache: "no-store" });
    const ij = (await info.json().catch(() => ({}))) as { templates?: { actions?: { action_id: string; action_type?: string; role?: string; signing_order?: number }[] } };
    const actions = ij.templates?.actions ?? [];
    if (!info.ok || !actions.length) { console.error("[zoho-sign] template error", info.status); return null; }
    const providerEmail = (process.env.ZOHO_SIGN_PROVIDER_EMAIL || contactTo().split(",")[0]).trim();
    const data = {
      templates: {
        field_data: { field_text_data: { "Client name": c.name, "Client email": c.email, "Client phone": c.phone, "Client address": c.address, Reference: c.ref, Date: c.date } },
        actions: actions.map((a, i) => ({
          action_id: a.action_id,
          action_type: a.action_type ?? "SIGN",
          recipient_name: i === 0 ? c.name : "Agentix One Solution",
          recipient_email: i === 0 ? c.email : providerEmail,
          role: a.role,
          verify_recipient: false,
        })),
        notes: `Agentix client sign-off ${c.ref}`,
      },
    };
    const form = new URLSearchParams({ data: JSON.stringify(data), is_quicksend: "true" });
    const res = await fetch(`${signUrl()}/templates/${encodeURIComponent(tpl)}/createdocument`, { method: "POST", headers: auth(t), body: form, signal: AbortSignal.timeout(15000) });
    const json = (await res.json().catch(() => ({}))) as { status?: string; requests?: { request_id?: string } };
    if (!res.ok || json.status !== "success") { console.error("[zoho-sign] send error", res.status, json.status ?? ""); return null; }
    return json.requests?.request_id ?? "sent";
  } catch (e) {
    console.error("[zoho-sign] request failed", e);
    return null;
  }
}
