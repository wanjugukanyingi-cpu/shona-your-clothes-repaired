import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { MobileFrame } from "@/components/MobileFrame";
import { Star, MapPin, ChevronRight } from "lucide-react";
import { getState, setState, TAILORS } from "@/lib/prototype-store";
import { TailorsMap } from "@/components/TailorsMap";

export const Route = createFileRoute("/tailors")({
  beforeLoad: () => {
    if (!getState().waitlistJoined) throw redirect({ to: "/landing" });
  },
  component: Tailors,
  head: () => ({ meta: [{ title: "Tailors near you — Shona" }] }),
});

function Tailors() {
  const navigate = useNavigate();
  const select = (id: string) => {
    setState({ selectedTailorId: id });
    navigate({ to: "/item" });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-8">
        <h1 className="text-3xl font-bold tracking-tight">Tailors near you</h1>
        <p className="mt-1 text-muted-foreground">Tap a pin or a card to start your repair.</p>

        <div className="mt-5">
          <TailorsMap tailors={TAILORS} onSelect={select} />
        </div>

        <div className="mt-5 space-y-3">
          {TAILORS.map((t) => (
            <button
              key={t.id}
              onClick={() => select(t.id)}
              className="w-full flex items-center gap-4 rounded-2xl bg-secondary p-4 text-left transition-transform active:scale-[0.99] hover:bg-secondary/80"
              style={{ boxShadow: "var(--shadow-soft)" }}
            >
              <div className="h-14 w-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                {t.initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{t.name}</div>
                <div className="mt-0.5 flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-primary text-primary" /> {t.rating.toFixed(1)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {t.distanceKm} km away
                  </span>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          ))}
        </div>
      </div>
    </MobileFrame>
  );
}
