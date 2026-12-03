import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { listProviderReviews, reviewProvider, reassignRider,reviewReportedChat } from "@/lib/providers.functions";
import { providerChecks, requiredProviderChecks } from "@/lib/provider-rules";
import { toast } from "sonner";
export function ProviderReviews({ kind }: { kind?: "tailor" | "delivery" } = {}) {
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  type Data = Awaited<ReturnType<typeof listProviderReviews>>;
  const [data, setData] = useState<Data | null>(null),
    [active, setActive] = useState<string | null>(null),
    [checks, setChecks] = useState<Record<string, boolean>>({}),
    [reason, setReason] = useState(""),
    [licence, setLicence] = useState(""),
    [insurance, setInsurance] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [reportMessages,setReportMessages]=useState<Record<string,string>>({});
  const refresh = useCallback(() => {
    setError("");
    void listProviderReviews()
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  useEffect(refresh, [refresh]);
  const apps = (data?.applications ?? []).filter((p) => (!kind || p.kind === kind) && (statusFilter === "all" || p.status === statusFilter));
  async function decide(id: string, action: "approve" | "reject" | "suspend") {
    setBusy(true);
    try {
      await reviewProvider({ data: { id, action, checks, reason, licence, insurance } });
      setActive(null);
      refresh();
      toast.success("Review recorded.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Review not saved.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{kind === "tailor" ? "Fundi applications" : kind === "delivery" ? "Boda boda applications" : "Fundi & rider applications"}</h2>
        <Button variant="outline" size="sm" onClick={refresh}>Refresh</Button>
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {!data && !error ? (
        <p>Loading…</p>
      ) : data ? (
        <>
          <div className="divide-y divide-border">
            {(() => { const mine = data.applications.filter((p) => !kind || p.kind === kind); const count = (st: string) => mine.filter((p) => p.status === st).length; return (
              <div className="flex flex-wrap gap-2 pb-4">
                {(["all", "pending", "approved", "rejected"] as const).map((st) => (
                  <Button key={st} size="sm" variant={statusFilter === st ? "default" : "outline"} onClick={() => setStatusFilter(st)}>
                    {st === "all" ? `All (${mine.length})` : `${st[0]!.toUpperCase()}${st.slice(1)} (${count(st)})`}
                  </Button>
                ))}
              </div>); })()}
            {!apps.length && (
              <p className="py-6 text-muted-foreground">No provider applications yet.</p>
            )}
            {apps.map((p) => (
              <article key={p.id} className="space-y-3 py-5">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">
                      {p.name} · {p.kind === "tailor" ? "Fundi" : "Rider"}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {p.neighborhood} · {p.phone} · {p.activation_status}
                    </p>
                    <p className="mt-2 text-sm">{p.details}</p>
                    {p.email && <p className="text-sm text-muted-foreground">{p.email}</p>}
                    <p className="text-xs text-muted-foreground">Applied {new Date(p.created_at).toLocaleDateString()}</p>
                  </div>
                  <Button
                    variant="outline"
                    disabled={!p.user_id}
                    onClick={() => {
                      setActive(active === p.id ? null : p.id);
                      setChecks({});
                      setReason("");
                      setLicence(p.licence_expires ?? "");
                      setInsurance(p.insurance_expires ?? "");
                    }}
                  >
                    Review
                  </Button>
                </div>
                {active === p.id && (
                  <div className="max-w-xl space-y-3 border-l-2 border-primary pl-4">
                    <p className="text-xs text-muted-foreground">
                      Record checks actually completed; document uploads alone do not prove
                      verification.
                    </p>
                    {requiredProviderChecks(p.kind as "tailor" | "delivery").map((k) => (
                      <label key={k} className="flex gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={checks[k] ?? false}
                          onChange={(e) => setChecks({ ...checks, [k]: e.target.checked })}
                        />
                        {providerChecks[k]}
                      </label>
                    ))}
                    {p.kind === "delivery" && (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="text-sm">
                          Licence expiry
                          <Input
                            type="date"
                            value={licence}
                            onChange={(e) => setLicence(e.target.value)}
                          />
                        </label>
                        <label className="text-sm">
                          Insurance expiry
                          <Input
                            type="date"
                            value={insurance}
                            onChange={(e) => setInsurance(e.target.value)}
                          />
                        </label>
                      </div>
                    )}
                    <label className="block text-sm">
                      Decision reason
                      <Textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        maxLength={1000}
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        disabled={busy || reason.trim().length < 5}
                        onClick={() => decide(p.id, "approve")}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        disabled={busy || reason.trim().length < 5}
                        onClick={() => decide(p.id, "reject")}
                      >
                        Needs changes
                      </Button>
                      <Button
                        variant="destructive"
                        disabled={busy || reason.trim().length < 5}
                        onClick={() => decide(p.id, "suspend")}
                      >
                        Suspend
                      </Button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
          <h2 className="text-xl font-semibold">Delivery assignments</h2>
          <div className="divide-y divide-border">
            {!data.tasks.length && (
              <p className="py-4 text-muted-foreground">No pending deliveries.</p>
            )}
            {data.tasks.map((t) => (
              <article
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <p className="text-sm">
                  {t.order_reference ?? t.order_id} · {t.leg} · {t.state === "waiting" ? "Awaiting rider" : t.state}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const reason = window.prompt("Why should this delivery be reassigned?");
                    if (!reason) return;
                    try {
                      await reassignRider({ data: { id: t.id, reason } });
                      refresh();
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : "Reassignment not saved.");
                    }
                  }}
                >
                  Reoffer to nearest rider
                </Button>
              </article>
            ))}
          </div>
          <h2 className="text-xl font-semibold">Conversation reports</h2>
          {!data.reports.length ? (
            <p className="text-sm text-muted-foreground">No reports.</p>
          ) : (
            data.reports.map((r) => (
              <div key={r.id} className="border-b border-border py-3">
                <p className="text-sm">{r.reason}</p>
                <p className="text-xs text-muted-foreground">
                  Chat {r.chat_id} · {new Date(r.created_at).toLocaleString()}
                </p>
                <Button variant="outline" size="sm" className="mt-2" onClick={async()=>{try{const messages=await reviewReportedChat({data:{id:r.id}});setReportMessages({...reportMessages,[r.id]:JSON.stringify(messages,null,2)});}catch(e){toast.error(e instanceof Error?e.message:'Review not available.');}}}>Review reported messages</Button>
                {reportMessages[r.id]&&<pre className="mt-3 whitespace-pre-wrap break-words text-xs">{reportMessages[r.id]}</pre>}
              </div>
            ))
          )}
        </>
      ) : null}
    </section>
  );
}
