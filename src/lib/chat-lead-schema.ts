import { z } from "zod";
import { oneLine } from "@/lib/sanitize";

const short = (max: number) => z.string().max(max * 2).transform(oneLine).pipe(z.string().max(max));

const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;

/** Splits what the visitor typed into an email or a phone number. Returns null when it is neither. */
export function classifyContact(raw: string): { email?: string; phone?: string } | null {
  const v = raw.trim();
  if (!v) return {};
  if (v.length <= 120 && EMAIL.test(v)) return { email: v };
  const digits = v.replace(/\D/g, "").length;
  if (/^\+?[\d\s-]{10,25}$/.test(v) && digits >= 10 && digits <= 15) return { phone: v };
  return null;
}

/** What DARS collects in the chat. Contact is optional: visitors may skip it. */
export const chatLeadSchema = z.object({
  name: short(80).pipe(z.string().min(1)),
  location: short(80).default(""),
  business: short(120).default(""),
  noBusiness: z.boolean().default(false),
  interest: short(200).pipe(z.string().min(1)),
  contact: short(120).default(""),
});

export type ChatLead = z.infer<typeof chatLeadSchema>;
