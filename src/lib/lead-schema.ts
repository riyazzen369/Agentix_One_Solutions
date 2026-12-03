import { z } from "zod";
import { formOptions } from "@/content/site";
import { emailField, line, text } from "@/lib/sanitize";

const oneOf = (list: readonly string[], msg: string) => z.string().min(1, msg).max(120).refine((v) => list.includes(v), msg);

export const leadSchema = z.object({
  name: line(2, 80, "Please enter your name"),
  businessName: line(2, 120, "Please enter your business name"),
  phone: z
    .string()
    .trim()
    .max(25)
    .regex(/^\+?[\d\s-]+$/, "Use digits only, e.g. +91 98XXXXXXXX")
    .refine((v) => {
      const d = v.replace(/\D/g, "").length;
      return d >= 10 && d <= 15;
    }, "Enter a valid number with 10–15 digits"),
  email: emailField(),
  businessType: oneOf(formOptions.businessTypes, "Select your business type"),
  service: oneOf(formOptions.services, "Select a service"),
  callType: oneOf(formOptions.callTypes, "Choose how you want the call"),
  // What the visitor has already paid for, per service (₹). Either list at least one, or tick "first time".
  previousSpend: z
    .array(z.object({ service: oneOf(formOptions.pastServices, "Pick a listed service"), amount: z.number({ message: "Enter an amount in ₹ (0 if unsure)" }).int().min(0, "Amount cannot be negative").max(100000000, "That amount looks too large") }))
    .max(20),
  firstTime: z.boolean(),
  message: text(10, 2000, "Tell us a little more (at least 10 characters)"),
  // spam protection
  website: z.string().max(0).optional(),
  startedAt: z.string().regex(/^\d{0,15}$/).optional(),
});

export const leadSchemaChecked = leadSchema.refine((v) => v.firstTime || v.previousSpend.length > 0, {
  message: "Tick what you have paid for before, or tick “This is my first time”",
  path: ["previousSpend"],
});

export type Lead = z.infer<typeof leadSchema>;
