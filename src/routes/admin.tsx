import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { isStaff, readOrders } from "@/lib/cloud.functions";
import { TAILORS, type Order, type ComplaintType } from "@/lib/prototype-store";
import {
  ArrowLeft,
  Package,
  MapPin,
  Scissors,
  Users,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {SupportQueue} from "@/components/SupportQueue";
import {readSupportCases} from "@/lib/support.functions";
import {ProviderReviews} from '@/components/ProviderReviews';

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async () => {
    const staff = await isStaff().catch(() => false);
    if (!staff) throw redirect({ to: "/auth" });
  },
  loader: async () => {const [orders,support]=await Promise.all([readOrders({data:{staff:true}}),readSupportCases({data:{staff:true}})]);return {orders,support};},
  component: AdminDashboard,
  head: () => ({
    meta: [
      { title: "Operations — Shona Internal" }, { name: "description", content: "Shona clothing repair, alterations and local tailor pickups in Nairobi." }, { property: "og:title", content: "Operations — Shona Internal" }, { property: "og:description", content: "Shona clothing repair, alterations and local tailor pickups in Nairobi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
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

const CONCERN_LABEL: Record<ComplaintType, string> = {
  poor_finishing: "Poor finishing quality",
  incorrect_outcome: "Incorrect repair outcome",
  garment_damaged: "Garment damaged",
  wrong_fit: "Wrong fit result",
  logistics_concern: "Pickup or delivery concern",
  other: "Other",
};

type Tab = "orders" | "locations" | "repairs" | "tailors" | "business" | "providers";

function AdminDashboard() {
  const {orders,support}=Route.useLoaderData();
  const [tab,setTab]=useState<Tab>("providers");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-6 py-5 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Shona · Internal</div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">Operations Dashboard</h1>
          </div>
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Customer app
          </Link>
        </div>
        <nav className="mx-auto max-w-6xl px-6 flex gap-1 overflow-x-auto">
          <TabBtn icon={Users} label="Fundi & rider applications" active={tab === "providers"} onClick={() => setTab("providers")} />
          <TabBtn icon={Package} label="Orders" active={tab === "orders"} onClick={() => setTab("orders")} />
          <TabBtn icon={MapPin} label="Locations" active={tab === "locations"} onClick={() => setTab("locations")} />
          <TabBtn icon={Scissors} label="Repairs" active={tab === "repairs"} onClick={() => setTab("repairs")} />
          <TabBtn icon={Users} label="Tailors" active={tab === "tailors"} onClick={() => setTab("tailors")} />
          <TabBtn icon={TrendingUp} label="Business" active={tab === "business"} onClick={() => setTab("business")} />
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {tab === "orders" && (
          <div className="space-y-6">
            <OrdersTab orders={orders} />
            <SupportQueue data={support} orders={orders}/>
          </div>
        )}
        {tab === "locations" && <LocationsTab orders={orders} />}
        {tab === "repairs" && <RepairsTab orders={orders} />}
        {tab === "tailors" && <TailorsTab orders={orders} />}
        {tab === "business" && <BusinessTab orders={orders} />}
        {tab === 'providers' && <ProviderReviews/>}
      </main>
    </div>
  );
}

function TabBtn({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: typeof Package;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button variant="ghost"
      onClick={onClick}
      className={`h-auto shrink-0 rounded-none inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
        active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Button>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-bold tracking-tight">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

function Empty({ msg }: { msg: string }) {
  return <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{msg}</div>;
}

function OrdersTab({ orders }: { orders: Order[] }) {
  const counts = useMemo(() => {
    const acc: Record<string, number> = {};
    orders.forEach((o) => (acc[o.status] = (acc[o.status] || 0) + 1));
    return acc;
  }, [orders]);

  const supportRequests = orders.filter((o) => !!o.complaint).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total orders" value={orders.length} />
        <StatCard label="Pending pickup" value={counts.pending || 0} />
        <StatCard label="In repair" value={counts.in_repair || 0} />
        <StatCard label="Support requests" value={supportRequests} />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3 border-b border-border text-sm font-semibold">Order management</div>
        {orders.length === 0 ? (
          <div className="p-8"><Empty msg="No orders yet." /></div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-5 py-2 font-medium">Order ID</th>
                <th className="text-left px-5 py-2 font-medium">Tailor</th>
                <th className="text-left px-5 py-2 font-medium">Repair</th>
                <th className="text-left px-5 py-2 font-medium">Status</th>
                <th className="text-left px-5 py-2 font-medium">Support</th>
                <th className="text-right px-5 py-2 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const tailor = TAILORS.find((t) => t.id === o.tailorId);
                return (
                  <tr key={o.id} className="border-t border-border">
                    <td className="px-5 py-3 font-mono text-xs">{o.id}</td>
                    <td className="px-5 py-3">{tailor?.name ?? "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.issues.join(", ")}</td>
                    <td className="px-5 py-3">{STATUS_LABEL[o.status]}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.complaint ? "Yes" : "—"}</td>
                    <td className="px-5 py-3 text-right font-medium">KES {o.total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function LocationsTab({ orders }: { orders: Order[] }) {
  // Group by tailor location proxy (use tailor name as neighborhood signal in this prototype).
  const buckets = useMemo(() => {
    const map = new Map<string, number>();
    orders.forEach((o) => {
      const t = TAILORS.find((x) => x.id === o.tailorId);
      const name = t?.name.split(" ")[0] ?? "Unknown";
      map.set(name, (map.get(name) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [orders]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <StatCard label="Active neighborhoods" value={buckets.length} />
        <StatCard label="Repeat areas" value={buckets.filter(([, n]) => n > 1).length} />
        <StatCard label="Total pickups" value={orders.length} />
      </div>
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="text-sm font-semibold mb-4">Pickup density by neighborhood</div>
        {buckets.length === 0 ? <Empty msg="No location data yet." /> : (
          <div className="space-y-3">
            {buckets.map(([name, n]) => {
              const max = buckets[0][1];
              const pct = (n / max) * 100;
              return (
                <div key={name}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span>{name}</span>
                    <span className="text-muted-foreground">{n} pickup{n !== 1 ? "s" : ""}</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function RepairsTab({ orders }: { orders: Order[] }) {
  const issueCounts = useMemo(() => {
    const map = new Map<string, number>();
    orders.forEach((o) => o.issues.forEach((i) => map.set(i, (map.get(i) || 0) + 1)));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [orders]);

  const complaintByType = useMemo(() => {
    const map = new Map<string, { total: number; complaints: number }>();
    orders.forEach((o) => {
      o.issues.forEach((i) => {
        const cur = map.get(i) || { total: 0, complaints: 0 };
        cur.total += 1;
        if (o.complaint) cur.complaints += 1;
        map.set(i, cur);
      });
    });
    return Array.from(map.entries()).sort((a, b) => b[1].complaints - a[1].complaints);
  }, [orders]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="text-sm font-semibold mb-4">Most common repairs</div>
        {issueCounts.length === 0 ? <Empty msg="No repair data yet." /> : (
          <ul className="divide-y divide-border">
            {issueCounts.map(([issue, n]) => (
              <li key={issue} className="flex items-center justify-between py-2 text-sm">
                <span>{issue}</span>
                <span className="text-muted-foreground">{n}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="text-sm font-semibold mb-4">Complaint frequency by repair type</div>
        {complaintByType.length === 0 ? <Empty msg="No complaints yet." /> : (
          <ul className="divide-y divide-border">
            {complaintByType.map(([issue, v]) => (
              <li key={issue} className="flex items-center justify-between py-2 text-sm">
                <span>{issue}</span>
                <span className="text-muted-foreground">{v.complaints} / {v.total}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function TailorsTab({ orders }: { orders: Order[] }) {
  const rows = useMemo(() => {
    return TAILORS.map((t) => {
      const my = orders.filter((o) => o.tailorId === t.id);
      const complaints = my.filter((o) => !!o.complaint).length;
      const redos = my.filter((o) => o.supportStatus === "redo_approved").length;
      const refunds = my.filter((o) => o.supportStatus === "refund_approved").length;
      return {
        tailor: t,
        orders: my.length,
        complaints,
        redos,
        refunds,
        complaintRate: my.length ? Math.round((complaints / my.length) * 100) : 0,
      };
    }).sort((a, b) => b.orders - a.orders);
  }, [orders]);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="px-5 py-3 border-b border-border text-sm font-semibold">Tailor performance</div>
      <table className="w-full text-sm">
        <thead className="bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="text-left px-5 py-2 font-medium">Tailor</th>
            <th className="text-right px-5 py-2 font-medium">Orders</th>
            <th className="text-right px-5 py-2 font-medium">Complaints</th>
            <th className="text-right px-5 py-2 font-medium">Redos</th>
            <th className="text-right px-5 py-2 font-medium">Refunds</th>
            <th className="text-right px-5 py-2 font-medium">Complaint rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.tailor.id} className="border-t border-border">
              <td className="px-5 py-3">{r.tailor.name}</td>
              <td className="px-5 py-3 text-right">{r.orders}</td>
              <td className="px-5 py-3 text-right">{r.complaints}</td>
              <td className="px-5 py-3 text-right">{r.redos}</td>
              <td className="px-5 py-3 text-right">{r.refunds}</td>
              <td className="px-5 py-3 text-right">{r.complaintRate}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BusinessTab({ orders }: { orders: Order[] }) {
  const totalRevenue = orders.reduce((s, o) => s + o.total, 0);
  const aov = orders.length ? Math.round(totalRevenue / orders.length) : 0;
  const multiItem = orders.filter((o) => o.garments.length > 1).length;
  const supportFreq = orders.filter((o) => !!o.complaint).length;
  const avgGarments = orders.length
    ? (orders.reduce((s, o) => s + o.garments.length, 0) / orders.length).toFixed(1)
    : "0.0";

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      <StatCard label="Total revenue" value={`KES ${totalRevenue}`} />
      <StatCard label="Average order value" value={`KES ${aov}`} />
      <StatCard label="Avg. garments / order" value={avgGarments} />
      <StatCard label="Multi-item pickups" value={multiItem} hint="Batched orders" />
      <StatCard label="Support requests" value={supportFreq} />
      <StatCard label="Total orders" value={orders.length} />
    </div>
  );
}
