import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback, useRef } from "react";
import { MobileFrame } from "@/components/MobileFrame";
import { TailorsMap } from "@/components/TailorsMap";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Star, ShieldCheck } from "lucide-react";
import { getState, setState, type Tailor } from "@/lib/prototype-store";

import {listFundis} from '@/lib/providers.functions';
import {distanceKm} from '@/lib/provider-rules';

export const Route = createFileRoute("/_authenticated/map-view")({
  validateSearch: (search: Record<string, unknown>) => ({
    nearest: search.nearest === 1 || search.nearest === "1" ? 1 : undefined,
  }),
  loader: () => listFundis(),
  component: MapView,
  head: () => ({ meta: [{ title: "Map View — Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "Map View — Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

function MapView() {
  const navigate = useNavigate();
  const { nearest } = Route.useSearch();
  const [userLocation, setUserLocation] = useState<{ lng: number; lat: number } | null>(null);
  const [tailors, setTailors] = useState<Tailor[]>(Route.useLoaderData());
  const [selectedId, setSelectedId] = useState<string | null>(getState().selectedTailorId);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const availableFundis = Route.useLoaderData();
  useEffect(() => {
    const apply = (lng: number, lat: number) => {
      setUserLocation({lng,lat});
      const ranked = availableFundis.map(t => ({...t,distanceKm: Math.round(distanceKm({lng,lat},t)*10)/10})).sort((a,b)=>a.distanceKm-b.distanceKm);
      setTailors(ranked);
      if(nearest && ranked[0]) setSelectedId(ranked[0].id);
    };
    navigator.geolocation?.getCurrentPosition(pos=>apply(pos.coords.longitude,pos.coords.latitude),()=>{}, {enableHighAccuracy:true,timeout:8000});
  }, [nearest,availableFundis]);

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
      selectedTailor: tailors.find(t=>t.id===id) ?? null,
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
          {!tailors.length && <div className="py-8 text-center"><p className="font-medium">No approved fundis yet.</p><p className="mt-2 text-sm text-muted-foreground">Shona is onboarding local fundis.</p><Button asChild variant="outline" className="mt-4"><Link to="/fundi">Join as a fundi</Link></Button></div>}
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
                      <span>{t.neighborhood}</span>
                      {userLocation && <span>{t.distanceKm} km away</span>}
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
