import { useCallback, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Scissors, Bike, MapPin, MessageCircle, ArrowLeft, Bell } from "lucide-react";
import { toast } from "sonner";
import {
  applyProvider,
  loadProviderWorkspace,
  setProviderAvailability,
  updateFundiProgress,
  answerRiderOffer,
  updateRiderProgress,
  acknowledgeProviderAlert,
} from "@/lib/providers.functions";
import { useProviderUpdates } from "@/hooks/use-provider-updates";
import { providerApplicationSchema } from "@/lib/provider-application";
export type WorkspaceData = Awaited<ReturnType<typeof loadProviderWorkspace>>;
export function ProviderWorkspace({
  kind,
  data,
}: {
  kind: "tailor" | "delivery";
  data: WorkspaceData;
}) {
  const router = useRouter(),
    refresh = useCallback(() => {
      void router.invalidate();
    }, [router]);
  useProviderUpdates(refresh);
  const p = data.application,
    [busy, setBusy] = useState(false),
    [tab, setTab] = useState("jobs"),
    [confirmation, setConfirmation] = useState(""),
    [condition,setCondition]=useState(""),
    [receiver,setReceiver]=useState("");
  async function act(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      await router.invalidate();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update not saved.");
    } finally {
      setBusy(false);
    }
  }
  async function availability() {
    if (!p) return;
    if (p.available) {
      await act(() => setProviderAvailability({ data: { id: p.id, available: false } }));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        void act(() =>
          setProviderAvailability({
            data: {
              id: p.id,
              available: true,
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            },
          }),
        ),
      () => toast.error("Allow location access to receive nearby jobs."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-6">
          <div>
            <Link to="/tailors" className="mb-2 inline-flex gap-1 text-sm text-muted-foreground">
              <ArrowLeft className="size-4" />
              Customer app
            </Link>
            <h1 className="flex items-center gap-2 text-2xl font-semibold">
              {kind === "tailor" ? (
                <Scissors className="text-primary" />
              ) : (
                <Bike className="text-primary" />
              )}
              {kind === "tailor" ? "Fundi dashboard" : "Boda boda dashboard"}
            </h1>
          </div>
          <Button asChild variant="outline">
            <Link to="/messages">
              <MessageCircle />
              Messages
            </Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-5 py-6">
        {!p || p.status !== "approved" ? (
          p && p.status === "pending" ? (
            <section className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 text-center">
              <p className="text-sm uppercase tracking-wide text-primary">Application received</p>
              <h2 className="mt-2 text-2xl font-semibold">Awaiting Shona review</h2>
              <p className="mt-3 text-muted-foreground">
                Asante, {p.name.split(" ")[0]}. We have your {kind === "tailor" ? "fundi" : "boda boda"} application and will contact you on {p.phone ?? "your phone"} once it is checked.
              </p>
              <p className="mt-4 text-xs text-muted-foreground">
                Sent {new Date(p.created_at).toLocaleDateString()}
              </p>
            </section>
          ) : (
          <>
            <h2 className="text-xl font-semibold">{p ? "Your application" : "Join Shona"}</h2>
            {p && (
              <div className="border-l-2 border-destructive pl-4">
                <p className="font-medium">Needs changes</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {p.reason ?? "Please update your details and submit again."}
                </p>
              </div>
            )}
            <ProviderApplication kind={kind} initial={p} onSaved={refresh} />
          </>
          )
        ) : p.activation_status !== "active" ? (
          <p role="status">Your account is suspended. Contact Shona to review your approval.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">{p.name}</h2>
                <p className="text-sm text-muted-foreground">{p.neighborhood}</p>
              </div>
              <Button
                variant={p.available ? "default" : "outline"}
                disabled={busy}
                onClick={availability}
              >
                <MapPin />
                {p.available ? "Available · go offline" : "Go available"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Current location is used for nearby jobs. Refresh availability when your location
              changes.
            </p>
            <nav className="flex gap-2 border-b border-border pb-3">
              {["jobs", "alerts"].map((t) => (
                <Button key={t} variant={tab === t ? "default" : "ghost"} onClick={() => setTab(t)}>
                  {t === "jobs"
                    ? kind === "tailor"
                      ? "Bookings"
                      : "Job offers"
                    : `Alerts (${data.alerts.filter((a) => !a.seen_at).length})`}
                </Button>
              ))}
            </nav>
            <p className="text-xs text-muted-foreground">Phone alerts when Shona is closed are not connected yet.</p>
            {tab === "alerts" ? (
              <div className="divide-y divide-border">
                {!data.alerts.length && (
                  <p className="py-8 text-muted-foreground">No alerts yet.</p>
                )}
                {data.alerts.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-3 py-4">
                    <div>
                      <p className="flex items-center gap-2 font-medium">
                        <Bell className="size-4 text-primary" />
                        {a.title}{a.order_reference ? ` · ${a.order_reference}` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(a.created_at).toLocaleString()}
                      </p>
                    </div>
                    {a.chat_id && (
                      <Button asChild size="sm" variant="outline">
                        <Link to="/messages/$chatId" params={{ chatId: a.chat_id }}>
                          Open chat
                        </Link>
                      </Button>
                    )}
                    {!a.seen_at&&<Button size="sm" variant="ghost" onClick={()=>act(()=>acknowledgeProviderAlert({data:{id:a.id}}))}>Mark read</Button>}
                  </div>
                ))}
              </div>
            ) : kind === "tailor" ? (
              <div className="divide-y divide-border">
                {!data.orders.length && (
                  <p className="py-8 text-muted-foreground">
                    No bookings yet. New enquiries appear in Messages.
                  </p>
                )}
                {data.orders.map((o) => (
                  <article key={o.id} className="space-y-3 py-5">
                    <div className="flex flex-wrap justify-between gap-2">
                      <h3 className="font-semibold">
                        {o.order_reference ?? o.id} · {o.customer_name ?? "Customer"}
                      </h3>
                      <span className="text-sm text-muted-foreground">
                        {o.status.replaceAll("_", " ")} · {o.fundi_status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <p className="text-sm">
                      Pickup {new Date(o.pickup_date).toLocaleDateString()} · {o.pickup_time}
                    </p>
                    {o.customer_phone && <p className="text-sm">Contact: {o.customer_phone}</p>}
                    <div className="flex flex-wrap gap-2">
                      {(o.fundi_status === "awaiting_acceptance"
                        ? ["accept", "decline"]
                        : o.status === "picked_up"
                          ? ["repair"]
                          : o.status === "in_repair"
                            ? ["ready"]
                            : []
                      ).map((action) => (
                        <Button
                          key={action}
                          size="sm"
                          variant={action === "decline" ? "outline" : "default"}
                          disabled={busy}
                          onClick={() =>
                            act(() =>
                              updateFundiProgress({
                                data: {
                                  orderId: o.id,
                                  action: action as "accept" | "decline" | "repair" | "ready",
                                },
                              }),
                            )
                          }
                        >
                          {
                            (
                              {
                                accept: "Accept booking",
                                decline: "Decline",
                                repair: "Start repair",
                                ready: "Ready for return",
                              } as Record<string, string>
                            )[action]
                          }
                        </Button>
                      ))}
                      <Button asChild variant="outline" size="sm">
                        <Link to="/messages">Photos & messages</Link>
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-border">
                {!data.tasks.length && (
                  <p className="py-8 text-muted-foreground">No job offers yet.</p>
                )}
                {data.tasks.map((t) => {
                  const o = data.orders.find((o) => o.id === t.order_id);
                  return (
                    <article key={t.id} className="space-y-3 py-5">
                      <h3 className="font-semibold">
                        {t.order_reference ?? t.order_id} · {t.leg === "pickup" ? "Pickup" : "Return delivery"}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {t.state}
                        {t.offer_expires_at
                          ? ` · Reply by ${new Date(t.offer_expires_at).toLocaleTimeString()}`
                          : ""}
                      </p>
                      {t.state === "offered" ? (
                        <div className="flex gap-2">
                          <Button
                            disabled={busy}
                            onClick={() =>
                              act(() => answerRiderOffer({ data: { id: t.id, accept: true } }))
                            }
                          >
                            Accept
                          </Button>
                          <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              act(() => answerRiderOffer({ data: { id: t.id, accept: false } }))
                            }
                          >
                            Decline
                          </Button>
                        </div>
                      ) : (
                        <>
                          {o && (
                            <div className="space-y-1 text-sm">
                              <p>{o.customer_name}</p>
                              <p>{o.customer_phone}</p>
                              <p>{o.pickup_address}</p>
                            </div>
                          )}
                          {["assigned", "collected"].includes(t.state) && (
                            <>
                              <label className="block text-sm">
                                Handover confirmation
                                <Textarea
                                  value={confirmation}
                                  maxLength={500}
                                  onChange={(e) => setConfirmation(e.target.value)}
                                  placeholder="Who handed over the garments?"
                                  className="mt-2"
                                />
                              </label>
                              <label className="block text-sm">Person receiving<Input value={receiver} maxLength={100} onChange={e=>setReceiver(e.target.value)} placeholder="Name of the person receiving"/></label>
                              <label className="block text-sm">Garment condition<Textarea value={condition} maxLength={500} onChange={e=>setCondition(e.target.value)} placeholder="Visible condition, damage, or no visible change"/></label>
                              <Button
                                disabled={busy || confirmation.trim().length < 5 || condition.trim().length<2 || receiver.trim().length<2}
                                onClick={() =>
                                  act(() =>
                                    updateRiderProgress({
                                      data: {
                                        id: t.id,
                                        action: t.state === "assigned" ? "collect" : "complete",
                                        confirmation,condition,receiver,
                                      },
                                    }),
                                  )
                                }
                              >
                                {t.state === "assigned" ? "Confirm collection" : "Confirm handover"}
                              </Button>
                            </>
                          )}
                          <Button asChild variant="outline">
                            <Link to="/messages">Chat with customer</Link>
                          </Button>
                        </>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
function ProviderApplication({
  kind,
  initial,
  onSaved,
}: {
  kind: "tailor" | "delivery";
  initial: WorkspaceData["application"];
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? ""),
    [phone, setPhone] = useState(initial?.phone ?? ""),
    [email, setEmail] = useState(initial?.email ?? ""),
    [area, setArea] = useState(initial?.neighborhood ?? ""),
    [details, setDetails] = useState(initial?.details ?? ""),
    [location, setLocation] = useState<{ lat: number; lng: number } | null>(
      initial?.latitude != null && initial?.longitude != null
        ? { lat: initial.latitude, lng: initial.longitude }
        : null,
    ),
    [busy, setBusy] = useState(false),
    [locating, setLocating] = useState(false),
    [saved, setSaved] = useState(false),
    [terms, setTerms] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      className="max-w-xl space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!location) { setError("Tap Use operating location and allow location access first."); return; }
        if (!terms) { setError("Tick the agreement before submitting."); return; }
        const parsed = providerApplicationSchema.safeParse({ kind, name, phone, email, neighborhood: area, details, latitude: location.lat, longitude: location.lng });
        if (!parsed.success) { setError("Check your name, phone, email and area. A phone number like 0727409131 is fine."); return; }
        setBusy(true);
        setError("");
        setSaved(false);
        try {
          await applyProvider({
            data: parsed.data,
          });
          setSaved(true);
          onSaved();
        } catch (e) {
          setError(e instanceof Error ? e.message : "Application not saved.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {[
        ["Name", name, setName],
        ["Phone", phone, setPhone],
        ["Email (optional)", email, setEmail],
        ["Area / neighbourhood", area, setArea],
      ].map(([label, value, set]) => (
        <label key={label as string} className="block text-sm">
          {label as string}
          <Input
            className="mt-2"
            required={label !== "Email (optional)"}
            type={label === "Email (optional)" ? "email" : label === "Phone" ? "tel" : "text"}
            placeholder={label === "Phone" ? "0727409131" : undefined}
            value={value as string}
            onChange={(e) => (set as (v: string) => void)(e.target.value)}
          />
        </label>
      ))}
      <label className="block text-sm">
        {kind === "tailor"
          ? "Shop / workspace and repair skills"
          : "Motorcycle, licence and delivery experience"}
        <Textarea
          className="mt-2"
          value={details}
          maxLength={2000}
          onChange={(e) => setDetails(e.target.value)}
        />
      </label>
      <Button
        type="button"
        variant="outline"
        disabled={locating || busy}
        onClick={() => {
          setError("");
          if (!navigator.geolocation) { setError("Location is unavailable in this browser. Open Shona in your phone browser."); return; }
          setLocating(true);
          navigator.geolocation.getCurrentPosition(
            (pos) => { setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocating(false); },
            () => { setLocating(false); setError("Location was not found. Allow location access in your browser, then try again."); },
            { enableHighAccuracy: true,timeout:10000 },
          );
        }}
      >
        <MapPin />
        {locating ? "Finding your location…" : location ? "Location selected · update" : "Use operating location"}
      </Button>
      {!location && <p className="text-sm text-muted-foreground">Select your location before submitting.</p>}
      <p className="text-xs text-muted-foreground">
        Your operating area is shown to customers. Phone and verification details are private.
      </p>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />I
        agree to provide accurate details, protect customer information and keep garments safe.
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && <p role="status" className="text-sm font-medium">Application saved. Awaiting Shona review.</p>}
      <Button type="submit" disabled={busy || locating}>
        {busy ? "Saving…" : "Submit for review"}
      </Button>
    </form>
  );
}
