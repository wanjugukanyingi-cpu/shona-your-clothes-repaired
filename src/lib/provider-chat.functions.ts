import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { unwrapClient } from "./cloud.functions";
const start = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      providerId: z.string().uuid(),
      key: z.string().uuid(),
      language: z.enum(["en", "sw"]),
      share: z.boolean(),
    }),
  )
  .handler(async ({ data, context }) => {
    const email = typeof context.claims.email === "string" ? context.claims.email : "";
    const local = email.split("@")[0]?.split(/[._\-+0-9]/).find((p) => p.length >= 2) ?? "";
    const name = local ? local[0].toUpperCase() + local.slice(1).toLowerCase() : "Customer";
    const { data: id, error } = await context.supabase.rpc("shona_start_enquiry", {
      p_provider: data.providerId,
      p_key: data.key,
      p_language: data.language,
      p_name: name,
      p_share: data.share,
    });
    if (error || !id) throw new Error(error?.message ?? "Chat could not be opened.");
    return id;
  });
const list = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("provider_chats")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error("Chats could not be loaded.");
    const fundis = await context.supabase.rpc("shona_list_fundis");
    if (fundis.error) throw new Error("Fundi details could not be loaded.");
    return {
      userId: context.userId,
      chats: (data ?? []).map((c) => ({
        ...c,
        provider_name:
          fundis.data?.find((p) => p.id === c.provider_id)?.name ??
          (c.task_id ? "Your rider" : "Your fundi"),
      })),
    };
  });
const read = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: chat, error } = await context.supabase
      .from("provider_chats")
      .select("*")
      .eq("id", data.id)
      .single();
    if (error || !chat) throw new Error("This chat is not available to your account.");
    const { data: messages, error: messageError } = await context.supabase
      .from("provider_messages")
      .select("*")
      .eq("chat_id", chat.id)
      .order("created_at", { ascending: false })
      .limit(500);
    if (messageError) throw new Error("Messages could not be loaded.");
    const photos = await Promise.all(
      (Array.isArray(chat.photo_paths) ? chat.photo_paths : [])
        .filter((p): p is string => typeof p === "string")
        .map(async (path) => {
          const { data: image, error } = await context.supabase.storage
            .from("garment-images")
            .createSignedUrl(path, 300);
          if (error || !image) throw new Error("Shared photo could not be loaded.");
          return image.signedUrl;
        }),
    );
    const { data: fundis, error: fundiError } = await context.supabase.rpc("shona_list_fundis");
    if (fundiError) throw new Error("Fundi details could not be loaded.");
    const { data: garments, error: garmentError } = chat.order_id
      ? await context.supabase
          .from("order_garments")
          .select("issue,notes,image_path")
          .eq("order_id", chat.order_id)
      : { data: [], error: null };
    if (garmentError) throw new Error("Repair instructions could not be loaded.");
    const orderPhotos = await Promise.all(
      (garments ?? []).map(async (g) => {
        const { data: image, error } = await context.supabase.storage
          .from("garment-images")
          .createSignedUrl(g.image_path, 300);
        if (error || !image) throw new Error("Booking photo could not be loaded.");
        return { issue: g.issue, notes: g.notes, url: image.signedUrl };
      }),
    );
    return {
      chat,
      messages: (messages ?? []).reverse(),
      photos,
      orderPhotos,
      userId: context.userId,
      providerName:
        fundis?.find((p) => p.id === chat.provider_id)?.name ??
        (chat.task_id ? "Your rider" : "Your fundi"),
    };
  });
const send = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      chatId: z.string().uuid(),
      id: z.string().uuid(),
      body: z.string().trim().min(1).max(2000),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("shona_send_message", {
      p_chat: data.chatId,
      p_id: data.id,
      p_body: data.body,
    });
    if (error) throw new Error(error.message);
  });
const mark = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("shona_read_chat", { p_chat: data.id });
    if (error) throw new Error(error.message);
  });
const report = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), reason: z.string().trim().min(5).max(1000) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("shona_report_chat", {
      p_chat: data.id,
      p_reason: data.reason,
    });
    if (error) throw new Error(error.message);
  });
const alerts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("provider_alerts")
      .select("*")
      .eq("user_id", context.userId)
      .is("seen_at", null)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw new Error("Alerts could not be loaded.");
    return data ?? [];
  });
export const startFundiEnquiry = unwrapClient(start),
  listHumanChats = unwrapClient(list),
  readHumanChat = unwrapClient(read),
  sendHumanMessage = unwrapClient(send),
  markHumanChatRead = unwrapClient(mark),
  reportHumanChat = unwrapClient(report),
  readProviderAlerts = unwrapClient(alerts);
