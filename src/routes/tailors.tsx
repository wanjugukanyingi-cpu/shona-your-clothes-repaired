import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { MobileFrame } from "@/components/MobileFrame";
import { Button } from "@/components/ui/button";
import { MapPin, Navigation, Package } from "lucide-react";
import { getState } from "@/lib/prototype-store";

export const Route = createFileRoute("/tailors")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    if (!getState().waitlistJoined) throw redirect({ to: "/landing" });
  },
  component: Tailors,
  head: () => ({ meta: [{ title: "Tailors Near You — Shona" }] }),
});

function Tailors() {
  const navigate = useNavigate();

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Tailors Near You</h1>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary"
          >
            <Package className="h-4 w-4" /> Orders
          </Link>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => navigate({ to: "/map-view", search: { nearest: undefined } })}
            aria-label="Tap to find tailors near you"
            className="group flex h-40 w-40 items-center justify-center rounded-full bg-primary/10 transition-transform active:scale-95 hover:bg-primary/15"
            style={{ boxShadow: "var(--shadow-soft)" }}
          >
            <MapPin className="h-20 w-20 text-primary" strokeWidth={1.75} />
          </button>
          <p className="text-base font-medium text-foreground">Tap to find tailors near you</p>
        </div>

        <Button
          onClick={() => navigate({ to: "/map-view", search: { nearest: 1 } })}
          className="h-14 w-full rounded-2xl text-base font-semibold"
        >
          <Navigation className="h-5 w-5" />
          Find Nearest Tailor
        </Button>
      </div>
    </MobileFrame>
  );
}
