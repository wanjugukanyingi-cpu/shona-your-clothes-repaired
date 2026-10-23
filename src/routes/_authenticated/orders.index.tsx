import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MobileFrame } from "@/components/MobileFrame";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package, ChevronRight } from "lucide-react";
import { getState, subscribe, TAILORS, type Order } from "@/lib/prototype-store";

export const Route = createFileRoute("/_authenticated/orders/")({
  component: OrdersList,
  head: () => ({ meta: [{ title: "My Orders — Shona" }] }),
});

const STATUS_LABEL: Record<Order["status"], string> = {
  pending: "Pending pickup",
  picked_up: "Picked up",
  in_repair: "In repair",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  under_review: "Under review",
  redo_approved: "Redo approved",
  refund_approved: "Refund approved",
  resolved: "Resolved",
};

function OrdersList() {
  const navigate = useNavigate();
  const [, force] = useState(0);
  useEffect(() => subscribe(() => force((x) => x + 1)), []);
  const orders = getState().orders;

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-8">
        <Link to="/tailors" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">My Orders</h1>

        {orders.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="h-20 w-20 rounded-full bg-secondary flex items-center justify-center mb-4">
              <Package className="h-10 w-10 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">No orders yet.</p>
            <Button className="mt-6 rounded-2xl" onClick={() => navigate({ to: "/tailors" })}>
              Book a repair
            </Button>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {orders.map((o) => {
              const tailor = TAILORS.find((t) => t.id === o.tailorId);
              return (
                <Link
                  key={o.id}
                  to="/orders/$orderId"
                  params={{ orderId: o.id }}
                  className="flex items-center gap-4 p-4 rounded-2xl border border-border bg-card"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                    {tailor?.initials ?? "??"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{o.issues.join(", ")}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {o.id} · {STATUS_LABEL[o.status]}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">KES {o.total}</div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground inline" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </MobileFrame>
  );
}
