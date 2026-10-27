import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { getState } from "@/lib/prototype-store";

export const Route = createFileRoute("/_authenticated/confirm-condition")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.selectedTailorId) throw redirect({ to: "/tailors" });
    if (s.garments.length === 0) throw redirect({ to: "/item" });
  },
  component: ConfirmCondition,
  head: () => ({ meta: [{ title: "Confirm item condition — Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "Confirm item condition — Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

const ITEMS = [
  "I confirm the uploaded images accurately show the item's condition",
  "I have disclosed all visible damage",
  "I understand pre-existing damage is not covered by Shona",
];

function ConfirmCondition() {
  const navigate = useNavigate();
  const [checked, setChecked] = useState<boolean[]>([false, false, false]);
  const allChecked = checked.every(Boolean);

  const toggle = (i: number) => {
    setChecked((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/item" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Confirm item condition</h1>
        <p className="mt-1 text-muted-foreground">Please confirm the following before we proceed.</p>

        <div className="mt-6 flex items-start gap-3 rounded-2xl bg-primary/10 text-primary p-4">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="text-sm font-medium">
            Accurate disclosure helps your tailor prepare and ensures your repair is covered by our guarantee.
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {ITEMS.map((label, i) => {
            const active = checked[i];
            return (
              <button
                key={i}
                type="button"
                onClick={() => toggle(i)}
                className={`w-full flex items-start gap-3 p-4 rounded-2xl border text-left transition-colors ${
                  active ? "border-primary bg-primary/5" : "border-border bg-card"
                }`}
              >
                <Checkbox checked={active} className="mt-0.5" />
                <span className="text-sm font-medium leading-snug">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-bottom-bar px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
          <Button
            size="lg"
            disabled={!allChecked}
            onClick={() => navigate({ to: "/summary" })}
            className="w-full h-14 rounded-2xl text-base"
          >
            Proceed to Summary
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}
