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
export function tailorContactLinks(tailor: Tailor | undefined, brief: RepairBrief | null) {
  const phone = tailor?.phone && /^\+[1-9]\d{7,14}$/.test(tailor.phone) ? tailor.phone : undefined;
  const whatsapp =
    tailor?.whatsapp && /^\+[1-9]\d{7,14}$/.test(tailor.whatsapp) ? tailor.whatsapp : undefined;
  const message = brief
    ? `Hello ${tailor?.name}, I'd like help with my ${brief.garmentType || "garment"}. ${brief.visibleIssue} My requested outcome: ${brief.desiredOutcome}. Proposed repair: ${brief.proposedRepair}. ${brief.uncertainties ? `Could you clarify: ${brief.uncertainties}` : "Please confirm what needs an in-person assessment."}`
    : "";
  const toShona = !whatsapp;
  const text = toShona
    ? `Hello Shona team, I'm booking with ${tailor?.name ?? "a tailor"}. ${message || "I have a question about my repair."}`
    : message;
  return {
    phone: phone ? `tel:${phone}` : undefined,
    whatsapp: `https://wa.me/${(whatsapp ?? SHONA_WHATSAPP).slice(1)}?text=${encodeURIComponent(text)}`,
    toShona,
  };
}
