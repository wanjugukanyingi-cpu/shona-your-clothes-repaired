import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { unwrapClient } from "./cloud.functions";
import type { Tailor } from "./prototype-store";
import { providerApplicationSchema } from "./provider-application";

const list = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Tailor[]> => {
    const { data, error } = await context.supabase.rpc("shona_list_fundis");
    if (error) throw new Error("Fundis could not be loaded.");
    return (data ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      initials: p.name
        .split(" ")
        .map((s) => s[0])
        .join("")
        .slice(0, 2),
      lat: p.latitude ?? 0,
      lng: p.longitude ?? 0,
      verified: true,
      rating: 0,
      distanceKm: 0,
      neighborhood: p.neighborhood ?? "",
      available: p.available,
    }));
  });
const workspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ kind: z.enum(["tailor", "delivery"]) }))
  .handler(async ({ data, context }) => {
    const { data: application, error } = await context.supabase
      .from("provider_applications")
      .select("*")
      .eq("user_id", context.userId)
      .eq("kind", data.kind)
      .maybeSingle();
    if (error) throw new Error("Your application could not be loaded.");
    const { data: alerts, error: alertError } = await context.supabase
      .from("provider_alerts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(40);
    if (alertError) throw new Error("Alerts could not be loaded.");
    let orders: Array<{
      id: string;
      status: string;
      fundi_status: string;
      customer_name: string | null;
      customer_phone: string | null;
      pickup_address: string | null;
      pickup_time: string;
      pickup_date: string;
      delivery_date: string;
      requested_tailor: string;
    }> = [];
    let tasks: Array<{
      id: string;
      order_id: string;
      leg: string;
      state: string;
      offer_expires_at: string | null;
      offer_rider_id: string | null;
      rider_id: string | null;
    }> = [];
    let taskOrderIds: string[] = [];
    if (application?.status === "approved" && application.activation_status === "active") {
      if (data.kind === 'delivery') {
        const {data:assigned,error:assignedError}=await context.supabase.from('delivery_tasks').select('order_id').eq('rider_id',application.id).in('state',['assigned','collected']);
        if(assignedError)throw new Error('Assigned jobs could not be loaded.');
        taskOrderIds=(assigned??[]).map(t=>t.order_id);
      }
      const q = context.supabase
        .from("orders")
        .select(
          "id,status,fundi_status,customer_name,customer_phone,pickup_address,pickup_time,pickup_date,delivery_date,requested_tailor",
        )
        .order("created_at", { ascending: false });
      const { data: rows, error: orderError } =
        data.kind === "tailor" ? await q.eq("tailor_id", application.id) : taskOrderIds.length ? await q.in('id',taskOrderIds) : {data:[],error:null};
      if (orderError) throw new Error("Jobs could not be loaded.");
      orders = rows ?? [];
      if (data.kind === "delivery") {
        const { data: rows, error: taskError } = await context.supabase
          .from("delivery_tasks")
          .select("id,order_id,leg,state,offer_expires_at,offer_rider_id,rider_id")
          .or(`rider_id.eq.${application.id},offer_rider_id.eq.${application.id}`)
          .order("created_at", { ascending: false });
        if (taskError) throw new Error("Delivery offers could not be loaded.");
        tasks = rows ?? [];
      }
    }
    return { application, alerts: alerts ?? [], orders, tasks };
  });
const apply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(providerApplicationSchema)
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("shona_apply_provider", {
      p_data: data,
    });
    if (error || !id) throw new Error(error?.message ?? "Application not saved.");
    const to = data.email || (typeof context.claims.email === "string" ? context.claims.email : "");
    if (to) {
      const { data: app } = await context.supabase.from("provider_applications").select("id,reviewed_at").eq("id", id).maybeSingle();
      const { sendProviderEmail } = await import("./email/provider-emails.server");
      await sendProviderEmail({ applicationId: String(id), eventKey: `received:${app?.reviewed_at ?? "first"}`, event: "received", kind: data.kind, to, name: data.name });
    }
    return id;
  });
const availability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      available: z.boolean(),
      lat: z.number().optional(),
      lng: z.number().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("shona_set_availability", {
      p_id: data.id,
      p_available: data.available,
      p_lat: data.lat,
      p_lng: data.lng,
    });
    if (error) throw new Error(error.message);
  });
