// Tiny client-side store for prototype flow state
type Listener = () => void;

export type Tailor = {
  id: string;
  name: string;
  rating: number;
  distanceKm: number;
  initials: string;
  lng: number;
  lat: number;
};

// Popular tailors around Nairobi CBD (based on public Google listings).
// Coordinates are real CBD locations; map view re-anchors them around the
// user's actual location at runtime when geolocation is available.
export const TAILORS: Tailor[] = [
  { id: "1", name: "Kenyatta Market Tailors", rating: 4.7, distanceKm: 1.1, initials: "KM", lng: 36.8186, lat: -1.2967 },
  { id: "2", name: "Biashara Street Tailoring", rating: 4.6, distanceKm: 0.6, initials: "BS", lng: 36.8252, lat: -1.2841 },
  { id: "3", name: "Nairobi Bespoke Tailors", rating: 4.8, distanceKm: 0.9, initials: "NB", lng: 36.8210, lat: -1.2864 },
  { id: "4", name: "Tom Mboya Stitchworks", rating: 4.5, distanceKm: 1.3, initials: "TM", lng: 36.8275, lat: -1.2855 },
  { id: "5", name: "Moi Avenue Custom Tailors", rating: 4.6, distanceKm: 0.8, initials: "MA", lng: 36.8240, lat: -1.2832 },
  { id: "6", name: "Kimathi Street Designs", rating: 4.4, distanceKm: 1.0, initials: "KS", lng: 36.8222, lat: -1.2849 },
];

export type State = {
  waitlistJoined: boolean;
  selectedTailorId: string | null;
  photoDataUrl: string | null;
  issue: string | null;
  description: string;
  date: string | null;
  timeSlot: string | null;
  orderId: string | null;
};

let state: State = {
  waitlistJoined: false,
  selectedTailorId: null,
  photoDataUrl: null,
  issue: null,
  description: "",
  date: null,
  timeSlot: null,
  orderId: null,
};

const listeners = new Set<Listener>();

export function getState() {
  return state;
}
export function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export function subscribe(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function generateOrderId() {
  return "SH-" + Math.floor(10000 + Math.random() * 90000);
}
