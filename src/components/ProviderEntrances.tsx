import { Link } from "@tanstack/react-router";
import { Bike, Scissors, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useSessionIdentity } from "@/hooks/use-session-identity";
import { isStaff } from "@/lib/cloud.functions";
import { canShowAdminEntrance } from "@/lib/admin-entrance";

export function ProviderEntrances({ includeAdmin = false }: { includeAdmin?: boolean }) {
  const userId = useSessionIdentity();
  const [authorisedUserId, setAuthorisedUserId] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setAuthorisedUserId(null);
    if (includeAdmin) {
      void canShowAdminEntrance(userId, isStaff).then((allowed) => {
        if (active) setAuthorisedUserId(allowed ? userId : null);
      });
    }
    return () => { active = false; };
  }, [includeAdmin, userId]);
  const showAdmin = includeAdmin && userId !== null && authorisedUserId === userId;
  return (
    <nav aria-label="Work with Shona" className="space-y-3">
      <h2 className="text-base font-semibold">Work with Shona</h2>
      <Button asChild variant="outline" className="h-12 w-full justify-start gap-3">
        <Link to="/fundi"><Scissors />Fundi / Tailor dashboard<ArrowRight className="ml-auto" /></Link>
      </Button>
      <Button asChild variant="outline" className="h-12 w-full justify-start gap-3">
        <Link to="/rider"><Bike />Boda boda / Rider dashboard<ArrowRight className="ml-auto" /></Link>
      </Button>
      {showAdmin && <Button asChild variant="outline" className="h-12 w-full justify-start gap-3">
        <Link to="/admin"><ShieldCheck />Admin Dashboard<ArrowRight className="ml-auto" /></Link>
      </Button>}
    </nav>
  );
}