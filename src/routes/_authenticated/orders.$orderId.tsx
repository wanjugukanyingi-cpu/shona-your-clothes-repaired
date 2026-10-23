import { createFileRoute, Link, useNavigate, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MobileFrame } from "@/components/MobileFrame";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle2, Circle, AlertTriangle, ShieldCheck, Star, MapPin } from "lucide-react";
import { getOrder, TAILORS, subscribe, updateOrder, type OrderStatus } from "@/lib/prototype-store";

export const Route = createFileRoute("/_authenticated/orders/$orderId")({
  component: OrderDetail,
  notFoundComponent: () => (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold">Order not found</h1>
        <Link to="/orders" className="mt-4 text-primary underline">View my orders</Link>
      </div>
    </MobileFrame>
  ),
  head: ({ params }) => ({ meta: [{ title: `Order ${params.orderId} — Shona` }] }),
  loader: ({ params }) => {
    const order = getOrder(params.orderId);
    if (!order) throw notFound();
    return { orderId: params.orderId };
  },
});

const TIMELINE: { id: OrderStatus; label: string }[] = [
  { id: "pending", label: "Pending pickup" },
  { id: "picked_up", label: "Picked up" },
  { id: "in_repair", label: "In repair" },
  { id: "out_for_delivery", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
];

function OrderDetail() {
  const { orderId } = Route.useParams();
  const navigate = useNavigate();
  const [, force] = useState(0);
  useEffect(() => subscribe(() => force((x) => x + 1)), []);
  const order = getOrder(orderId);
  if (!order) return null;

  const tailor = TAILORS.find((t) => t.id === order.tailorId);
  const isReview = order.status === "under_review";
  const currentIdx = TIMELINE.findIndex((s) => s.id === order.status);

  // Demo helper: advance order status
  const advance = () => {
    if (isReview) return;
    const next = TIMELINE[Math.min(currentIdx + 1, TIMELINE.length - 1)].id;
    updateOrder(orderId, { status: next });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <h1 className="text-2xl font-bold tracking-tight">Order {order.id}</h1>
        <p className="text-sm text-muted-foreground mt-1">{order.issues.join(", ")}</p>

        {isReview && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl bg-amber-100 text-amber-900 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <div className="font-semibold">Support request under review</div>
              <div className="opacity-80">We're carefully reviewing your request. You'll hear back within 24–48 hours.</div>
            </div>
          </div>
        )}

        {tailor && (
          <div className="mt-4 rounded-2xl bg-card border border-border p-4" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Tailor</div>
            <div className="mt-1 font-semibold">{tailor.name}</div>
            <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Star className="h-4 w-4 fill-primary text-primary" /> {tailor.rating.toFixed(1)}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {tailor.distanceKm} km
              </span>
            </div>
          </div>
        )}

        {!isReview && (
          <div className="mt-4 rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="text-sm font-semibold mb-3">Progress</div>
            <ol className="space-y-3">
              {TIMELINE.map((step, i) => {
                const done = i <= currentIdx;
                const active = i === currentIdx;
                return (
                  <li key={step.id} className="flex items-center gap-3">
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                    ) : (
                      <Circle className="h-5 w-5 text-muted-foreground/40" />
                    )}
                    <span className={`text-sm ${active ? "font-semibold" : done ? "text-foreground" : "text-muted-foreground"}`}>
                      {step.label}
                    </span>
                  </li>
                );
              })}
            </ol>
            {currentIdx < TIMELINE.length - 1 && (
              <button
                onClick={advance}
                className="mt-4 text-xs text-primary underline"
              >
                (demo) advance status
              </button>
            )}
          </div>
        )}

        <div className="mt-4 rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-card)" }}>
          <Row label="Repair cost" value={`KES ${order.repairCost}`} />
          <div className="my-2 h-px bg-border" />
          <Row label="Delivery fee" value={`KES ${order.deliveryFee}`} />
          <div className="my-2 h-px bg-border" />
          <Row label="Total" value={`KES ${order.total}`} bold />
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-primary/10 text-primary p-4 text-sm font-medium">
          <ShieldCheck className="h-5 w-5" />
          Covered by Shona Quality Guarantee
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-bottom-bar px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
          <Button
            variant={isReview ? "outline" : "default"}
            size="lg"
            disabled={isReview}
            onClick={() => navigate({ to: "/orders/$orderId/report", params: { orderId } })}
            className="w-full h-14 rounded-2xl text-base"
          >
            {isReview ? "Support request submitted" : "Request Support"}
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={bold ? "font-semibold" : "text-muted-foreground text-sm"}>{label}</span>
      <span className={bold ? "font-bold text-lg" : "font-medium text-sm text-right"}>{value}</span>
    </div>
  );
}
