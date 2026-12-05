import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSessionIdentity } from './use-session-identity';
export function useProviderUpdates(refresh: () => void) {
  const userId = useSessionIdentity();
  useEffect(() => {
    if (!userId) return;
    let stopped = false, subscribed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { if (!stopped) refresh(); }, 200);
    };
    const channel = supabase.channel(`shona-operations:${userId}`, { config: { private: true } });
    void supabase.realtime.setAuth().then(() => {
      if (stopped) return;
      channel.on('broadcast', { event: 'changed' }, schedule).subscribe(status => {
        if (status === 'SUBSCRIBED') {
          // Router loaders fetched the first view; refresh on subsequent reconnects.
          if (subscribed) schedule();
          subscribed = true;
        }
      });
    }).catch(() => { if (!stopped) schedule(); });
    const focus = () => schedule();
    const visible = () => { if (document.visibilityState === 'visible') schedule(); };
    window.addEventListener("focus", focus);
    document.addEventListener('visibilitychange', visible);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
      window.removeEventListener("focus", focus);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [refresh, userId]);
}
