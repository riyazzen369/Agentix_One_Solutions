import { z } from "zod";
import { emailField, line } from "@/lib/sanitize";

export const signoffSchema = z.object({
  fullName: line(2, 120, "Enter your full name"),
  email: emailField(),
  phone: z
    .string()
    .trim()
    .max(25)
    .regex(/^\+?[\d\s-]+$/, "Use digits only, e.g. 98765 43210")
    .refine((v) => {
      const d = v.replace(/\D/g, "").length;
      return d >= 10 && d <= 15;
    }, "Enter a valid number (10 digits, or 10–15 with country code)"),
  addressOrPlace: line(3, 300, "Enter your business address or place (at least 3 characters)"),
  acceptMsa: z.literal(true, { message: "Tick to accept the Master Service Agreement" }),
  acceptSow: z.literal(true, { message: "Tick to accept the Statement of Work" }),
  acceptDpa: z.literal(true, { message: "Tick to accept the Data & Platform Compliance Acknowledgement" }),
  acceptTerms: z.literal(true, { message: "Tick to accept the terms and sign" }),
  // spam protection
  website: z.string().max(0).optional(),
  startedAt: z.string().regex(/^\d{0,15}$/).optional(),
});

export type Signoff = z.infer<typeof signoffSchema>;

// 10 digits -> +91XXXXXXXXXX; 11–15 digits are treated as already including a country code.
export function normalizePhone(input: string) {
  let d = input.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1); // 098765 43210: the leading 0 is the national dialling prefix
  return d.length === 10 ? `+91${d}` : `+${d}`;
}
