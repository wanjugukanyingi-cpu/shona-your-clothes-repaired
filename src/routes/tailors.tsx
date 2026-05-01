import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { MobileFrame } from "@/components/MobileFrame";
import { Button } from "@/components/ui/button";
import { MapPin, Navigation } from "lucide-react";
import { getState } from "@/lib/prototype-store";

export const Route = createFileRoute("/tailors")({
  beforeLoad: () => {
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
        <h1 className="text-3xl font-bold tracking-tight">Tailors Near You</h1>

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
          onClick={() => navigate({ to: "/map-view", search: { nearest: 1 } as never })}
          className="h-14 w-full rounded-2xl text-base font-semibold"
        >
          <Navigation className="h-5 w-5" />
          Find Nearest Tailor
        </Button>
      </div>
    </MobileFrame>
  );
}
