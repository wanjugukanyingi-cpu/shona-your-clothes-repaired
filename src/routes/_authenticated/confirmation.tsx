import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { MobileFrame } from "@/components/MobileFrame";
import { CheckCircle2, Package } from "lucide-react";
import { readOrders } from "@/lib/cloud.functions";
import { getState, TAILORS, setState } from "@/lib/prototype-store";

export const Route = createFileRoute("/_authenticated/confirmation")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.orderId) throw redirect({ to: "/tailors" });
  },
  loader: async () => {
    const id = getState().orderId;
    const orders = await readOrders();
    return orders.find((order) => order.id === id) ?? null;
  },
  component: Confirmation,
  head: () => ({ meta: [{ title: "Booking confirmed — Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "Booking confirmed — Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

function Confirmation() {
  const order = Route.useLoaderData();
  const navigate = useNavigate();
  const s = getState();
  const tailor = s.selectedTailor;
  const pickupDate = s.pickupDate ? new Date(s.pickupDate) : null;

  const reset = () => {
    setState({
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
      submissionKey: null,
    });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-8">
        <div className="flex-1 flex flex-col items-center text-center animate-fade-in">
          <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center mb-6">
            <CheckCircle2 className="h-12 w-12 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Pickup request received</h1>
          <p className="mt-3 text-muted-foreground max-w-xs">
            Your request is saved. Your price, partner and schedule still need confirmation.
          </p>

          <div className="mt-6 w-full rounded-2xl bg-secondary px-6 py-4 text-center">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Order reference</div>
            <div className="text-2xl font-bold tracking-tight mt-1">{order?.reference ?? order?.id ?? "—"}</div>
          </div>

          <div className="mt-4 w-full rounded-2xl bg-card border border-border p-5 text-left" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="flex items-center gap-2 text-sm font-semibold mb-3">
              <Package className="h-4 w-4 text-primary" />
              Order summary
            </div>
            <SummaryRow label="Tailor" value={tailor?.name ?? "—"} />
            <SummaryRow label={s.garments.length > 1 ? "Garments" : "Service"} value={s.garments.map((g) => g.issue).join(", ") || "—"} />
            {pickupDate && (
              <SummaryRow
                label="Pickup"
                value={pickupDate.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
              />
            )}
            {s.timeSlot && (
              <SummaryRow label="Time slot" value={s.timeSlot.charAt(0).toUpperCase() + s.timeSlot.slice(1)} />
            )}
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <Button
            size="lg"
            className="w-full h-14 rounded-2xl text-base"
            onClick={() => { if(s.orderId) navigate({ to: "/orders/$orderId", params: { orderId: s.orderId } }); }}
          >
            Track Order
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="w-full h-14 rounded-2xl text-base"
            onClick={() => {
              reset();
              navigate({ to: "/tailors" });
            }}
          >
            Back to Home
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-right">{value}</span>
    </div>
  );
}
