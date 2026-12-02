import "server-only";
import nodemailer from "nodemailer";
import { contactFrom, contactTo, emailConfigured, resendKey, smtpConfig, zeptoToken, zeptoUrl } from "./env";

export type MailResult = "sent" | "not-configured" | "failed";
export type Mail = { subject: string; html: string; text: string; replyTo?: string; to?: string[] };

/** Parses "Name <a@b.c>" or "a@b.c". */
function parseAddress(v: string): { address: string; name?: string } {
  const m = v.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim() || undefined, address: m[2].trim() } : { address: v.trim() };
}

/**
 * One place that sends email. Order: Zoho ZeptoMail (ZEPTOMAIL_TOKEN + CONTACT_FROM), then SMTP
 * (SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD), then Resend (RESEND_API_KEY + CONTACT_FROM).
 * Returns "not-configured" when none is available. Recipients default to CONTACT_TO.
 */
export const mailConfigured = emailConfigured;

export async function sendMail(m: Mail): Promise<MailResult> {
  const to = (m.to ?? contactTo().split(",")).map((s) => s.trim()).filter(Boolean);
  if (!to.length) return "not-configured";
  const from = contactFrom();
  try {
    const zepto = zeptoToken();
    if (zepto && from) {
      const f = parseAddress(from);
      const res = await fetch(zeptoUrl(), {
        method: "POST",
        signal: AbortSignal.timeout(10000),
        headers: { Authorization: zepto, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          from: { address: f.address, name: f.name ?? "Agentix One Solutions" },
          to: to.map((address) => ({ email_address: { address } })),
          ...(m.replyTo ? { reply_to: [{ address: m.replyTo }] } : {}),
          subject: m.subject,
          htmlbody: m.html,
          textbody: m.text,
        }),
      });
      if (!res.ok) console.error("[mail] ZeptoMail error", res.status, (await res.text().catch(() => "")).slice(0, 300));
      return res.ok ? "sent" : "failed";
    }
    const smtp = smtpConfig();
    if (smtp) {
      const t = nodemailer.createTransport({
        host: smtp.host, port: smtp.port, secure: smtp.secure, auth: { user: smtp.user, pass: smtp.pass },
        connectionTimeout: 8000, socketTimeout: 10000,
      });
      await t.sendMail({ from: from || smtp.user, to, replyTo: m.replyTo, subject: m.subject, html: m.html, text: m.text });
      return "sent";
    }
    const key = resendKey();
    if (!key || !from) return "not-configured";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, reply_to: m.replyTo, subject: m.subject, html: m.html, text: m.text }),
    });
    if (!res.ok) console.error("[mail] Resend error", res.status, await res.text().catch(() => ""));
    return res.ok ? "sent" : "failed";
  } catch (e) {
    console.error("[mail] send failed", e);
    return "failed";
  }
}
