import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { unwrapClient } from "./cloud.functions";

async function requireStaff(supabase: { rpc: (n: "is_shona_staff") => PromiseLike<{ data: boolean | null; error: unknown }> }) {
  const { data, error } = await supabase.rpc("is_shona_staff");
  if (error || !data) throw new Error("Admin access required.");
}

const customersFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireStaff(context.supabase);
    const { data, error } = await context.supabase.rpc("shona_admin_customers");
    if (error) throw new Error("Customer records could not be loaded.");
    return data ?? [];
  });

const impactFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireStaff(context.supabase);
    const { data, error } = await context.supabase.from("order_impact").select("order_id,brand,garment_value,restored_to_inventory,notes,updated_at");
    if (error) throw new Error("Impact records could not be loaded.");
    return data ?? [];
  });

const saveImpactFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    orderId: z.string().min(1).max(100),
    brand: z.string().trim().max(100),
    garmentValue: z.number().int().min(0).max(100_000_000).nullable(),
    restored: z.boolean(),
    notes: z.string().trim().max(500),
  }))
  .handler(async ({ data, context }) => {
    await requireStaff(context.supabase);
    const { error } = await context.supabase.from("order_impact").upsert({
      order_id: data.orderId, brand: data.brand || null, garment_value: data.garmentValue,
      restored_to_inventory: data.restored, notes: data.notes, updated_by: context.userId, updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("Impact record not saved.");
    return { ok: true };
  });

export const listAdminCustomers = unwrapClient(customersFn);
export const listOrderImpact = unwrapClient(impactFn);
export const saveOrderImpact = unwrapClient(saveImpactFn);