const reviewList = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: staff, error: staffError } = await context.supabase.rpc("is_shona_staff");
    if (staffError || !staff) throw new Error("Staff access required.");
    const { data: applications, error } = await context.supabase
      .from("provider_applications")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error("Applications could not be loaded.");
    const { data: tasks, error: taskError } = await context.supabase
      .from("delivery_tasks")
      .select("*")
      .in("state", ["waiting", "offered", "assigned"])
      .order("created_at", { ascending: false });
    if (taskError) throw new Error("Delivery tasks could not be loaded.");
    const { data: reports, error: reportError } = await context.supabase
      .from("chat_reports")
      .select("*")
      .order("created_at", { ascending: false });
    if (reportError) throw new Error("Reports could not be loaded.");
    return { applications: applications ?? [], tasks: tasks ?? [], reports: reports ?? [] };
  });
const review = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      action: z.enum(["approve", "reject", "suspend"]),
      checks: z.record(z.boolean()),
      reason: z.string().min(5),
      licence: z.string().optional(),
      insurance: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("shona_review_provider", {
      p_id: data.id,
      p_action: data.action,
      p_checks: data.checks,
      p_reason: data.reason,
      p_licence: data.licence || undefined,
      p_insurance: data.insurance || undefined,
    });
    if (error) throw new Error(error.message);
    const { data: app } = await context.supabase.from("provider_applications").select("id,kind,name,email,user_id,reviewed_at,reason").eq("id", data.id).maybeSingle();
    if (app) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      let to = app.email ?? "";
      if (!to && app.user_id) to = (await supabaseAdmin.auth.admin.getUserById(app.user_id)).data.user?.email ?? "";
      if (to) {
        const { sendProviderEmail } = await import("./email/provider-emails.server");
        await sendProviderEmail({ applicationId: app.id, eventKey: `${data.action}:${app.reviewed_at ?? Date.now()}`, event: data.action, kind: app.kind as "tailor" | "delivery", to, name: app.name, reason: data.reason });
      }
    }
  });
const progress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ orderId: z.string(), action: z.enum(["accept", "decline", "repair", "ready"]) }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("shona_provider_progress", {
      p_order: data.orderId,
      p_action: data.action,
    });
    if (error) throw new Error(error.message);
  });
const offer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), accept: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("shona_answer_offer", {
      p_task: data.id,
      p_accept: data.accept,
    });
    if (error) throw new Error(error.message);
  });
const riderProgress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      action: z.enum(["collect", "complete"]),
      confirmation: z.string().trim().min(5).max(500),
      condition:z.string().trim().min(2).max(500),
      receiver:z.string().trim().min(2).max(100),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("shona_record_handover", {
      p_task: data.id,
      p_action: data.action,
      p_confirmation: data.confirmation,
      p_condition:data.condition,
      p_receiver:data.receiver,
    });
    if (error) throw new Error(error.message);
  });
const reassign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), reason: z.string().trim().min(5).max(500) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("shona_reassign_task", {
      p_task: data.id,
      p_reason: data.reason,
    });
    if (error) throw new Error(error.message);
  });
export const listFundis = unwrapClient(list),
  loadProviderWorkspace = unwrapClient(workspace),
  applyProvider = unwrapClient(apply),
  setProviderAvailability = unwrapClient(availability),
  listProviderReviews = unwrapClient(reviewList),
  reviewProvider = unwrapClient(review),
  updateFundiProgress = unwrapClient(progress),
  answerRiderOffer = unwrapClient(offer),
  updateRiderProgress = unwrapClient(riderProgress),
  reassignRider = unwrapClient(reassign);
const ack=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async({data,context})=>{const {error}=await context.supabase.rpc('shona_ack_alert',{p_id:data.id});if(error)throw new Error(error.message);});
const reportReview=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async({data,context})=>{const {data:messages,error}=await context.supabase.rpc('shona_staff_read_report',{p_report:data.id});if(error)throw new Error(error.message);return messages;});
export const acknowledgeProviderAlert=unwrapClient(ack),reviewReportedChat=unwrapClient(reportReview);
