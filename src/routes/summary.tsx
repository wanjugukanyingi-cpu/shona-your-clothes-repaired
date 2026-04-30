import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, ShieldCheck, Clock } from "lucide-react";
import { getState, TAILORS } from "@/lib/prototype-store";

export const Route = createFileRoute("/summary")({
  beforeLoad: () => {
    const s = getState();
    if (!s.waitlistJoined) throw redirect({ to: "/landing" });
    if (!s.issue) throw redirect({ to: "/item" });
  },
  component: Summary,
  head: () => ({ meta: [{ title: "Order summary — Shona" }] }),
});

function priceForIssue(issue: string | null) {
  switch (issue) {
    case "Tear": return 350;
    case "Zip repair": return 450;
    case "Resize": return 600;
    default: return 400;
  }
}

function Summary() {
  const navigate = useNavigate();
  const s = getState();
  const tailor = TAILORS.find((t) => t.id === s.selectedTailorId);
  const repair = priceForIssue(s.issue);
  const delivery = 200;
  const total = repair + delivery;

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/item" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Order summary</h1>
        {tailor && <p className="mt-1 text-muted-foreground">with {tailor.name}</p>}

        <div className="mt-6 rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-card)" }}>
          <Row label={`Repair (${s.issue})`} value={`KES ${repair}`} />
          <div className="my-3 h-px bg-border" />
          <Row label="Delivery fee" value={`KES ${delivery}`} />
          <div className="my-3 h-px bg-border" />
          <Row label="Total" value={`KES ${total}`} bold />

          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            Estimated time: 2–3 days
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-primary/10 text-primary p-4">
          <ShieldCheck className="h-5 w-5 shrink-0" />
          <div className="text-sm font-medium">Covered by Shona Quality Guarantee</div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-frame px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
          <Button size="lg" onClick={() => navigate({ to: "/schedule" })} className="w-full h-14 rounded-2xl text-base">
            Confirm & Continue
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={bold ? "font-semibold" : "text-muted-foreground"}>{label}</span>
      <span className={bold ? "font-bold text-lg" : "font-medium"}>{value}</span>
    </div>
  );
}
