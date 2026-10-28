import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
export function useProviderUpdates(refresh: () => void) {
  useEffect(() => {
    const channel = supabase.channel(`provider-workspace-${crypto.randomUUID()}`);
    for (const table of ["provider_alerts", "delivery_tasks", "provider_chats"])
      channel.on("postgres_changes", { event: "*", schema: "public", table }, refresh);
    channel.subscribe();
    const focus = () => refresh();
    window.addEventListener("focus", focus);
    return () => {
      void supabase.removeChannel(channel);
      window.removeEventListener("focus", focus);
    };
  }, [refresh]);
}
