import { NextResponse, type NextRequest } from "next/server";
import { sameOrigin } from "@/lib/same-origin";
import { hitAll, type Limit } from "@/lib/rate-limit";
import { clientIp, noStore, readBodyCapped } from "@/lib/request";
import { esc, oneLine } from "@/lib/sanitize";
import { leadSchemaChecked, type Lead } from "@/lib/lead-schema";
import { site } from "@/content/site";
import { emailConfigured, zohoConfigured } from "@/lib/env";
import { sendMail } from "@/lib/mailer";
import { createLead } from "@/lib/zoho";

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
function fromFormData(fd: URLSearchParams) {
  const flat: Record<string, unknown> = Object.fromEntries(fd);
  const used = fd.getAll("used").map(String);
  flat.previousSpend = used.map((service) => ({ service, amount: Number(String(fd.get(`amount:${service}`) ?? "0").replace(/\D/g, "")) || 0 }));
  flat.firstTime = fd.get("firstTime") === "on" || fd.get("firstTime") === "true";
  return flat;
}

const lines = (lead: Lead) => rows(lead).map(([l, v]) => `${l}: ${v}`).join("\n");

/** Emails the team and stores the lead in Zoho CRM. Succeeds when at least one of the two worked. */
async function deliver(lead: Lead): Promise<"sent" | "not-configured" | "failed"> {
  const mailOn = emailConfigured();
  const crmOn = zohoConfigured();
  if (!mailOn && !crmOn) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[contact] Nothing configured. Lead received (development only):\n" + lines(lead));
      return "sent";
    }
    console.error("[contact] no email or Zoho CRM settings, so the lead was NOT delivered");
    return "not-configured";
  }
  const html = `<h2>New call request — ${esc(site.name)}</h2><table cellpadding="6">${rows(lead)
    .map(([l, v]) => `<tr><td valign="top"><strong>${l}</strong></td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("")}</table>`;
  const [mail, leadId] = await Promise.all([
    mailOn
      ? sendMail({ replyTo: lead.email, subject: oneLine(`New lead: ${lead.businessName} — ${lead.service} (${lead.callType})`), html, text: lines(lead) })
      : Promise.resolve("not-configured" as const),
    crmOn ? createLead({ name: lead.name, email: lead.email, phone: lead.phone, company: lead.businessName, description: `Source: Agentix One Solutions website\n${lines(lead)}` }) : Promise.resolve(null),
  ]);
  if (mail !== "sent" && !leadId) return "failed";
  if (mailOn && mail === "sent") {
    // Courtesy confirmation to the visitor. Best effort: never blocks or fails the request.
    void sendMail({
      to: [lead.email],
      replyTo: site.contact.email,
      subject: `We received your request — ${site.name}`,
      html: `<p>Hi ${esc(lead.name)},</p><p>Thanks for contacting ${esc(site.name)}. We have your request about <strong>${esc(lead.service)}</strong> and will reply by email soon.</p><p>If anything is urgent, write to <a href="mailto:${site.contact.email}">${site.contact.email}</a>.</p><p>— ${esc(site.name)}, by ${esc(site.parent)}</p>`,
      text: `Hi ${lead.name},\n\nThanks for contacting ${site.name}. We have your request about ${lead.service} and will reply by email soon.\nIf anything is urgent, write to ${site.contact.email}.\n\n— ${site.name}, by ${site.parent}`,
    }).catch(() => undefined);
  }
  return "sent";
}

const IP_LIMIT: Limit = { name: "contact-ip", max: 5, windowMs: 10 * 60_000 };
const EMAIL_LIMIT: Limit = { name: "contact-email", max: 3, windowMs: 60 * 60_000 }; // caps confirmation mails to one inbox
const GLOBAL_LIMIT: Limit = { name: "contact-all", max: 60, windowMs: 60 * 60_000 }; // per instance

export async function POST(req: NextRequest) {
  const isForm = !req.headers.get("content-type")?.includes("application/json");
  const reply = (ok: boolean, error?: string, status = 400, retryAfter = 0) => {
    const headers: Record<string, string> = { ...noStore, ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}) };
    if (isForm && status !== 429) {
      const res = NextResponse.redirect(new URL(`/contact/thank-you${ok ? "" : "?status=error"}`, req.nextUrl.origin), 303);
      Object.entries(headers).forEach(([k, v]) => res.headers.set(k, v));
      return res;
    }
    return NextResponse.json(ok ? { ok: true } : { error }, { status: ok ? 200 : status, headers });
  };

  if (!sameOrigin(req)) return reply(false, "Request not allowed.", 403);

  const ip = clientIp(req);
  const wait = hitAll([[IP_LIMIT, ip], [GLOBAL_LIMIT, "all"]]);
  if (wait) return reply(false, "Too many requests. Please try again in a few minutes.", 429, wait);

  const raw = await readBodyCapped(req, 50_000).catch(() => null);
  if (raw === null) return reply(false, "Request too large.", 413);
  let body: unknown;
  try {
    body = isForm ? fromFormData(new URLSearchParams(raw)) : JSON.parse(raw);
  } catch {
    return reply(false, "Invalid request.");
  }

  const parsed = leadSchemaChecked.safeParse(body);
  if (!parsed.success) return reply(false, "Please check the form fields and try again.");
  if (new Set(parsed.data.previousSpend.map((p) => p.service)).size !== parsed.data.previousSpend.length)
    return reply(false, "Please check the form fields and try again.");

  const { website, startedAt, ...lead } = parsed.data;
  const tooFast = startedAt && Date.now() - Number(startedAt) < 3000;
  if (website || tooFast) return reply(true); // silently drop bots

  const emailWait = hitAll([[EMAIL_LIMIT, lead.email.toLowerCase()]]);
  if (emailWait) return reply(false, "Too many requests. Please try again later.", 429, emailWait);

  const result = await deliver(lead).catch((e) => {
    console.error("[contact]", e);
    return "failed" as const;
  });
  if (result === "sent") return reply(true);
  const msg = `We couldn’t send your request automatically right now. Please email ${site.contact.email} and we’ll reply there.`;
  return reply(false, msg, result === "not-configured" ? 503 : 502);
}
