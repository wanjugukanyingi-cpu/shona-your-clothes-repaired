import { createFileRoute, Link, notFound, Outlet, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, AlertTriangle, CheckCircle2, Circle, ShieldCheck, Star, MapPin } from "lucide-react";
import { MobileFrame } from "@/components/MobileFrame";
import { readOrders } from "@/lib/cloud.functions";
import { TAILORS, type OrderStatus } from "@/lib/prototype-store";
import {listHumanChats} from '@/lib/provider-chat.functions';
import {Button} from '@/components/ui/button';
import {useProviderUpdates} from '@/hooks/use-provider-updates';
import {useCallback} from 'react';
import {useRouter} from '@tanstack/react-router';

export const Route = createFileRoute("/_authenticated/orders/$orderId")({
  loader: async ({ params }) => {
    const orders = await readOrders();
    const order = orders.find((o) => o.id === params.orderId);
    if (!order) throw notFound();
    const {chats}=await listHumanChats();
    return { order,chats:chats.filter(c=>c.order_id===order.id) };
  },
  component: OrderDetail,
  notFoundComponent: () => (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold">Order not found</h1>
        <Link to="/orders" className="mt-4 text-primary underline">View my orders</Link>
      </div>
    </MobileFrame>
  ),
  head: ({ params, loaderData }) => ({ meta: [{ title: `Order ${loaderData?.order.reference ?? params.orderId} — Shona` }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: `Order ${loaderData?.order.reference ?? params.orderId} — Shona` }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

const TIMELINE: { id: OrderStatus; label: string }[] = [
  { id: "pending", label: "Pending pickup" },
  { id: "picked_up", label: "Picked up" },
  { id: "in_repair", label: "In repair" },
  { id: "out_for_delivery", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
];

function OrderDetail() {
  const { order,chats } = Route.useLoaderData();
  const router=useRouter(),refresh=useCallback(()=>{void router.invalidate();},[router]);useProviderUpdates(refresh);

  const tailor = TAILORS.find((t) => t.id === order.tailorId);
  const childActive = useRouterState({select: state => state.matches.some(m => m.routeId === '/_authenticated/orders/$orderId/report')});
  const isReview = order.supportStatus === "under_review";
  const currentIdx = TIMELINE.findIndex((s) => s.id === order.status);
  if (childActive) return <Outlet />;

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <h1 className="text-2xl font-bold tracking-tight">Order {order.reference ?? order.id}</h1>
        <p className="text-sm text-muted-foreground mt-1">{order.issues.join(", ")}</p>
        <p className="mt-2 text-sm text-muted-foreground">{order.tailorName} · {order.fundiStatus?.replaceAll('_',' ')}{!order.riderAssigned?' · Awaiting rider':''}</p>
        <section className="mt-5 space-y-2 border-y border-border py-4"><h2 className="font-semibold">Messages</h2>{!chats.length&&<p className="text-sm text-muted-foreground">Provider conversations appear here once connected.</p>}{chats.filter(c=>!c.closed_at).map(c=><Button asChild key={c.id} variant="outline" className="w-full"><Link to="/messages/$chatId" params={{chatId:c.id}}>{c.task_id?'Chat with your rider':'Chat with your fundi'}</Link></Button>)}</section>

        {isReview && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl bg-amber-100 text-amber-900 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <div className="font-semibold">Support request under review</div>
              <div className="opacity-80">Your request is saved. We'll update you here.</div>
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

        {(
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
          <Link
            to="/orders/$orderId/report"
            params={{ orderId: order.id }}
            className={`inline-flex items-center justify-center w-full h-14 rounded-2xl text-base font-medium ${
              isReview
                ? "border border-input bg-background text-foreground"
                : "bg-primary text-primary-foreground"
            }`}
          >
            {order.supportId ? "View support request" : "Request Support"}
          </Link>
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
