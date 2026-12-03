import { NextResponse, type NextRequest } from "next/server";
import { sameOrigin } from "@/lib/same-origin";
import { hitAll, type Limit } from "@/lib/rate-limit";
import { clientIp, noStore, readBodyCapped } from "@/lib/request";
import { esc, oneLine } from "@/lib/sanitize";
import { chatLeadSchema, classifyContact } from "@/lib/chat-lead-schema";
import { site } from "@/content/site";
import { emailConfigured, zohoConfigured } from "@/lib/env";
import { sendMail } from "@/lib/mailer";
import { createLead } from "@/lib/zoho";

const IP_LIMIT: Limit = { name: "chat-ip", max: 5, windowMs: 10 * 60_000 };
const GLOBAL_LIMIT: Limit = { name: "chat-all", max: 60, windowMs: 60 * 60_000 };

const json = (body: object, status = 200, retryAfter = 0) =>
  NextResponse.json(body, { status, headers: { ...noStore, ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}) } });

/** Saves a lead from the DARS chat: emails the team and, when Zoho is set up and a contact was left, adds a CRM lead. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "Request not allowed." }, 403);

  const wait = hitAll([[IP_LIMIT, clientIp(req)], [GLOBAL_LIMIT, "all"]]);
  if (wait) return json({ error: "Too many requests. Please try again in a few minutes." }, 429, wait);

  const raw = await readBodyCapped(req, 10_000).catch(() => null);
  if (raw === null) return json({ error: "Request too large." }, 413);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return json({ error: "Invalid request." }, 400); }

  const parsed = chatLeadSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Please check your answers and try again." }, 400);
  const chat = parsed.data;
  const contact = classifyContact(chat.contact);
  if (!contact) return json({ error: "Enter a valid email or phone number." }, 400);

  const rows: [string, string][] = [
    ["Name", chat.name],
    ["From", chat.location || "Not given"],
    ["Business type", chat.noBusiness ? "Does not run a business yet" : chat.business || "Not given"],
    [chat.noBusiness ? "Wants to learn about" : "Curious about", chat.interest],
    ["Email", contact.email ?? "Not given"],
    ["WhatsApp / phone", contact.phone ?? "Not given"],
    ["Source", "DARS chat on the website"],
  ];
  const textBody = rows.map(([l, v]) => `${l}: ${v}`).join("\n");
  const html = `<h2>New DARS chat lead — ${esc(site.name)}</h2><table cellpadding="6">${rows
    .map(([l, v]) => `<tr><td valign="top"><strong>${l}</strong></td><td>${esc(v)}</td></tr>`)
    .join("")}</table>${contact.email || contact.phone ? "" : "<p>They skipped contact details, so they were shown the WhatsApp link instead.</p>"}`;

  const mailOn = emailConfigured();
  const crmOn = zohoConfigured();
  if (!mailOn && !crmOn) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[chat-lead] Nothing configured. Lead received (development only):\n" + textBody);
      return json({ ok: true });
    }
    console.error("[chat-lead] no email or Zoho CRM settings, so the lead was NOT delivered");
    return json({ error: "not-configured" }, 503);
  }

  const [mail, leadId] = await Promise.all([
    mailOn
      ? sendMail({ ...(contact.email ? { replyTo: contact.email } : {}), subject: oneLine(`DARS chat: ${chat.name} — ${chat.interest}`), html, text: textBody })
      : Promise.resolve("not-configured" as const),
    crmOn && (contact.email || contact.phone)
      ? createLead({ name: chat.name, email: contact.email, phone: contact.phone, company: chat.business, description: `Source: DARS chat on the website\n${textBody}` })
      : Promise.resolve(null),
  ]).catch((e) => {
    console.error("[chat-lead]", e);
    return ["failed" as const, null] as const;
  });
  if (mail !== "sent" && !leadId) return json({ error: "failed" }, 502);
  return json({ ok: true });
}
