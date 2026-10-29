import { z } from "zod";

export function normalizeProviderPhone(raw: string) {
  const value = raw.trim().replace(/[\s()-]/g, "");
  if (/^0[17]\d{8}$/.test(value)) return `+254${value.slice(1)}`;
  if (/^[17]\d{8}$/.test(value)) return `+254${value}`;
  if (/^254[17]\d{8}$/.test(value)) return `+${value}`;
  return value;
}

export const providerApplicationSchema = z.object({
  kind: z.enum(["tailor", "delivery"]),
  name: z.string().trim().min(2).max(100),
  phone: z.string().transform(normalizeProviderPhone).pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, "Enter a valid phone number, like 0727409131.")),
  neighborhood: z.string().trim().min(2).max(150),
  email: z.union([z.string().trim().email(), z.literal("")]),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  details: z.string().max(2000),
});