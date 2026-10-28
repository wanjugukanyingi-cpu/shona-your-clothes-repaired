import { useEffect, useRef, useState } from "react";
import type { Tailor } from "@/lib/prototype-store";

type Props = {
  tailors: Tailor[];
  userLocation: { lng: number; lat: number } | null;
  selectedId: string | null;
  onMarkerSelect: (id: string) => void;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type G = any;
declare global {
  interface Window {
    google?: G;
    __shonaMapsReady?: () => void;
  }
}

let loader: Promise<void> | null = null;
function loadGoogleMaps(): Promise<void> {
  if (window.google?.maps?.Map) return Promise.resolve();
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    const key = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"];
    const channel = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"];
    window.__shonaMapsReady = () => resolve();
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${key}&loading=async&callback=__shonaMapsReady&channel=${channel}`;
    s.async = true;
    s.onerror = () => {
      loader = null;
      reject(new Error("Google Maps failed to load"));
    };
    document.head.appendChild(s);
  });
  return loader;
}

export function TailorsMap({ tailors, userLocation, selectedId, onMarkerSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<G>(null);
  const markersRef = useRef<Record<string, G>>({});
  const userMarkerRef = useRef<G>(null);
  const infoRef = useRef<G>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps()
      .then(() => {
        if (cancelled || !containerRef.current || mapRef.current) return;
        const g = window.google;
        mapRef.current = new g.maps.Map(containerRef.current, {
          center: { lat: -1.2921, lng: 36.8219 },
          zoom: 13,
          clickableIcons: false,
          disableDefaultUI: true,
          zoomControl: true,
          styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }],
        });
        infoRef.current = new g.maps.InfoWindow();
        setReady(true);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const g = window.google;
    Object.values(markersRef.current).forEach((m) => m.setMap(null));
    markersRef.current = {};
    userMarkerRef.current?.setMap(null);
    const bounds = new g.maps.LatLngBounds();
    let count = 0;
    if (userLocation) {
      userMarkerRef.current = new g.maps.Marker({
        map,
        position: userLocation,
        title: "You",
        icon: { path: g.maps.SymbolPath.CIRCLE, scale: 8, fillColor: "#1d4ed8", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 3 },
      });
      bounds.extend(userLocation);
      count++;
    }
    tailors.forEach((t) => {
      const marker = new g.maps.Marker({ map, position: { lat: t.lat, lng: t.lng }, title: t.name });
      marker.addListener("click", () => onMarkerSelect(t.id));
      markersRef.current[t.id] = marker;
      bounds.extend({ lat: t.lat, lng: t.lng });
      count++;
    });
    if (count > 1) map.fitBounds(bounds, 40);
    else if (count === 1) map.setCenter(bounds.getCenter());
  }, [ready, tailors, userLocation, onMarkerSelect]);

  useEffect(() => {
    if (!ready || !selectedId) return;
    const marker = markersRef.current[selectedId];
    const t = tailors.find((x) => x.id === selectedId);
    if (!marker || !t || !infoRef.current) return;
    const el = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = t.name;
    const sub = document.createElement("div");
    sub.style.fontSize = "11px";
    sub.textContent = `${t.neighborhood}${userLocation ? ` · ${t.distanceKm} km` : ""}`;
    el.append(name, sub);
    infoRef.current.setContent(el);
    infoRef.current.open({ map: mapRef.current, anchor: marker });
  }, [ready, selectedId, tailors, userLocation]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted-foreground">
          The map could not load. You can still pick a tailor below.
        </div>
      )}
    </div>
  );
}
