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
  verified?: boolean;
  neighborhood?: string;
  available?: boolean;
  yearsExperience?: number;
  completedRepairs?: number;
  /** Real, tailor-approved business phone (E.164). Leave unset until confirmed. */
  phone?: string;
  /** Separately verified business WhatsApp number; never assume phone supports it. */
  whatsapp?: string;
};

export const GARMENT_TYPES = ["Shirt / Blouse", "Trouser", "Dress", "Skirt", "Suit jacket", "Coat", "Other"];
export const FABRIC_TYPES = ["Cotton", "Denim", "Wool", "Silk", "Polyester", "Kitenge", "Leather", "Not sure"];

export const TAILORS: Tailor[] = [
  { id: "1", name: "Kenyatta Market Tailors", rating: 4.7, distanceKm: 1.1, initials: "KM", lng: 36.8186, lat: -1.2967, verified: true, yearsExperience: 12, completedRepairs: 480 },
  { id: "2", name: "Biashara Street Tailoring", rating: 4.6, distanceKm: 0.6, initials: "BS", lng: 36.8252, lat: -1.2841, verified: true, yearsExperience: 8, completedRepairs: 312 },
  { id: "3", name: "Nairobi Bespoke Tailors", rating: 4.8, distanceKm: 0.9, initials: "NB", lng: 36.8210, lat: -1.2864, verified: true, yearsExperience: 15, completedRepairs: 690 },
  { id: "4", name: "Tom Mboya Stitchworks", rating: 4.5, distanceKm: 1.3, initials: "TM", lng: 36.8275, lat: -1.2855, verified: true, yearsExperience: 6, completedRepairs: 210 },
  { id: "5", name: "Moi Avenue Custom Tailors", rating: 4.6, distanceKm: 0.8, initials: "MA", lng: 36.8240, lat: -1.2832, verified: true, yearsExperience: 10, completedRepairs: 405 },
  { id: "6", name: "Kimathi Street Designs", rating: 4.4, distanceKm: 1.0, initials: "KS", lng: 36.8222, lat: -1.2849, verified: true, yearsExperience: 7, completedRepairs: 265 },
];

export type OrderStatus =
  | "pending"
  | "picked_up"
  | "in_repair"
  | "out_for_delivery"
  | "delivered"
  | "under_review"
  | "redo_approved"
  | "refund_approved"
  | "resolved";

export type ComplaintType =
  | "poor_finishing"
  | "incorrect_outcome"
  | "garment_damaged"
  | "wrong_fit"
  | "logistics_concern"
  | "other";

export const COMPLAINT_TYPES: { id: ComplaintType; label: string }[] = [
  { id: "poor_finishing", label: "Poor finishing quality" },
  { id: "incorrect_outcome", label: "Incorrect repair outcome" },
  { id: "garment_damaged", label: "Garment damaged" },
  { id: "wrong_fit", label: "Wrong fit result" },
  { id: "logistics_concern", label: "Pickup or delivery concern" },
  { id: "other", label: "Other" },
];

export type Complaint = {
  type: ComplaintType;
  description: string;
  imageDataUrls: string[];
  submittedAt: string;
};

export type Garment = {
  id: string;
  photoDataUrl: string;
  photoDataUrls?: string[];
  issue: string;
  location: string;
  notes: string;
  imagePaths?: string[];
  repairBrief?: import('./repair-brief').RepairBrief;
};

