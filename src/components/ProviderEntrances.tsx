import { Link } from "@tanstack/react-router";
import { Bike, Scissors, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useSessionIdentity } from "@/hooks/use-session-identity";
import { isStaff } from "@/lib/cloud.functions";
import { canShowAdminEntrance } from "@/lib/admin-entrance";

export function ProviderEntrances() {
  const userId = useSessionIdentity();
  const [authorisedUserId, setAuthorisedUserId] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    let granted = false;
    setAuthorisedUserId(null);
    const check = () => {
      if (granted) return;
      void canShowAdminEntrance(userId, isStaff).then((allowed) => {
        if (!active || !allowed) return;
        granted = true;
        setAuthorisedUserId(userId);
      });
    };
    check();
    // Phones often return from Google sign-in or a background tab before the
    // session is ready; check again when the page becomes visible.
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", check);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", check);
    };
  }, [userId]);
  const showAdmin = userId !== null && authorisedUserId === userId;
  return (
    <nav aria-label="Work with Shona" className="space-y-3">
      <h2 className="text-base font-semibold">Work with Shona</h2>
      <Button asChild variant="outline" className="h-12 w-full justify-start gap-3">
        <Link to="/fundi"><Scissors />Fundi / Tailor dashboard<ArrowRight className="ml-auto" /></Link>
      </Button>
      <Button asChild variant="outline" className="h-12 w-full justify-start gap-3">
        <Link to="/rider"><Bike />Boda boda / Rider dashboard<ArrowRight className="ml-auto" /></Link>
      </Button>
      {showAdmin && (
        <section
          aria-label="Admin Dashboard"
          className="rounded-2xl border border-primary/70 bg-card p-4 shadow-sm"
        >
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
            <ShieldCheck className="size-6 shrink-0 text-primary" strokeWidth={1.8} />
            <div className="min-w-0">
              <h3 className="text-base font-semibold">Admin Dashboard</h3>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                Manage Shona operations, applications and performance.
              </p>
            </div>
          </div>
          <Button asChild className="mt-4 h-12 w-full rounded-xl">
            <Link to="/admin">Access Admin Dashboard<ArrowRight /></Link>
          </Button>
        </section>
      )}
    </nav>
  );
}