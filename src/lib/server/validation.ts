import { z } from "zod";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { localDay, notice } from "../types";
const field = z.string().trim().max(80).optional();
const tracking = z.object({
  ref: field,
  utm_source: field,
  utm_medium: field,
  utm_campaign: field,
});
export const enquiry = z
  .object({
    key: z.uuid().toLowerCase(),
    code: z.string().regex(/^[SL]\d{2}$/),
    kind: z.enum(["visit", "callback", "alternatives"]),
    name: z.string().trim().min(2).max(100),
    phone: z
      .string()
      .trim()
      .max(26)
      .regex(/^\+?[\d() -]+$/)
      .transform((p) => parsePhoneNumberFromString(p, "KE"))
      .refine((p) => p?.isValid())
      .transform((p) => p!.number),
    date: z.union([z.literal(""), z.iso.date()]).optional(),
    message: z.string().trim().max(600).default(""),
    permission: z.literal(true),
    notice: z.literal(notice),
    marketing: z.boolean().default(false),
    first: tracking.default({}),
    last: tracking.default({}),
  })
  .strict();
export const future = (day?: string) => !day || day >= localDay();
