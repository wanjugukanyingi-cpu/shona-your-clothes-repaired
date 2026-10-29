import { TAILORS } from "./prototype-store";

// Only the existing example listings can open a local chat preview.
export function canPreviewFundiChat(providerId: string) {
  return TAILORS.some((tailor) => tailor.id === providerId);
}
export const communicationFee = 0;
export type ChatLanguage = "en" | "sw";
export const chatGreetings: Record<ChatLanguage, string> = {
  en: "Hello, can I speak to a tailor please",
  sw: "Sasa, nataka kuongea na fundi.",
};
export const chatQuestions: Record<ChatLanguage, string[]> = {
  en: ["Are you available?", "Have you understood?", "Can we chat?", "Can we video call?"],
  sw: ["Uko available?", "Umeelewa?", "Tunaweza kuongea?", "Tunaweza kuongea kwa video?"],
};
export const providerChecks = {
  identity: "Identity checked",
  phone: "Phone ownership checked",
  location: "Operating location checked",
  terms: "Conduct and privacy terms accepted",
  business_permission: "Applicable county business permission checked",
  skills: "Repair skills / sample work checked",
  custody: "Garment care and custody agreed",
  licence: "Valid licence and delivery entitlement checked",
  registration: "Motorcycle registration and plate checked",
  use_authority: "Authority to use motorcycle checked",
  insurance: "Insurance covers paid delivery",
  helmet: "Helmet checked",
  reflective_jacket: "Reflective jacket checked",
  parcel_safety: "Motorcycle and garment carriage checked",
};
export function requiredProviderChecks(kind: "tailor" | "delivery") {
  return [
    "identity",
    "phone",
    "location",
    "terms",
    ...(kind === "tailor"
      ? ["business_permission", "skills", "custody"]
      : [
          "licence",
          "registration",
          "use_authority",
          "insurance",
          "helmet",
          "reflective_jacket",
          "parcel_safety",
        ]),
  ] as (keyof typeof providerChecks)[];
}
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180;
  const dlat = (b.lat - a.lat) * r,
    dlng = (b.lng - a.lng) * r;
  const x =
    Math.sin(dlat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dlng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
export function nearestEligibleRider<
  T extends {
    id: string;
    lat: number;
    lng: number;
    approved: boolean;
    available: boolean;
    locationAt: string;
    licenceExpiry: string;
    insuranceExpiry: string;
  },
>(riders: T[], origin: { lat: number; lng: number }, now: Date, excluded: string[] = []) {
  const today = now.toISOString().slice(0, 10);
  return riders
    .filter(
      (r) =>
        r.approved &&
        r.available &&
        !excluded.includes(r.id) &&
        r.licenceExpiry >= today &&
        r.insuranceExpiry >= today &&
        Date.parse(r.locationAt) <= now.getTime() &&
        Date.parse(r.locationAt) >= now.getTime() - 30 * 60 * 1000,
    )
    .sort((a, b) => distanceKm(a, origin) - distanceKm(b, origin))[0];
}
