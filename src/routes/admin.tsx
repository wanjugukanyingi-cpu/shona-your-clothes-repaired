import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useMemo, useState } from "react";
import { isStaff, readOrders } from "@/lib/cloud.functions";
import { checkStaffAccess } from "@/lib/admin-entrance";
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
import {listAdminCustomers,listOrderImpact,saveOrderImpact} from '@/lib/admin.functions';
import {computeImpact} from '@/lib/impact';
import {useProviderUpdates} from '@/hooks/use-provider-updates';
import {supabase} from '@/integrations/supabase/client';
import {Input} from '@/components/ui/input';
import {Bike, Leaf, LogOut, UserRound} from 'lucide-react';
import {loadOperationsOverview} from '@/lib/order-operations.functions';
import {OrderOperationsPanel} from '@/components/OrderOperationsPanel';
import {stageLabel, type OrderOperations} from '@/lib/order-workflow';

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async () => {
    const access = await checkStaffAccess(isStaff);
    if (access !== "staff") throw redirect({ to: "/admin-login" });
  },
  loader: async () => {const [orders,support,customers,impact,operations]=await Promise.all([readOrders({data:{staff:true}}),readSupportCases({data:{staff:true}}),listAdminCustomers(),listOrderImpact(),loadOperationsOverview()]);return {orders,support,customers,impact,operations};},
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

type Tab = "customers" | "fundis" | "riders" | "orders" | "impact" | "locations" | "repairs" | "tailors";

