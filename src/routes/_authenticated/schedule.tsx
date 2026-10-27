import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, CalendarIcon, Clock, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { getState, setState } from "@/lib/prototype-store";
import { TIME_SLOTS } from '@/lib/core-rules';

export const Route = createFileRoute("/_authenticated/schedule")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.garments || s.garments.length === 0) throw redirect({ to: "/item" });
  },
  component: Schedule,
  head: () => ({ meta: [{ title: "Scheduling — Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "Scheduling — Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

function Schedule() {
  const navigate = useNavigate();
  const initial = getState();
  const [pickup, setPickup] = useState<Date | undefined>(
    initial.pickupDate ? new Date(initial.pickupDate) : undefined,
  );
  const [delivery, setDelivery] = useState<Date | undefined>(
    initial.deliveryDate ? new Date(initial.deliveryDate) : undefined,
  );
  const [pickupTime, setPickupTime] = useState<string>(initial.pickupTime ?? "");
  const [deliveryTime, setDeliveryTime] = useState<string>(initial.deliveryTime ?? "");
  const [error, setError] = useState<string | null>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const valid = pickup && delivery && pickupTime && deliveryTime && delivery > pickup;

  const cont = () => {
    if (!pickup || !delivery || !pickupTime || !deliveryTime) return;
    if (delivery <= pickup) {
      setError("Delivery date must be after pickup date.");
      return;
    }
    setState({
      pickupDate: pickup.toISOString(),
      deliveryDate: delivery.toISOString(),
      pickupTime,
      deliveryTime,
      timeSlot: pickupTime, // legacy compat
    });
    navigate({ to: "/summary" });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/batch-review" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Set your schedule</h1>
        <p className="mt-1 text-muted-foreground">Choose a time that fits your day.</p>

        <div className="mt-6 rounded-2xl border border-border bg-card p-5" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="text-xs uppercase tracking-wide text-muted-foreground mb-3">Pickup</div>
          <DateField
            label="Preferred pickup date"
            value={pickup}
            onChange={(d) => {
              setPickup(d);
              setError(null);
              if (delivery && d && delivery < d) setDelivery(undefined);
            }}
            disabled={(d) => d < today}
          />
          <div className="mt-4">
            <TimeField
              label="Preferred pickup time"
              value={pickupTime}
              onChange={(v) => { setPickupTime(v); setError(null); }}
            />
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-border bg-card p-5" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="text-xs uppercase tracking-wide text-muted-foreground mb-3">Delivery</div>
          <DateField
            label="Preferred delivery date"
            value={delivery}
            onChange={(d) => { setDelivery(d); setError(null); }}
            disabled={(d) => !pickup || d <= pickup}
          />
          <div className="mt-4">
            <TimeField
              label="Preferred delivery time"
              value={deliveryTime}
              onChange={(v) => { setDeliveryTime(v); setError(null); }}
            />
          </div>
        </div>

        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">
          <Info className="h-4 w-4 mt-0.5 shrink-0" />
          <div>We'll do our best to match your selected schedule. Your tailor will confirm the exact time once your pickup is assigned.</div>
        </div>

        {error && <div className="mt-4 text-sm text-destructive">{error}</div>}
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-bottom-bar px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
          <Button size="lg" disabled={!valid} onClick={cont} className="w-full h-14 rounded-2xl text-base">
            Continue to Order Summary
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}

function DateField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: Date | undefined;
  onChange: (d: Date | undefined) => void;
  disabled: (date: Date) => boolean;
}) {
  return (
    <div>
      <div className="text-sm font-medium mb-2">{label}</div>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full h-12 rounded-xl justify-start text-left font-normal",
              !value && "text-muted-foreground",
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {value ? format(value, "PPP") : <span>Pick a date</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={value}
            onSelect={onChange}
            disabled={disabled}
            initialFocus
            className={cn("p-3 pointer-events-auto")}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <div className="text-sm font-medium mb-2">{label}</div>
      <div className="relative">
        <Clock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-12 rounded-xl border border-input bg-transparent pl-10 pr-3 text-base font-medium tabular-nums focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        ><option value="">Select a time</option>{TIME_SLOTS.map(time=><option key={time} value={time}>{time} – {time==='08:00'?'08:30':time==='12:30'?'13:00':time==='15:30'?'16:00':'18:00'}</option>)}</select>
      </div>
    </div>
  );
}
