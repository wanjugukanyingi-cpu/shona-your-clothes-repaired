import { describe, expect, it } from "vitest";
import { normalizeProviderPhone, providerApplicationSchema } from "./provider-application";

describe("Provider applications", () => {
  it.each(["254727409131", "0727409131", "+254 727 409 131"])("accepts Kenyan phone format %s for both dashboards", (phone) => {
    for (const kind of ["tailor", "delivery"] as const) {
      const result = providerApplicationSchema.parse({ kind, name: "Patience Wanjugu", phone, email: "", neighborhood: "Ruiru, Kimbo", latitude: -1.15, longitude: 36.96, details: "" });
      expect(result.phone).toBe("+254727409131");
    }
  });
  it("rejects an incomplete phone number", () => {
    expect(providerApplicationSchema.shape.phone.safeParse("254727").success).toBe(false);
  });
  it("requires valid coordinates before saving", () => {
    expect(providerApplicationSchema.shape.latitude.safeParse(undefined).success).toBe(false);
    expect(providerApplicationSchema.shape.longitude.safeParse(181).success).toBe(false);
  });
  it("keeps valid international numbers", () => {
    expect(normalizeProviderPhone("+44 7700 900123")).toBe("+447700900123");
  });
});