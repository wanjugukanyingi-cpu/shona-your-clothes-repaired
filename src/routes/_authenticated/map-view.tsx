import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback, useRef } from "react";
import { MobileFrame } from "@/components/MobileFrame";
import { TailorsMap } from "@/components/TailorsMap";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Star, ShieldCheck } from "lucide-react";
import { getState, setState, TAILORS, type Tailor } from "@/lib/prototype-store";

export const Route = createFileRoute("/_authenticated/map-view")({
  validateSearch: (search: Record<string, unknown>) => ({
    nearest: search.nearest === 1 || search.nearest === "1" ? 1 : undefined,
  }),
  component: MapView,
  head: () => ({ meta: [{ title: "Map View — Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "Map View — Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

function MapView() {
  const navigate = useNavigate();
  const { nearest } = Route.useSearch();
  const [userLocation, setUserLocation] = useState<{ lng: number; lat: number } | null>(null);
  const [tailors, setTailors] = useState<Tailor[]>(TAILORS);
  const [selectedId, setSelectedId] = useState<string | null>(getState().selectedTailorId);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Geolocation: re-anchor tailors around user, fallback to Nairobi CBD.
  useEffect(() => {
    const apply = (lng: number, lat: number) => {
      setUserLocation({ lng, lat });
      const anchored = TAILORS.map((t, i) => {
        const angle = (i / TAILORS.length) * Math.PI * 2;
        const r = 0.005 + i * 0.003;
        return { ...t, lng: lng + Math.cos(angle) * r, lat: lat + Math.sin(angle) * r };
      });
      setTailors(anchored);

      if (nearest) {
        let best = anchored[0];
        let bestD = Infinity;
        for (const t of anchored) {
          const dx = t.lng - lng;
          const dy = t.lat - lat;
          const d = dx * dx + dy * dy;
          if (d < bestD) {
            bestD = d;
            best = t;
          }
        }
        setSelectedId(best.id);
        setTimeout(() => {
          cardRefs.current[best.id]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }, 300);
      }
    };

    if (!navigator.geolocation) {
      apply(36.8219, -1.2864);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => apply(pos.coords.longitude, pos.coords.latitude),
      () => apply(36.8219, -1.2864),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [nearest]);

  const handleMarkerSelect = useCallback((id: string) => {
    setSelectedId(id);
    cardRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  const selectTailor = (id: string) => {
    const prev = getState();
    // Reset batch when switching tailor (single pickup per tailor).
    const reset = prev.selectedTailorId !== id;
    setState({
      selectedTailorId: id,
      ...(reset
        ? {
            garments: [],
            draftPhoto: null,
            draftIssue: "",
            draftLocation: "",
            draftNotes: "",
          }
        : {}),
    });
    navigate({ to: "/item" });
  };

  return (
    <MobileFrame>
      <div className="flex h-[100dvh] flex-col">
        {/* Header */}
        <div className="px-6 pt-12 pb-3">
          <Link to="/tailors" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Map View</h1>
        </div>

        {/* Map: ~60% */}
        <div className="relative flex-[6] min-h-0 bg-secondary">
          <TailorsMap
            tailors={tailors}
            userLocation={userLocation}
            selectedId={selectedId}
            onMarkerSelect={handleMarkerSelect}
          />
        </div>

        {/* List: ~40% */}
        <div className="flex-[4] min-h-0 overflow-y-auto bg-background px-5 py-4 space-y-3">
          {tailors.map((t) => {
            const active = selectedId === t.id;
            return (
              <div
                key={t.id}
                ref={(el) => {
                  cardRefs.current[t.id] = el;
                }}
                onClick={() => setSelectedId(t.id)}
                className={`rounded-2xl border p-4 transition-colors cursor-pointer ${
                  active ? "border-primary bg-primary/5" : "border-border bg-card"
                }`}
                style={{ boxShadow: "var(--shadow-soft)" }}
              >
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold shrink-0">
                    {t.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <div className="font-semibold truncate">{t.name}</div>
                      {t.verified && (
                        <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" aria-label="Verified" />
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-3 text-sm text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                        {t.rating.toFixed(1)}
                      </span>
                      <span>{t.distanceKm} km away</span>
                    </div>
                  </div>
                </div>
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    selectTailor(t.id);
                  }}
                  className="mt-3 w-full h-11 rounded-xl"
                >
                  Select Tailor
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </MobileFrame>
  );
}
