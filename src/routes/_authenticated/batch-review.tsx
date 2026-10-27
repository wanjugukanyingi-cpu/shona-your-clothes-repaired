import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, Plus, X, ShieldCheck, ShoppingBag } from "lucide-react";
import {
  getState,
  subscribe,
  removeGarment,
  priceForGarments,
  priceForIssue,
  TAILORS,
  deliveryFor,
  clearDraftGarment,
} from "@/lib/prototype-store";

export const Route = createFileRoute("/_authenticated/batch-review")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.selectedTailorId) throw redirect({ to: "/tailors" });
    if (s.garments.length === 0) throw redirect({ to: "/item" });
  },
  component: BatchReview,
  head: () => ({ meta: [{ title: "Pickup Batch Review — Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "Pickup Batch Review — Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

function BatchReview() {
  const navigate = useNavigate();
  const [, force] = useState(0);
  useEffect(() => subscribe(() => force((x) => x + 1)), []);
  const s = getState();
  const tailor = TAILORS.find((t) => t.id === s.selectedTailorId);
  const repair = priceForGarments(s.garments);
  const delivery = tailor ? deliveryFor(tailor.distanceKm) : 200;

  const addAnother = () => {
    clearDraftGarment();
    navigate({ to: "/item" });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-40">
        <Link to="/item" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Pickup Batch Review</h1>
        <p className="mt-1 text-muted-foreground">One pickup. Multiple pieces.</p>

        <div className="mt-5 rounded-2xl bg-primary/5 border border-primary/20 p-4 flex items-start gap-3">
          <ShoppingBag className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold text-foreground">Make the most of your pickup</div>
            <div className="text-muted-foreground">Most clients send multiple pieces per pickup.</div>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {s.garments.map((g, i) => (
            <div
              key={g.id}
              className="rounded-2xl border border-border bg-card p-3 flex items-center gap-3"
              style={{ boxShadow: "var(--shadow-soft)" }}
            >
              <img src={g.photoDataUrl} alt={`Garment ${i + 1}`} className="h-16 w-16 rounded-xl object-cover" />
              <div className="flex-1 min-w-0">
                <div className="text-xs text-muted-foreground">Garment {i + 1}</div>
                <div className="font-semibold truncate">{g.issue}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {g.location ? g.location : "Location not specified"}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">KES {priceForIssue(g.issue)}</div>
                <button
                  onClick={() => removeGarment(g.id)}
                  className="mt-1 inline-flex items-center text-xs text-muted-foreground hover:text-destructive"
                  aria-label="Remove garment"
                >
                  <X className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addAnother}
          className="mt-4 w-full flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-dashed border-border text-sm font-medium text-foreground hover:border-primary hover:text-primary transition-colors"
        >
          <Plus className="h-4 w-4" /> Add Another Garment
        </button>

        <div className="mt-5 rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-card)" }}>
          <Row label={`Repair (${s.garments.length} ${s.garments.length === 1 ? "piece" : "pieces"})`} value={`KES ${repair}`} />
          <div className="my-2 h-px bg-border" />
          <Row label="Pickup & delivery" value={`KES ${delivery}`} />
          <div className="my-2 h-px bg-border" />
          <Row label="Estimated total" value={`KES ${repair + delivery}`} bold />
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Protected by the Shona Quality Guarantee
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-bottom-bar px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0 space-y-2">
          <Button
            size="lg"
            onClick={() => navigate({ to: "/schedule" })}
            className="w-full h-14 rounded-2xl text-base"
          >
            Continue to Scheduling
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Anything else needing attention? Add it before scheduling.
          </p>
        </div>
      </div>
    </MobileFrame>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={bold ? "font-semibold" : "text-muted-foreground text-sm"}>{label}</span>
      <span className={bold ? "font-bold text-lg" : "font-medium text-sm"}>{value}</span>
    </div>
  );
}
