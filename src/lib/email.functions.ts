import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { unwrapClient } from "./cloud.functions";

// Called once a signed-in session is present: queues the one-time welcome email for a
// newly confirmed account (email or Google) and sends any pending Shona emails.
const sync = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("shona_enqueue_welcome", { p_user: context.userId });
    if (error) console.error("welcome enqueue failed", error);
    const { drainEmailOutbox } = await import("./email/outbox.server");
    await drainEmailOutbox();
    return { ok: true };
  });
export const syncAccountEmails = unwrapClient(sync);
