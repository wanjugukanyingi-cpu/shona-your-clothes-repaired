import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Tailor } from "@/lib/prototype-store";

type Props = {
  tailors: Tailor[];
  userLocation: { lng: number; lat: number } | null;
  selectedId: string | null;
  onMarkerSelect: (id: string) => void;
};

const tailorIcon = (highlight: boolean) =>
  L.divIcon({
    className: "",
    html: `<div style="
      width:${highlight ? 40 : 32}px;height:${highlight ? 40 : 32}px;
      border-radius:9999px;background:#E68A19;color:white;
      display:flex;align-items:center;justify-content:center;
      font-weight:700;font-size:12px;border:3px solid white;
      box-shadow:0 2px 8px rgba(0,0,0,0.3);
      transform:translate(-50%,-50%);
      ${highlight ? "outline:3px solid #E68A19;outline-offset:2px;" : ""}
    ">📍</div>`,
    iconSize: [0, 0],
  });

const userIcon = L.divIcon({
  className: "",
  html: `<div style="
    width:16px;height:16px;border-radius:9999px;background:#1d4ed8;
    border:3px solid white;box-shadow:0 0 0 4px rgba(29,78,216,0.25);
    transform:translate(-50%,-50%);
  "></div>`,
  iconSize: [0, 0],
});

export function TailorsMap({ tailors, userLocation, selectedId, onMarkerSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});

  // Init map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const center: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : [-1.2921, 36.8219]; // Nairobi default

    const map = L.map(containerRef.current, {
      center,
      zoom: 13,
      zoomControl: true,
      attributionControl: true,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
    };
  }, []);

  // Add/refresh markers when data changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear existing
    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    const bounds = L.latLngBounds([]);

    if (userLocation) {
      L.marker([userLocation.lat, userLocation.lng], { icon: userIcon }).addTo(map);
      bounds.extend([userLocation.lat, userLocation.lng]);
    }

    tailors.forEach((t) => {
      const marker = L.marker([t.lat, t.lng], {
        icon: tailorIcon(selectedId === t.id),
      })
        .addTo(map)
        .bindPopup(
          `<div style="font-family:inherit;">
             <div style="font-weight:600;font-size:13px;">${t.name}</div>
             <div style="font-size:11px;color:#666;">★ ${t.rating.toFixed(1)} · ${t.distanceKm} km</div>
           </div>`
        )
        .on("click", () => onMarkerSelect(t.id));
      markersRef.current[t.id] = marker;
      bounds.extend([t.lat, t.lng]);
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [tailors, userLocation, onMarkerSelect]);

  // Update icons on selection change
  useEffect(() => {
    Object.entries(markersRef.current).forEach(([id, marker]) => {
      marker.setIcon(tailorIcon(selectedId === id));
      if (selectedId === id) marker.openPopup();
    });
  }, [selectedId]);

  return <div ref={containerRef} className="h-full w-full" />;
}