export type Order = {
  tailorName?: string;
  fundiStatus?: string;
  riderAssigned?: boolean;
  userId?: string;
  neighborhood?: string | null;
  serviceType?: string;
  pickupTime?: string;
  deliveryTime?: string;
  supportStatus?: 'under_review' | 'redo_approved' | 'refund_approved' | 'resolved';
  supportId?: string;
  id: string;
  tailorId: string;
  garments: Garment[];
  // Derived/back-compat fields:
  issues: string[];
  description: string;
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
  selectedTailor: Tailor | null;
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  pickupNeighborhood: string;
  pickupLat: number | null;
  pickupLng: number | null;
  serviceType: 'repair' | 'alteration';
  submissionKey: string | null;
  waitlistJoined: boolean;
  selectedTailorId: string | null;
  // Batch of garments to be picked up together:
  garments: Garment[];
  // Draft garment (the one currently being entered on /item):
  draftPhoto: string | null;
  draftIssue: string;
  draftLocation: string;
  draftNotes: string;
  pickupDate: string | null;
  deliveryDate: string | null;
  pickupTime: string | null; // "HH:MM" 24h preferred pickup time
  deliveryTime: string | null;
  timeSlot: string | null; // legacy, kept for compat
  orderId: string | null;
  orders: Order[];
};

const STORAGE_KEY = "shona.proto.v3";

const defaultState: State = {
  selectedTailor: null,
  customerName: '', customerPhone: '', pickupAddress: '', pickupNeighborhood: '', pickupLat: null, pickupLng: null,
  serviceType: 'repair',
  submissionKey: null,
  waitlistJoined: false,
  selectedTailorId: null,
  garments: [],
  draftPhoto: null,
  draftIssue: "",
  draftLocation: "",
  draftNotes: "",
  pickupDate: null,
  deliveryDate: null,
  pickupTime: null,
  deliveryTime: null,
  timeSlot: null,
  orderId: null,
  orders: [],
};

function load(): State {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    return { ...defaultState, ...JSON.parse(raw), orders: [], waitlistJoined: false };
  } catch {
    return defaultState;
  }
}

let state: State = load();
const listeners = new Set<Listener>();

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, orders: [], waitlistJoined: false }));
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
  "Hem adjustment",
  "Torn seam",
  "Zip repair",
  "Too loose",
  "Too tight",
  "Restyling",
  "Button replacement",
  "Other",
];

export const LOCATION_OPTIONS = [
  "Waist",
  "Sleeve",
  "Hem",
  "Shoulder",
  "Zip area",
  "Back",
  "Other",
];

export function priceForIssue(issue: string) {
  switch (issue) {
    case "Hem adjustment": return 300;
    case "Torn seam": return 350;
    case "Zip repair": return 450;
    case "Too loose": return 600;
    case "Too tight": return 600;
    case "Restyling": return 900;
    case "Button replacement": return 200;
    default: return 400;
  }
}

export function priceForGarments(garments: Garment[]) {
  return garments.reduce((sum, g) => sum + priceForIssue(g.issue), 0);
}

export function priceForIssues(issues: string[]) {
  if (!issues.length) return 0;
  return issues.reduce((sum, i) => sum + priceForIssue(i), 0);
}

export function deliveryFor(distanceKm: number) {
  // One pickup serves the whole batch — flat-ish fee.
  return Math.max(150, Math.round(distanceKm * 150));
}

export function clearDraftGarment() {
  setState({
    draftPhoto: null,
    draftIssue: "",
    draftLocation: "",
    draftNotes: "",
  });
}

export function commitDraftGarment(): Garment | null {
  if (!state.draftPhoto || !state.draftIssue) return null;
  const g: Garment = {
    id: "g-" + Math.random().toString(36).slice(2, 8),
    photoDataUrl: state.draftPhoto,
    issue: state.draftIssue,
    location: state.draftLocation,
    notes: state.draftNotes,
  };
  setState({
    garments: [...state.garments, g],
    draftPhoto: null,
    draftIssue: "",
    draftLocation: "",
    draftNotes: "",
  });
  return g;
}

export function removeGarment(id: string) {
  setState({ garments: state.garments.filter((g) => g.id !== id) });
}

export function commitOrder(): Order | null {
  // Submitted orders must be created by the authenticated Cloud transaction.
  return null;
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
  // Only refresh local read-through state after a successful Cloud submission.
  updateOrder(id, { complaint, supportStatus: "under_review" });
}
