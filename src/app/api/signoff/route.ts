import { randomBytes } from "node:crypto";
import { sendMail } from "@/lib/mailer";
import { NextResponse, type NextRequest } from "next/server";
import { normalizePhone, signoffSchema } from "@/lib/signoff-schema";
import { sameOrigin } from "@/lib/same-origin";
import { emailConfigured, zohoConfigured, zohoSignConfigured } from "@/lib/env";
import { logSignoff, sendSignRequest } from "@/lib/zoho";
import { site } from "@/content/site";
import { AGREEMENT_HASH, AGREEMENT_VERSION, PROVIDER } from "@/content/signoff";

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

function makeRef() {
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
  return `AGX-${ist}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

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
    subject: `Client sign-off: ${r.fullName} (${r.ref})`,
    html: `<h2>New client sign-off — ${esc(PROVIDER.trading)}</h2><table cellpadding="6">${rows.map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${esc(v)}</td></tr>`).join("")}</table>`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
  });
  return result === "sent";
}

export async function POST(req: NextRequest) {
  const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
  if (!sameOrigin(req)) return fail("Request not allowed.", 403);
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return fail("Request too large.", 413);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (rateLimited(ip)) return fail("Too many attempts. Please try again in a few minutes.", 429);

  let body: unknown;
  try {
    body = await req.json();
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
    userAgent: req.headers.get("user-agent") ?? "",
  };

  // Bots: pretend success without storing anything.
  const tooFast = startedAt && Date.now() - Number(startedAt) < 3000;
  if (website || tooFast) return NextResponse.json({ ref: record.ref, signedAt: record.signedAt, version: AGREEMENT_VERSION });

  const configured = emailConfigured() || zohoConfigured();
  if (!configured && process.env.NODE_ENV !== "production") {
    console.info("[signoff] Nothing configured — sign-off received:", { ...record, email: "(hidden)" });
    return NextResponse.json({ ref: record.ref, signedAt: record.signedAt, version: AGREEMENT_VERSION });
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
  return NextResponse.json({ ref: record.ref, signedAt: record.signedAt, version: AGREEMENT_VERSION, esign: !!signRequest });
}
