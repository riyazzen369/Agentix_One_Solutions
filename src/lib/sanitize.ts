import { z } from "zod";

/** Removes HTML tags and control characters (keeps newlines and tabs). Safe for email bodies and CRM fields. */
export const stripHtml = (s: string) =>
  s
    .replace(/<[^>]*>?/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/\r\n?/g, "\n");

/** Single-line value for anything that ends up in an email header (subject, names). Blocks header injection. */
export const oneLine = (s: string) => stripHtml(s).replace(/[\r\n\t]+/g, " ").trim();

/** HTML-escapes text for email bodies. */
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Trimmed, tag-free single-line text with length limits. */
export const line = (min: number, max: number, msg?: string) =>
  z.string().max(max * 2).transform(oneLine).pipe(z.string().min(min, msg).max(max));

/** Trimmed, tag-free multi-line text with length limits. */
export const text = (min: number, max: number, msg?: string) =>
  z.string().max(max * 2).transform((s) => stripHtml(s).trim()).pipe(z.string().min(min, msg).max(max));

/** Email address that can never carry CR/LF, commas or angle brackets into a mail header. */
export const emailField = (msg = "Enter a valid email address") =>
  z.string().trim().max(120).email(msg).refine((v) => !/[\r\n,;<>"\s]/.test(v), msg);
