import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { MobileFrame } from "@/components/MobileFrame";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package, ChevronRight } from "lucide-react";
import { readOrders } from "@/lib/cloud.functions";
import { TAILORS, type Order } from "@/lib/prototype-store";
import {useCallback} from 'react';
import {useProviderUpdates} from '@/hooks/use-provider-updates';
import {stageLabel} from '@/lib/order-workflow';

export const Route = createFileRoute("/_authenticated/orders/")({
  loader: () => readOrders(),
  component: OrdersList,
  head: () => ({ meta: [{ title: "My Orders — Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "My Orders — Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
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
  const orders = Route.useLoaderData();
  const router=useRouter(),refresh=useCallback(()=>{void router.invalidate();},[router]);
  useProviderUpdates(refresh);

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
                    {(o.tailorName??'Fundi').slice(0,2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{o.issues.join(", ")}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {o.reference ?? o.id} · {o.workflowStage?stageLabel(o.workflowStage):STATUS_LABEL[o.status]}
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