function AdminDashboard() {
  const {orders,support,customers,impact,operations}=Route.useLoaderData();
  const [tab,setTab]=useState<Tab>("orders");
  const router=useRouter();
  const refresh=useCallback(()=>{void router.invalidate();},[router]);
  // Live updates: orders, delivery tasks and provider alerts refresh the dashboard as they change.
  useProviderUpdates(refresh);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-6 py-5 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Shona · Internal</div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">Operations Dashboard</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-primary" />Live</span>
            <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Customer app</Link>
            <Button variant="outline" size="sm" onClick={async()=>{await supabase.auth.signOut();await router.navigate({to:"/admin-login"});}}><LogOut className="h-4 w-4" /> Sign out</Button>
          </div>
        </div>
        <nav className="mx-auto max-w-6xl px-6 flex gap-1 overflow-x-auto">
          <TabBtn icon={Package} label="Orders & operations" active={tab === "orders"} onClick={() => setTab("orders")} />
          <TabBtn icon={UserRound} label="Customers" active={tab === "customers"} onClick={() => setTab("customers")} />
          <TabBtn icon={Scissors} label="Fundis" active={tab === "fundis"} onClick={() => setTab("fundis")} />
          <TabBtn icon={Bike} label="Boda boda" active={tab === "riders"} onClick={() => setTab("riders")} />
          <TabBtn icon={Leaf} label="Impact & value" active={tab === "impact"} onClick={() => setTab("impact")} />
          <TabBtn icon={MapPin} label="Locations" active={tab === "locations"} onClick={() => setTab("locations")} />
          <TabBtn icon={Scissors} label="Repairs" active={tab === "repairs"} onClick={() => setTab("repairs")} />
          <TabBtn icon={TrendingUp} label="Tailor performance" active={tab === "tailors"} onClick={() => setTab("tailors")} />
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {tab === "orders" && (
          <div className="space-y-6">
            <OperationsOverview data={operations}/>
            <OrdersTab orders={orders} />
            <SupportQueue data={support} orders={orders}/>
          </div>
        )}
        {tab === "locations" && <LocationsTab orders={orders} />}
        {tab === "repairs" && <RepairsTab orders={orders} />}
        {tab === "tailors" && <TailorsTab orders={orders} />}
        {tab === "customers" && <CustomersTab customers={customers} />}
        {tab === "fundis" && <ProviderReviews kind="tailor" />}
        {tab === "riders" && <ProviderReviews kind="delivery" />}
        {tab === "impact" && <ImpactTab orders={orders} impact={impact} onSaved={refresh} />}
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
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-5 py-2 font-medium">Order reference</th>
                <th className="text-left px-5 py-2 font-medium">Tailor</th>
                <th className="text-left px-5 py-2 font-medium">Repair</th>
                <th className="text-left px-5 py-2 font-medium">Pickup</th>
                <th className="text-left px-5 py-2 font-medium">Status</th>
                <th className="text-left px-5 py-2 font-medium">Fundi progress</th>
                <th className="text-left px-5 py-2 font-medium">Rider</th>
                <th className="text-left px-5 py-2 font-medium">Support</th>
                <th className="text-right px-5 py-2 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const tailor = TAILORS.find((t) => t.id === o.tailorId);
                return (
                  <tr key={o.id} className="border-t border-border">
                    <td className="px-5 py-3 font-mono text-xs">{o.reference ?? o.id}</td>
                    <td className="px-5 py-3">{o.tailorName ?? tailor?.name ?? "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.issues.join(", ")}</td>
                    <td className="px-5 py-3 text-muted-foreground whitespace-nowrap">{o.pickupDate ? new Date(o.pickupDate).toLocaleDateString() : "—"} · {o.pickupTime}</td>
                    <td className="px-5 py-3">{STATUS_LABEL[o.status] ?? o.status}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.fundiStatus ?? "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.riderAssigned ? "Assigned" : "Not yet"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.complaint ? "Yes" : "—"}</td>
                    <td className="px-5 py-3 text-right font-medium">KES {o.total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}

function OperationsOverview({data}:{data:OrderOperations[]}) {
  const [filter,setFilter]=useState('active');
  const rows=data.filter(o=>filter==='all'||filter==='issues'&&o.issues.some(i=>i.state==='open')||filter==='active'&&o.order.stage!=='completed');
  return <section className="space-y-4" aria-label="Connected order operations">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Connected order operations</h2><div className="flex flex-wrap gap-1">{['active','issues','all'].map(f=><Button key={f} size="sm" variant={filter===f?'default':'outline'} onClick={()=>setFilter(f)}>{f==='active'?'Active orders':f==='issues'?'Unresolved issues':'All orders'}</Button>)}</div></div>
    {!rows.length&&<p className="text-sm text-muted-foreground">No orders in this view.</p>}
    <div className="divide-y divide-border">{rows.map(o=><details key={o.order.id} className="py-4"><summary className="cursor-pointer"><span className="font-semibold">Order {o.order.reference}</span><span className="ml-3 text-sm text-muted-foreground">{stageLabel(o.order.stage)}</span>{o.issues.some(i=>i.state==='open')&&<span className="ml-3 text-sm text-destructive">Open issue</span>}<span className="mt-1 block text-xs text-muted-foreground">Fundi: {o.contacts.find(p=>p.kind==='tailor')?.name??'Not assigned'} · Pickup rider: {o.tasks.find(t=>t.leg==='pickup')?.rider_name??'Not assigned'} · Return rider: {o.tasks.find(t=>t.leg==='return')?.rider_name??'Not assigned'}</span></summary><div className="mt-4"><OrderOperationsPanel data={o} role="staff"/></div></details>)}</div>
  </section>;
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

type Customers = Awaited<ReturnType<typeof listAdminCustomers>>;
function CustomersTab({ customers }: { customers: Customers }) {
  const [q, setQ] = useState("");
  const onlyCustomers = customers.filter((c) => c.account_type === "customer");
  const monthAgo = Date.now() - 30 * 864e5;
  const rows = customers.filter((c) => !q || (c.email ?? "").toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total sign-ups" value={customers.length} hint="All accounts" />
        <StatCard label="Customers" value={onlyCustomers.length} />
        <StatCard label="New in last 30 days" value={customers.filter((c) => new Date(c.created_at).getTime() > monthAgo).length} />
        <StatCard label="Customers with orders" value={onlyCustomers.filter((c) => c.orders > 0).length} />
      </div>
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-semibold">Accounts</span>
          <Input placeholder="Search by email" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 max-w-xs" />
        </div>
        {rows.length === 0 ? <div className="p-8"><Empty msg="No accounts found." /></div> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground"><tr>
              <th className="text-left px-5 py-2 font-medium">Email</th><th className="text-left px-5 py-2 font-medium">Type</th>
              <th className="text-left px-5 py-2 font-medium">Signed up</th><th className="text-left px-5 py-2 font-medium">Last active</th>
              <th className="text-left px-5 py-2 font-medium">Verified</th><th className="text-right px-5 py-2 font-medium">Orders</th>
              <th className="text-right px-5 py-2 font-medium">Spend</th></tr></thead>
            <tbody>{rows.map((c) => (
              <tr key={c.id} className="border-t border-border">
                <td className="px-5 py-3">{c.email}<div className="text-xs text-muted-foreground">via {c.provider}</div></td>
                <td className="px-5 py-3 capitalize">{c.account_type}</td>
                <td className="px-5 py-3 text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</td>
                <td className="px-5 py-3 text-muted-foreground">{c.last_sign_in_at ? new Date(c.last_sign_in_at).toLocaleDateString() : "Never"}</td>
                <td className="px-5 py-3">{c.confirmed ? "Yes" : "No"}</td>
                <td className="px-5 py-3 text-right">{c.orders}</td>
                <td className="px-5 py-3 text-right">KES {Number(c.spend).toLocaleString()}</td>
              </tr>))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}

type ImpactRows = Awaited<ReturnType<typeof listOrderImpact>>;
function ImpactTab({ orders, impact, onSaved }: { orders: Order[]; impact: ImpactRows; onSaved: () => void }) {
  const stats = useMemo(() => computeImpact(orders.map((o) => ({ id: o.id, status: o.status, serviceType: o.serviceType ?? "repair", createdAt: o.createdAt, repairCost: o.repairCost, deliveryFee: o.deliveryFee, garmentCount: o.garments.length, supportStatus: o.supportStatus })), impact), [orders, impact]);
  const kes = (n: number) => `KES ${n.toLocaleString()}`;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <StatCard label="Garments repaired" value={stats.garmentsRepaired} hint="Completed repair orders" />
        <StatCard label="Garments altered" value={stats.garmentsAltered} hint="Completed alteration orders" />
        <StatCard label="Restored to inventory" value={stats.garmentsRestored} hint="Damaged garments returned to stock" />
        <StatCard label="Transaction value" value={kes(stats.transactionValue)} hint="All booked orders, excluding refunds" />
        <StatCard label="Revenue" value={kes(stats.revenue)} hint={`Completed orders · repairs ${kes(stats.repairValue)}`} />
        <StatCard label="Inventory value recovered" value={kes(stats.inventoryRecovered)} hint="Recorded value of restored garments" />
      </div>
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3 border-b border-border text-sm font-semibold">Monthly report</div>
        {stats.months.length === 0 ? <div className="p-8"><Empty msg="No orders recorded yet." /></div> : (
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground"><tr>
            <th className="text-left px-5 py-2 font-medium">Month</th><th className="text-right px-5 py-2 font-medium">Orders</th><th className="text-right px-5 py-2 font-medium">Garments</th>
            <th className="text-right px-5 py-2 font-medium">Transaction value</th><th className="text-right px-5 py-2 font-medium">Revenue</th></tr></thead>
            <tbody>{stats.months.map(([m, v]) => <tr key={m} className="border-t border-border"><td className="px-5 py-3">{m}</td><td className="px-5 py-3 text-right">{v.orders}</td><td className="px-5 py-3 text-right">{v.garments}</td><td className="px-5 py-3 text-right">{kes(v.transactionValue)}</td><td className="px-5 py-3 text-right">{kes(v.revenue)}</td></tr>)}</tbody>
          </table></div>)}
      </div>
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3 border-b border-border text-sm font-semibold">Brand statistics</div>
        {stats.brands.length === 0 ? <div className="p-8"><Empty msg="No brand recorded on completed orders yet. Add brands below." /></div> : (
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground"><tr>
            <th className="text-left px-5 py-2 font-medium">Brand</th><th className="text-right px-5 py-2 font-medium">Orders</th><th className="text-right px-5 py-2 font-medium">Repaired</th>
            <th className="text-right px-5 py-2 font-medium">Altered</th><th className="text-right px-5 py-2 font-medium">Restored</th><th className="text-right px-5 py-2 font-medium">Value recovered</th></tr></thead>
            <tbody>{stats.brands.map(([b, v]) => <tr key={b} className="border-t border-border"><td className="px-5 py-3">{b}</td><td className="px-5 py-3 text-right">{v.orders}</td><td className="px-5 py-3 text-right">{v.repairs}</td><td className="px-5 py-3 text-right">{v.alterations}</td><td className="px-5 py-3 text-right">{v.restored}</td><td className="px-5 py-3 text-right">{kes(v.recovered)}</td></tr>)}</tbody>
          </table></div>)}
      </div>
      <div className="rounded-xl border border-border bg-card">
        <div className="px-5 py-3 border-b border-border text-sm font-semibold">Record brand & recovery per order</div>
        {orders.length === 0 ? <div className="p-8"><Empty msg="No orders yet." /></div> : (
          <div className="divide-y divide-border">{orders.map((o) => <ImpactRow key={o.id} order={o} record={impact.find((r) => r.order_id === o.id)} onSaved={onSaved} />)}</div>)}
      </div>
    </div>
  );
}

function ImpactRow({ order, record, onSaved }: { order: Order; record: ImpactRows[number] | undefined; onSaved: () => void }) {
  const [brand, setBrand] = useState(record?.brand ?? ""), [value, setValue] = useState(record?.garment_value?.toString() ?? "");
  const [restored, setRestored] = useState(record?.restored_to_inventory ?? false), [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      await saveOrderImpact({ data: { orderId: order.id, brand, garmentValue: value === "" ? null : Math.round(Number(value)), restored, notes: record?.notes ?? "" } });
      toast.success("Impact record saved."); onSaved();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Not saved."); } finally { setBusy(false); }
  }
  return (
    <div className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_10rem_9rem_auto_auto] md:items-center">
      <div className="min-w-0"><div className="font-mono text-xs">{order.reference ?? order.id}</div><div className="text-xs text-muted-foreground truncate">{order.garments.length} garment(s) · {STATUS_LABEL[order.status] ?? order.status}</div></div>
      <Input aria-label={`Brand for ${order.reference ?? order.id}`} placeholder="Brand" value={brand} onChange={(e) => setBrand(e.target.value)} className="h-9" />
      <Input aria-label={`Garment value for ${order.reference ?? order.id}`} placeholder="Value (KES)" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ""))} className="h-9" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={restored} onChange={(e) => setRestored(e.target.checked)} />Restored to inventory</label>
      <Button size="sm" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</Button>
    </div>
  );
}
