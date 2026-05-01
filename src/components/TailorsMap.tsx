import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { getMapboxToken } from "@/server/mapbox.functions";
import type { Tailor } from "@/lib/prototype-store";
import { Loader2, MapPin } from "lucide-react";

type Props = {
  tailors: Tailor[];
  onSelect: (id: string) => void;
};

export function TailorsMap({ tailors, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(true);

  // Fetch token from server
  useEffect(() => {
    getMapboxToken()
      .then((r) => {
        if (!r.token) setError("Map unavailable");
        else setToken(r.token);
      })
      .catch(() => setError("Map unavailable"));
  }, []);

  // Init map after token + container ready
  useEffect(() => {
    if (!token || !containerRef.current || mapRef.current) return;
    mapboxgl.accessToken = token;

    const initWith = (center: [number, number], zoom: number, isUser: boolean) => {
      const map = new mapboxgl.Map({
        container: containerRef.current!,
        style: "mapbox://styles/mapbox/streets-v12",
        center,
        zoom,
      });
      mapRef.current = map;

      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

      map.on("load", () => {
        // User pin
        if (isUser) {
          const el = document.createElement("div");
          el.style.cssText =
            "width:18px;height:18px;border-radius:9999px;background:hsl(var(--primary));box-shadow:0 0 0 4px hsl(var(--primary)/0.25);border:2px solid white;";
          new mapboxgl.Marker({ element: el }).setLngLat(center).addTo(map);
        }

        // Tailor pins
        tailors.forEach((t) => {
          const el = document.createElement("div");
          el.style.cssText =
            "width:34px;height:34px;border-radius:9999px;background:#E68A19;color:white;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.25);cursor:pointer;";
          el.textContent = t.initials;
          el.addEventListener("click", () => onSelect(t.id));

          const popup = new mapboxgl.Popup({ offset: 22, closeButton: false }).setHTML(
            `<div style="font-family:inherit;padding:2px 4px;">
               <div style="font-weight:600;font-size:13px;">${t.name}</div>
               <div style="font-size:11px;color:#666;">★ ${t.rating.toFixed(1)} · ${t.distanceKm} km</div>
             </div>`
          );

          new mapboxgl.Marker({ element: el }).setLngLat([t.lng, t.lat]).setPopup(popup).addTo(map);
        });

        // Fit to all pins
        const bounds = new mapboxgl.LngLatBounds();
        bounds.extend(center);
        tailors.forEach((t) => bounds.extend([t.lng, t.lat]));
        map.fitBounds(bounds, { padding: 50, maxZoom: 14, duration: 0 });
      });
    };

    if (!navigator.geolocation) {
      setLocating(false);
      initWith([36.8219, -1.2921], 12, false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const userLng = pos.coords.longitude;
        const userLat = pos.coords.latitude;
        // Re-anchor tailor positions around the user (small offsets) so it always feels local.
        tailors.forEach((t, i) => {
          const angle = (i / tailors.length) * Math.PI * 2;
          const r = 0.005 + i * 0.003;
          t.lng = userLng + Math.cos(angle) * r;
          t.lat = userLat + Math.sin(angle) * r;
        });
        initWith([userLng, userLat], 13.5, true);
      },
      () => {
        setLocating(false);
        initWith([36.8219, -1.2921], 12, false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [token, tailors, onSelect]);

  return (
    <div className="relative h-56 w-full overflow-hidden rounded-2xl bg-secondary" style={{ boxShadow: "var(--shadow-soft)" }}>
      {error ? (
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground gap-2">
          <MapPin className="h-4 w-4" /> {error}
        </div>
      ) : (
        <>
          <div ref={containerRef} className="h-full w-full" />
          {(!token || locating) && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-secondary/80 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {locating ? "Finding your location…" : "Loading map…"}
            </div>
          )}
        </>
      )}
    </div>
  );
}
