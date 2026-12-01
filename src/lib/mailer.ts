import "server-only";
import nodemailer from "nodemailer";
import { contactFrom, contactTo, resendKey, smtpConfig } from "./env";

export type MailResult = "sent" | "not-configured" | "failed";
export type Mail = { subject: string; html: string; text: string; replyTo?: string };

/**
 * One place that sends email. Uses SMTP when SMTP_HOST, SMTP_USERNAME and SMTP_PASSWORD are set
 * (the same settings names as the main stellaragents.in website), otherwise Resend when RESEND_API_KEY
 * and CONTACT_FROM are set. Returns "not-configured" when neither is available.
 */
export function mailConfigured() {
  return !!contactTo() && (!!smtpConfig() || !!(resendKey() && contactFrom()));
}

export async function sendMail(m: Mail): Promise<MailResult> {
  const to = contactTo().split(",").map((s) => s.trim()).filter(Boolean);
  if (!to.length) return "not-configured";
  const smtp = smtpConfig();
  try {
    if (smtp) {
      const from = contactFrom() || smtp.user;
      const t = nodemailer.createTransport({
        host: smtp.host, port: smtp.port, secure: smtp.secure, auth: { user: smtp.user, pass: smtp.pass },
        connectionTimeout: 8000, socketTimeout: 10000,
      });
      await t.sendMail({ from, to, replyTo: m.replyTo, subject: m.subject, html: m.html, text: m.text });
      return "sent";
    }
    const key = resendKey();
    const from = contactFrom();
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
