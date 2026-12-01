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
        <Button
          asChild
          variant="outline"
          className="h-auto min-h-26 w-full justify-start whitespace-normal rounded-2xl border-primary/70 px-4 py-4 text-left shadow-sm hover:bg-primary/5 hover:text-foreground"
        >
          <Link to="/admin" aria-label="Open Admin Dashboard">
            <span className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-3">
              <ShieldCheck className="size-6! text-primary" strokeWidth={1.8} />
              <span className="text-base font-semibold">Admin Dashboard</span>
              <ArrowRight className="size-5!" />
              <span className="col-start-2 col-end-4 mt-2 text-sm leading-5 font-normal text-muted-foreground">
                Visible only to your authorised administrator account.
              </span>
            </span>
          </Link>
        </Button>
      )}
    </nav>
  );
}