import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, ShieldCheck, Clock, Star, MapPin, Check, X } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { getState, TAILORS } from "@/lib/prototype-store";

export const Route = createFileRoute("/summary")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.waitlistJoined) throw redirect({ to: "/landing" });
    if (!s.issue) throw redirect({ to: "/item" });
  },
  component: Summary,
  head: () => ({ meta: [{ title: "Order summary — Shona" }] }),
});

function priceForIssue(issue: string | null) {
  switch (issue) {
    case "Repair tear/hole": return 350;
    case "Replace zipper": return 450;
    case "Adjust size": return 600;
    case "Hem clothing": return 300;
    case "Fix seam": return 300;
    case "Button replacement": return 200;
    case "General alteration": return 500;
    default: return 400;
  }
}

function Summary() {
  const navigate = useNavigate();
  const s = getState();
  const tailor = TAILORS.find((t) => t.id === s.selectedTailorId);
  const repair = priceForIssue(s.issue);
  // Location-based delivery placeholder: scales with distance
  const delivery = tailor ? Math.max(150, Math.round(tailor.distanceKm * 150)) : 200;
  const total = repair + delivery;

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/confirm-condition" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Order summary</h1>

        {tailor && (
          <div className="mt-6 rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Selected tailor</div>
            <div className="mt-1 font-semibold text-lg">{tailor.name}</div>
            <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Star className="h-4 w-4 fill-primary text-primary" />
                {tailor.rating.toFixed(1)}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {tailor.distanceKm} km away
              </span>
            </div>
          </div>
        )}

        <div className="mt-4 rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-card)" }}>
          <Row label="Service" value={s.issue ?? "—"} />
          <div className="my-3 h-px bg-border" />
          <Row label="Repair cost" value={`KES ${repair}`} />
          <div className="my-3 h-px bg-border" />
          <Row label="Delivery fee" value={`KES ${delivery}`} />
          <div className="my-3 h-px bg-border" />
          <Row label="Total" value={`KES ${total}`} bold />

          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            Estimated turnaround: 2–3 days
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-primary/10 text-primary p-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0" />
            <div className="text-sm font-semibold">Covered by Shona Quality Guarantee</div>
          </div>
          <Accordion type="single" collapsible className="mt-1">
            <AccordionItem value="g" className="border-b-0">
              <AccordionTrigger className="py-2 text-sm hover:no-underline">
                See what's covered
              </AccordionTrigger>
              <AccordionContent className="pb-2">
                <div className="text-foreground">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                    What is covered
                  </div>
                  <ul className="space-y-1.5 text-sm">
                    <CoverageItem ok>Incorrect repair</CoverageItem>
                    <CoverageItem ok>Poor quality</CoverageItem>
                    <CoverageItem ok>Damage caused by tailor</CoverageItem>
                  </ul>
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mt-4 mb-2">
                    What is not covered
                  </div>
                  <ul className="space-y-1.5 text-sm">
                    <CoverageItem>Pre-existing damage</CoverageItem>
                    <CoverageItem>Incorrect user description</CoverageItem>
                    <CoverageItem>Normal wear and tear</CoverageItem>
                  </ul>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-frame px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
          <Button size="lg" onClick={() => navigate({ to: "/schedule" })} className="w-full h-14 rounded-2xl text-base">
            Schedule Pickup
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={bold ? "font-semibold" : "text-muted-foreground"}>{label}</span>
      <span className={bold ? "font-bold text-lg" : "font-medium text-right"}>{value}</span>
    </div>
  );
}

function CoverageItem({ children, ok }: { children: React.ReactNode; ok?: boolean }) {
  return (
    <li className="flex items-start gap-2">
      {ok ? (
        <Check className="h-4 w-4 mt-0.5 text-primary shrink-0" />
      ) : (
        <X className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
      )}
      <span>{children}</span>
    </li>
  );
}
