// Pure impact calculations for the admin dashboard; every figure comes from recorded orders.
export type ImpactOrder = { id: string; status: string; serviceType: string; createdAt: string; repairCost: number; deliveryFee: number; garmentCount: number; supportStatus?: string | undefined };
export type ImpactRecord = { order_id: string; brand: string | null; garment_value: number | null; restored_to_inventory: boolean };

const COMPLETED = new Set(["delivered", "resolved"]);
export function computeImpact(orders: ImpactOrder[], records: ImpactRecord[]) {
  const rec = new Map(records.map((r) => [r.order_id, r]));
  const done = orders.filter((o) => COMPLETED.has(o.status));
  const refunded = (o: ImpactOrder) => o.status === "refund_approved" || o.supportStatus === "refund_approved";
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const restored = done.filter((o) => rec.get(o.id)?.restored_to_inventory);
  const brands = new Map<string, { orders: number; repairs: number; alterations: number; restored: number; recovered: number }>();
  for (const o of done) {
    const r = rec.get(o.id);
    if (!r?.brand) continue;
    const b = brands.get(r.brand) ?? { orders: 0, repairs: 0, alterations: 0, restored: 0, recovered: 0 };
    b.orders += 1;
    if (o.serviceType === "alteration") b.alterations += o.garmentCount; else b.repairs += o.garmentCount;
    if (r.restored_to_inventory) { b.restored += o.garmentCount; b.recovered += r.garment_value ?? 0; }
    brands.set(r.brand, b);
  }
  const months = new Map<string, { orders: number; garments: number; transactionValue: number; revenue: number }>();
  for (const o of orders) {
    const k = o.createdAt.slice(0, 7);
    const m = months.get(k) ?? { orders: 0, garments: 0, transactionValue: 0, revenue: 0 };
    m.orders += 1; m.garments += o.garmentCount;
    if (!refunded(o)) m.transactionValue += o.repairCost + o.deliveryFee;
    if (COMPLETED.has(o.status) && !refunded(o)) m.revenue += o.repairCost + o.deliveryFee;
    months.set(k, m);
  }
  return {
    garmentsRepaired: sum(done.filter((o) => o.serviceType !== "alteration").map((o) => o.garmentCount)),
    garmentsAltered: sum(done.filter((o) => o.serviceType === "alteration").map((o) => o.garmentCount)),
    garmentsRestored: sum(restored.map((o) => o.garmentCount)),
    // Booked value of all non-refunded orders, including unfinished ones.
    transactionValue: sum(orders.filter((o) => !refunded(o)).map((o) => o.repairCost + o.deliveryFee)),
    // Value of completed, non-refunded orders only.
    revenue: sum(done.filter((o) => !refunded(o)).map((o) => o.repairCost + o.deliveryFee)),
    repairValue: sum(done.filter((o) => !refunded(o)).map((o) => o.repairCost)),
    inventoryRecovered: sum(restored.map((o) => rec.get(o.id)?.garment_value ?? 0)),
    brands: [...brands.entries()].sort((a, b) => b[1].recovered - a[1].recovered),
    months: [...months.entries()].sort((a, b) => b[0].localeCompare(a[0])),
  };
}
