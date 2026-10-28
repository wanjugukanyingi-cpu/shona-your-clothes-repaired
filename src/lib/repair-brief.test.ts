import { describe, expect, it } from "vitest";
import { canReviewRepair, tailorContactLinks, type RepairBrief } from "./repair-brief";
const brief: RepairBrief = {
  garmentType: "Trouser",
  issue: "Torn seam",
  visibleIssue: "Open seam",
  affectedArea: "Leg",
  desiredOutcome: "Close the seam",
  proposedRepair: "Restitch",
  instructions: "Restitch the open leg seam.",
  preferences: "Keep original fit",
  uncertainties: "Check fabric strength",
  ready: true,
};
describe("review safeguards", () => {
  it("requires a developed brief and garment photograph", () => {
    expect(canReviewRepair(brief, ["owner/photo.jpg"])).toBe(true);
    expect(canReviewRepair(brief, [])).toBe(false);
    expect(canReviewRepair({ ...brief, ready: false, uncertainties: "" }, ["owner/photo.jpg"])).toBe(false);
    expect(canReviewRepair({ ...brief, desiredOutcome: "" }, ["owner/photo.jpg"])).toBe(false);
  });
  it("allows saved shorts instructions to resume after sign-in with length left for the tailor", () => {
    const saved = JSON.parse(JSON.stringify({
      ...brief,
      desiredOutcome: "Turn the trousers into shorts",
      instructions: "Confirm the shorts length before cutting. Fold and stitch the new edges.",
      uncertainties: "Shorts length not yet given. Check cloth strength; repair may show.",
      ready: false,
    }));
    expect(canReviewRepair(saved, ["owner/repair-chat/photo.jpg"])).toBe(true);
    expect(canReviewRepair({ ...saved, instructions: "" }, ["owner/repair-chat/photo.jpg"])).toBe(false);
    expect(canReviewRepair(saved, [])).toBe(false);
  });
  it("falls back to the Shona team WhatsApp when the tailor has none", () => {
    const l = tailorContactLinks(undefined, brief);
    expect(l.phone).toBeUndefined();
    expect(l.toShona).toBe(true);
    expect(l.whatsapp).toContain("wa.me/254727409131");
  });
  it("uses only the selected tailor and encodes real repair details", () => {
    const selected = {
      id: "test",
      name: "Selected Tailor",
      rating: 0,
      distanceKm: 0,
      initials: "ST",
      lng: 0,
      lat: 0,
      phone: "+254700000001",
      whatsapp: "+254700000002",
    };
    const links = tailorContactLinks(selected, brief);
    expect(links.phone).toBe("tel:+254700000001");
    expect(links.whatsapp?.split("?")[0]).toBe("https://wa.me/254700000002");
    expect(new URL(links.whatsapp ?? "").searchParams.get("text")).toContain(
      "Sasa, nataka kuongea na fundi.",
    );
    expect(new URL(links.whatsapp ?? "").searchParams.get("text")).not.toMatch(/booking|Tukimaliza/);
  });
});
