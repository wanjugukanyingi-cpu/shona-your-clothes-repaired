import { z } from "zod";
import type { Tailor } from "./prototype-store";

export const repairBriefSchema = z
  .object({
    garmentType: z.string(),
    issue: z.enum([
      "Hem adjustment",
      "Torn seam",
      "Zip repair",
      "Too loose",
      "Too tight",
      "Restyling",
      "Button replacement",
      "Other",
    ]),
    visibleIssue: z.string(),
    affectedArea: z.string(),
    desiredOutcome: z.string(),
    proposedRepair: z.string(),
    instructions: z.string(),
    preferences: z.string(),
    uncertainties: z.string(),
    ready: z.boolean(),
  })
  .strict();
export type RepairBrief = z.infer<typeof repairBriefSchema>;

export function canReviewRepair(brief: RepairBrief | null, photos: string[]) {
  return (
    !!brief?.ready &&
    !!brief.instructions.trim() &&
    !!brief.desiredOutcome.trim() &&
    photos.length > 0
  );
}
export function repairNotes(brief: RepairBrief) {
  return [
    brief.garmentType,
    `Outcome: ${brief.desiredOutcome}`,
    `Repair: ${brief.proposedRepair}`,
    `Instructions: ${brief.instructions}`,
    brief.preferences && `Preferences: ${brief.preferences}`,
    brief.uncertainties && `Assess: ${brief.uncertainties}`,
  ]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 500);
}
export const SHONA_WHATSAPP = "+254727409131";
export function tailorContactLinks(tailor: Tailor | undefined, brief: RepairBrief | null, appUrl?: string) {
  const phone = tailor?.phone && /^\+[1-9]\d{7,14}$/.test(tailor.phone) ? tailor.phone : undefined;
  const whatsapp =
    tailor?.whatsapp && /^\+[1-9]\d{7,14}$/.test(tailor.whatsapp) ? tailor.whatsapp : undefined;
  const short = (t?: string) => (t ?? "").split(/[.;]/)[0].trim().slice(0, 80);
  const back = appUrl ? `\nTukimaliza kuongea, nitarudi kumaliza booking hapa: ${appUrl}` : "\nTukimaliza kuongea, nitarudi kumaliza booking kwa Shona app.";
  const details = brief
    ? `\nNguo: ${brief.garmentType || "nguo"}\nShida: ${short(brief.visibleIssue)}\nNataka: ${short(brief.desiredOutcome)}`
    : "";
  const toShona = !whatsapp;
  const text = `Sasa! Kuna mtu naweza ongea na yeye? Niko na maagizo special, nataka kuongea na fundi atashona nguo yangu.${details}${toShona && tailor ? `\nFundi: ${tailor.name}` : ""}${back}`;
  return {
    phone: phone ? `tel:${phone}` : undefined,
    whatsapp: `https://wa.me/${(whatsapp ?? SHONA_WHATSAPP).slice(1)}?text=${encodeURIComponent(text)}`,
    toShona,
  };
}
