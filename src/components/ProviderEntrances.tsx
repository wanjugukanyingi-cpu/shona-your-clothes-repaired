import { Link } from "@tanstack/react-router";
import { Bike, Scissors, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminEntranceCard } from "@/components/AdminEntranceCard";

export function ProviderEntrances() {
  return (
    <nav aria-label="Work with Shona" className="space-y-3">
      <h2 className="text-base font-semibold">Work with Shona</h2>
      <Button asChild variant="outline" className="h-12 w-full justify-start gap-3">
        <Link to="/fundi"><Scissors />Fundi / Tailor dashboard<ArrowRight className="ml-auto" /></Link>
      </Button>
      <Button asChild variant="outline" className="h-12 w-full justify-start gap-3">
        <Link to="/rider"><Bike />Boda boda / Rider dashboard<ArrowRight className="ml-auto" /></Link>
      </Button>
      <AdminEntranceCard />
    </nav>
  );
}
