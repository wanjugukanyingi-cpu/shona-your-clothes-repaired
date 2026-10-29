import { describe, it, expect } from "vitest";
import { canPreviewFundiChat, communicationFee, nearestEligibleRider, requiredProviderChecks } from "./provider-rules";
describe("Provider communication and dispatch rules", () => {
  it("allows chat previews for all six example tailors only", () => {
    for (const id of ["1", "2", "3", "4", "5", "6"]) expect(canPreviewFundiChat(id)).toBe(true);
    expect(canPreviewFundiChat("unknown")).toBe(false);
    expect(canPreviewFundiChat("c792c726-0c58-4e48-92d1-807a313ee478")).toBe(false);
  });
  it("charges no additional customer communication fee", () => {
    expect(communicationFee).toBe(0);
  });
  it("chooses the nearest approved available rider instead of first listed", () => {
    const base = {
      approved: true,
      available: true,
      locationAt: "2026-10-28T07:00:00Z",
      licenceExpiry: "2027-01-01",
      insuranceExpiry: "2027-01-01",
    };
    expect(
      nearestEligibleRider(
        [
          { ...base, id: "far", lat: -1.4, lng: 36.8 },
          { ...base, id: "near", lat: -1.2865, lng: 36.8219 },
        ],
        { lat: -1.2864, lng: 36.8219 },
        new Date("2026-10-28T07:10:00Z"),
      )?.id,
    ).toBe("near");
  });
  it("excludes unapproved, unavailable, stale, expired and previously offered riders", () => {
    const base = {
      lat: -1.2865,
      lng: 36.8219,
      approved: true,
      available: true,
      locationAt: "2026-10-28T07:00:00Z",
      licenceExpiry: "2027-01-01",
      insuranceExpiry: "2027-01-01",
    };
    expect(
      nearestEligibleRider(
        [
          { ...base, id: "unapproved", approved: false },
          { ...base, id: "offline", available: false },
          { ...base, id: "stale", locationAt: "2026-10-28T06:00:00Z" },
          { ...base, id: "expired", insuranceExpiry: "2026-10-27" },
          { ...base, id: "offered" },
        ],
        { lat: base.lat, lng: base.lng },
        new Date("2026-10-28T07:10:00Z"),
        ["offered"],
      ),
    ).toBeUndefined();
  });
  it("requires rider safety checks beyond fundi skills", () => {
    expect(requiredProviderChecks("delivery")).toContain("insurance");
    expect(requiredProviderChecks("delivery")).toContain("helmet");
    expect(requiredProviderChecks("tailor")).toContain("skills");
  });
});
