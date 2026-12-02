import { randomBytes } from "node:crypto";
import { sendMail } from "@/lib/mailer";
import { NextResponse, type NextRequest } from "next/server";
import { normalizePhone, signoffSchema } from "@/lib/signoff-schema";
import { sameOrigin } from "@/lib/same-origin";
import { hitAll, type Limit } from "@/lib/rate-limit";
import { clientIp, noStore, readBodyCapped } from "@/lib/request";
import { esc, oneLine } from "@/lib/sanitize";
import { emailConfigured, zohoConfigured, zohoSignConfigured } from "@/lib/env";
import { logSignoff, sendSignRequest } from "@/lib/zoho";
import { site } from "@/content/site";
import { AGREEMENT_HASH, AGREEMENT_VERSION, PROVIDER } from "@/content/signoff";

function makeRef() {
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
  return `AGX-${ist}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

type SignRecord = { ref: string; signedAt: string; fullName: string; email: string; phone: string; addressOrPlace: string; userAgent: string };

async function emailOwner(r: SignRecord): Promise<boolean> {
  if (!emailConfigured()) return false;
  const rows: [string, string][] = [
    ["Reference", r.ref],
    ["Signed at (IST)", new Date(r.signedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" })],
    ["Name", r.fullName],
    ["Email", r.email],
    ["Phone", r.phone],
    ["Business address / place", r.addressOrPlace],
    ["Accepted", "Master Service Agreement; Statement of Work; Data & Platform Compliance Acknowledgement; terms and sign"],
    ["Signature method", "typed name"],
    ["Agreement version", AGREEMENT_VERSION],
    ["Agreement hash", AGREEMENT_HASH],
  ];
  const result = await sendMail({
    subject: oneLine(`Client sign-off: ${r.fullName} (${r.ref})`),
    html: `<h2>New client sign-off — ${esc(PROVIDER.trading)}</h2><table cellpadding="6">${rows.map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${esc(v)}</td></tr>`).join("")}</table>`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
  });
  return result === "sent";
}

const IP_LIMIT: Limit = { name: "signoff-ip", max: 5, windowMs: 10 * 60_000 };
const EMAIL_LIMIT: Limit = { name: "signoff-email", max: 3, windowMs: 24 * 60 * 60_000 }; // caps Zoho Sign mails to one inbox
const GLOBAL_LIMIT: Limit = { name: "signoff-all", max: 30, windowMs: 60 * 60_000 }; // per instance

export async function POST(req: NextRequest) {
  const fail = (error: string, status = 400, retryAfter = 0) =>
    NextResponse.json({ error }, { status, headers: { ...noStore, ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}) } });
  if (!sameOrigin(req)) return fail("Request not allowed.", 403);
  if (!req.headers.get("content-type")?.includes("application/json")) return fail("Invalid request.", 415);

  const wait = hitAll([[IP_LIMIT, clientIp(req)], [GLOBAL_LIMIT, "all"]]);
  if (wait) return fail("Too many attempts. Please try again in a few minutes.", 429, wait);

  const raw = await readBodyCapped(req, 20_000).catch(() => null);
  if (raw === null) return fail("Request too large.", 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("Invalid request.");
  }

  const parsed = signoffSchema.safeParse(body);
  if (!parsed.success) return fail("Please check the form fields and tick all four boxes.");

  const { website, startedAt, fullName, email, phone, addressOrPlace } = parsed.data;
  const record: SignRecord = {
    ref: makeRef(),
    signedAt: new Date().toISOString(),
    fullName,
    email,
    phone: normalizePhone(phone),
    addressOrPlace,
    userAgent: oneLine(req.headers.get("user-agent") ?? "").slice(0, 300),
  };

  // Bots: pretend success without storing anything.
  const tooFast = startedAt && Date.now() - Number(startedAt) < 3000;
  if (website || tooFast) return NextResponse.json({ ref: record.ref, signedAt: record.signedAt, version: AGREEMENT_VERSION }, { headers: noStore });

  const emailWait = hitAll([[EMAIL_LIMIT, email.toLowerCase()]]);
  if (emailWait) return fail("Too many attempts for this email. Please try again tomorrow.", 429, emailWait);

  const configured = emailConfigured() || zohoConfigured();
  if (!configured && process.env.NODE_ENV !== "production") {
    console.info("[signoff] Nothing configured — sign-off received:", { ...record, email: "(hidden)" });
    return NextResponse.json({ ref: record.ref, signedAt: record.signedAt, version: AGREEMENT_VERSION }, { headers: noStore });
  }

  const date = new Date(record.signedAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "long" });
  const note = {
    title: `Client sign-off ${record.ref}`,
    content: [
      `Signed at (IST): ${new Date(record.signedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" })}`,
      `Name (typed signature): ${record.fullName}`,
      `Email: ${record.email}`,
      `Phone: ${record.phone}`,
      `Business address / place: ${record.addressOrPlace}`,
      "Accepted: Master Service Agreement; Statement of Work; Data & Platform Compliance Acknowledgement; terms and sign",
      `Agreement version: ${AGREEMENT_VERSION}`,
      `Agreement hash: ${AGREEMENT_HASH}`,
    ].join("\n"),
  };
  const [emailed, logged, signRequest] = await Promise.all([
    emailOwner(record),
    zohoConfigured() ? logSignoff({ name: record.fullName, email: record.email, phone: record.phone, address: record.addressOrPlace }, note) : Promise.resolve(false),
    zohoSignConfigured() ? sendSignRequest({ name: record.fullName, email: record.email, phone: record.phone, address: record.addressOrPlace, ref: record.ref, date }) : Promise.resolve(null),
  ]);
  if (!emailed && !logged && !signRequest) {
    console.error("[signoff] Could not store, email or send the sign-off", record.ref);
    return fail(configured ? `We couldn’t record your sign-off right now. Please email ${site.contact.email} and we’ll record it for you.` : `Online sign-off is not switched on yet. Please email ${site.contact.email} and we’ll record it for you.`, configured ? 502 : 503);
  }
  return NextResponse.json({ ref: record.ref, signedAt: record.signedAt, version: AGREEMENT_VERSION, esign: !!signRequest }, { headers: noStore });
}
