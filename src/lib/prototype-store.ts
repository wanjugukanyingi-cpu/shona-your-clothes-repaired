// Tiny client-side store for prototype flow state.
// Persists to localStorage so orders & complaints survive a refresh.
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

export const TAILORS: Tailor[] = [
  { id: "1", name: "Kenyatta Market Tailors", rating: 4.7, distanceKm: 1.1, initials: "KM", lng: 36.8186, lat: -1.2967 },
  { id: "2", name: "Biashara Street Tailoring", rating: 4.6, distanceKm: 0.6, initials: "BS", lng: 36.8252, lat: -1.2841 },
  { id: "3", name: "Nairobi Bespoke Tailors", rating: 4.8, distanceKm: 0.9, initials: "NB", lng: 36.8210, lat: -1.2864 },
  { id: "4", name: "Tom Mboya Stitchworks", rating: 4.5, distanceKm: 1.3, initials: "TM", lng: 36.8275, lat: -1.2855 },
  { id: "5", name: "Moi Avenue Custom Tailors", rating: 4.6, distanceKm: 0.8, initials: "MA", lng: 36.8240, lat: -1.2832 },
  { id: "6", name: "Kimathi Street Designs", rating: 4.4, distanceKm: 1.0, initials: "KS", lng: 36.8222, lat: -1.2849 },
];

export type OrderStatus =
  | "pending"
  | "picked_up"
  | "in_repair"
  | "out_for_delivery"
  | "delivered"
  | "under_review";

export type ComplaintType = "poor_quality" | "wrong_repair" | "damaged_item";

export type Complaint = {
  type: ComplaintType;
  description: string;
  imageDataUrls: string[];
  submittedAt: string;
};

export type Measurements = {
  chest?: string;
  waist?: string;
  length?: string;
  sleeve?: string;
};

export type Order = {
  id: string;
  tailorId: string;
  issues: string[];
  description: string;
  measurements: Measurements;
  photoDataUrl: string | null;
  pickupDate: string | null;
  deliveryDate: string | null;
  timeSlot: string | null;
  repairCost: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  complaint?: Complaint;
};

export type State = {
  waitlistJoined: boolean;
  selectedTailorId: string | null;
  photoDataUrl: string | null;
  issues: string[];
  description: string;
  measurements: Measurements;
  pickupDate: string | null;
  deliveryDate: string | null;
  timeSlot: string | null;
  orderId: string | null;
  orders: Order[];
};

const STORAGE_KEY = "shona.proto.v2";

const defaultState: State = {
  waitlistJoined: false,
  selectedTailorId: null,
  photoDataUrl: null,
  issues: [],
  description: "",
  measurements: {},
  pickupDate: null,
  deliveryDate: null,
  timeSlot: null,
  orderId: null,
  orders: [],
};

function load(): State {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    return { ...defaultState, ...JSON.parse(raw) };
  } catch {
    return defaultState;
  }
}

let state: State = load();
const listeners = new Set<Listener>();

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota */
  }
}

export function getState() {
  return state;
}
export function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  persist();
  listeners.forEach((l) => l());
}
export function subscribe(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function generateOrderId() {
  return "SH-" + Math.floor(10000 + Math.random() * 90000);
}

export const ISSUE_OPTIONS = [
  "Zip repair",
  "Tear/hole",
  "Button replacement",
  "Seam stitching",
  "Minor resizing",
  "Hemming",
];

export function priceForIssue(issue: string) {
  switch (issue) {
    case "Zip repair": return 450;
    case "Tear/hole": return 350;
    case "Button replacement": return 200;
    case "Seam stitching": return 300;
    case "Minor resizing": return 600;
    case "Hemming": return 300;
    default: return 350;
  }
}

export function priceForIssues(issues: string[]) {
  if (!issues.length) return 0;
  return issues.reduce((sum, i) => sum + priceForIssue(i), 0);
}

export function deliveryFor(distanceKm: number) {
  return Math.max(150, Math.round(distanceKm * 150));
}

export function commitOrder(): Order | null {
  const tailor = TAILORS.find((t) => t.id === state.selectedTailorId);
  if (!tailor || state.issues.length === 0) return null;
  const repair = priceForIssues(state.issues);
  const delivery = deliveryFor(tailor.distanceKm);
  const id = generateOrderId();
  const order: Order = {
    id,
    tailorId: tailor.id,
    issues: state.issues,
    description: state.description,
    measurements: state.measurements,
    photoDataUrl: state.photoDataUrl,
    pickupDate: state.pickupDate,
    deliveryDate: state.deliveryDate,
    timeSlot: state.timeSlot,
    repairCost: repair,
    deliveryFee: delivery,
    total: repair + delivery,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  setState({ orders: [order, ...state.orders], orderId: id });
  return order;
}

export function getOrder(id: string) {
  return state.orders.find((o) => o.id === id);
}

export function updateOrder(id: string, patch: Partial<Order>) {
  setState({
    orders: state.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)),
  });
}

export function submitComplaint(id: string, complaint: Complaint) {
  updateOrder(id, { complaint, status: "under_review" });
}
