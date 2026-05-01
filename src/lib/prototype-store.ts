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

// Kenyan tailor names. Coords are defaults around Nairobi; map view re-anchors
// these around the user's actual location at runtime.
export const TAILORS: Tailor[] = [
  { id: "1", name: "Wanjiku Designs", rating: 4.9, distanceKm: 1.2, initials: "WD", lng: 36.8219, lat: -1.2921 },
  { id: "2", name: "Otieno Custom Tailors", rating: 4.8, distanceKm: 1.6, initials: "OC", lng: 36.8260, lat: -1.2950 },
  { id: "3", name: "Achieng Stitchworks", rating: 4.7, distanceKm: 2.3, initials: "AS", lng: 36.8170, lat: -1.2880 },
  { id: "4", name: "Kamau & Sons Tailoring", rating: 4.6, distanceKm: 3.1, initials: "KS", lng: 36.8300, lat: -1.2990 },
  { id: "5", name: "Njeri Bespoke", rating: 4.5, distanceKm: 3.8, initials: "NB", lng: 36.8100, lat: -1.3000 },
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
