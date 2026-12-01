import { describe, expect, it } from "vitest";
import { computeImpact } from "./impact";
const o = (id: string, status: string, serviceType = "repair", extra = {}) => ({ id, status, serviceType, createdAt: "2026-11-05T00:00:00Z", repairCost: 1000, deliveryFee: 200, garmentCount: 2, ...extra });
describe("computeImpact", () => {
  it("counts only completed garments as repaired or altered", () => {
    const r = computeImpact([o("a", "delivered"), o("b", "pending"), o("c", "delivered", "alteration")], []);
    expect(r.garmentsRepaired).toBe(2); expect(r.garmentsAltered).toBe(2);
  });
  it("keeps transaction value, revenue and recovered inventory separate", () => {
    const r = computeImpact([o("a", "delivered"), o("b", "pending")], [{ order_id: "a", brand: "Zara", garment_value: 5000, restored_to_inventory: true }]);
    expect(r.transactionValue).toBe(2400); expect(r.revenue).toBe(1200); expect(r.inventoryRecovered).toBe(5000);
  });
  it("excludes refunded orders from value", () => {
    const r = computeImpact([o("a", "delivered", "repair", { supportStatus: "refund_approved" })], []);
    expect(r.revenue).toBe(0); expect(r.transactionValue).toBe(0);
  });
  it("does not count recovery for garments not restored to inventory", () => {
    const r = computeImpact([o("a", "delivered")], [{ order_id: "a", brand: "Zara", garment_value: 5000, restored_to_inventory: false }]);
    expect(r.inventoryRecovered).toBe(0); expect(r.brands[0]?.[1].orders).toBe(1);
  });
});
