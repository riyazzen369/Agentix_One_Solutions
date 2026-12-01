import { NextResponse, type NextRequest } from "next/server";
import { sameOrigin } from "@/lib/same-origin";
import { leadSchemaChecked, type Lead } from "@/lib/lead-schema";
import { formOptions, site } from "@/content/site";
import { contactFrom, contactTo, emailConfigured, resendKey } from "@/lib/env";

const hits = new Map<string, number[]>();
const WINDOW = 10 * 60 * 1000;
const MAX = 5;

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Plain-text rows shared by the text and HTML versions of the email. */
function rows(lead: Lead): [string, string][] {
  const spend = lead.firstTime
    ? "First time — has not paid for these services before"
    : lead.previousSpend.map((p) => `${p.service}: ${inr(p.amount)}`).join("\n") + `\nTotal: ${inr(lead.previousSpend.reduce((t, p) => t + p.amount, 0))}`;
  return [
    ["Name", lead.name], ["Business", lead.businessName], ["Phone", lead.phone], ["Email", lead.email],
    ["Business type", lead.businessType], ["Service needed", lead.service], ["Preferred call type", lead.callType],
    ["Previous spend", spend], ["Message", lead.message],
  ];
}

/** Plain HTML form posts (no JavaScript) cannot send nested data, so rebuild it from flat fields. */
function fromFormData(fd: FormData) {
  const flat: Record<string, unknown> = Object.fromEntries(fd);
  const used = fd.getAll("used").map(String);
  flat.previousSpend = used.map((service) => ({ service, amount: Number(String(fd.get(`amount:${service}`) ?? "0").replace(/\D/g, "")) || 0 }));
  flat.firstTime = fd.get("firstTime") === "on" || fd.get("firstTime") === "true";
  return flat;
}

/** Returns "sent", "not-configured" (no Resend settings) or "failed". */
async function deliver(lead: Lead): Promise<"sent" | "not-configured" | "failed"> {
  if (!emailConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[contact] Email not configured. Lead received (development only):\n" + rows(lead).map(([l, v]) => `${l}: ${v}`).join("\n"));
      return "sent";
    }
    console.error("[contact] RESEND_API_KEY or CONTACT_FROM is missing, so the lead was NOT delivered");
    return "not-configured";
  }
  const key = resendKey();
  const from = contactFrom();
  const to = contactTo();
  const html = `<h2>New call request — ${esc(site.name)}</h2><table cellpadding="6">${rows(lead)
    .map(([l, v]) => `<tr><td valign="top"><strong>${l}</strong></td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("")}</table>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: to.split(",").map((s) => s.trim()),
      reply_to: lead.email,
      subject: `New lead: ${lead.businessName} — ${lead.service} (${lead.callType})`.replace(/[\r\n]+/g, " "),
      html,
      text: rows(lead).map(([l, v]) => `${l}: ${v}`).join("\n"),
    }),
  });
  if (!res.ok) console.error("[contact] Resend error", res.status, await res.text().catch(() => ""));
  return res.ok ? "sent" : "failed";
}

export async function POST(req: NextRequest) {
  const isForm = !req.headers.get("content-type")?.includes("application/json");
  const reply = (ok: boolean, error?: string, status = 400) =>
    isForm
      ? NextResponse.redirect(new URL(`/contact/thank-you${ok ? "" : "?status=error"}`, req.nextUrl.origin), 303)
      : NextResponse.json(ok ? { ok: true } : { error }, { status: ok ? 200 : status });

  if (!sameOrigin(req)) return reply(false, "Request not allowed.", 403);
  if (Number(req.headers.get("content-length") ?? 0) > 50_000) return reply(false, "Request too large.", 413);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (rateLimited(ip)) return reply(false, "Too many requests. Please try again in a few minutes.", 429);

  let body: unknown;
  try {
    body = isForm ? fromFormData(await req.formData()) : await req.json();
  } catch {
    return reply(false, "Invalid request.");
  }

  const parsed = leadSchemaChecked.safeParse(body);
  if (!parsed.success) return reply(false, "Please check the form fields and try again.");
  const known = new Set(formOptions.pastServices);
  if (!formOptions.callTypes.includes(parsed.data.callType) || parsed.data.previousSpend.some((p) => !known.has(p.service)) || new Set(parsed.data.previousSpend.map((p) => p.service)).size !== parsed.data.previousSpend.length)
    return reply(false, "Please check the form fields and try again.");

  const { website, startedAt, ...lead } = parsed.data;
  const tooFast = startedAt && Date.now() - Number(startedAt) < 3000;
  if (website || tooFast) return reply(true); // silently drop bots

  const result = await deliver(lead).catch((e) => {
    console.error("[contact]", e);
    return "failed" as const;
  });
  if (result === "sent") return reply(true);
  const msg = `We couldn’t send your request automatically right now. Please email ${site.contact.email} and we’ll reply there.`;
  return reply(false, msg, result === "not-configured" ? 503 : 502);
}
