import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, CalendarIcon, Sun, Sunset, Moon } from "lucide-react";
import { cn } from "@/lib/utils";
import { getState, setState } from "@/lib/prototype-store";

export const Route = createFileRoute("/schedule")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.waitlistJoined) throw redirect({ to: "/landing" });
    if (!s.garments || s.garments.length === 0) throw redirect({ to: "/item" });
  },
  component: Schedule,
  head: () => ({ meta: [{ title: "Scheduling — Shona" }] }),
});

const SLOTS = [
const SLOTS = [
  { id: "08:00", label: "8:00 AM – 8:30 AM", icon: Sun },
  { id: "12:30", label: "12:30 PM – 1:00 PM", icon: Sun },
  { id: "15:30", label: "3:30 PM – 4:00 PM", icon: Sunset },
  { id: "17:30", label: "5:30 PM – 6:00 PM", icon: Moon },
];

function Schedule() {
  const navigate = useNavigate();
  const initial = getState();
  const [pickup, setPickup] = useState<Date | undefined>(
    initial.pickupDate ? new Date(initial.pickupDate) : undefined,
  );
  const [delivery, setDelivery] = useState<Date | undefined>(
    initial.deliveryDate ? new Date(initial.deliveryDate) : undefined,
  );
  const [slot, setSlot] = useState<string | null>(initial.timeSlot);
  const [error, setError] = useState<string | null>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const valid = pickup && delivery && slot && delivery > pickup;

  const cont = () => {
    if (!pickup || !delivery || !slot) return;
    if (delivery <= pickup) {
      setError("Delivery date must be after pickup date.");
      return;
    }
    setState({
      pickupDate: pickup.toISOString(),
      deliveryDate: delivery.toISOString(),
      timeSlot: slot,
    });
    navigate({ to: "/summary" });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/item" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Scheduling</h1>
        <p className="mt-1 text-muted-foreground">Choose pickup and delivery dates.</p>

        <div className="mt-6 space-y-4">
          <DateField
            label="Pickup date"
            value={pickup}
            onChange={(d) => {
              setPickup(d);
              setError(null);
              if (delivery && d && delivery <= d) setDelivery(undefined);
            }}
            disabled={(d) => d < today}
          />
          <DateField
            label="Delivery date"
            value={delivery}
            onChange={(d) => {
              setDelivery(d);
              setError(null);
            }}
            disabled={(d) => !pickup || d <= pickup}
          />
        </div>

        <div className="mt-6">
          <div className="text-sm font-medium mb-3">Pickup time slot</div>
          <div className="space-y-3">
            {SLOTS.map((s) => {
              const Icon = s.icon;
              const active = slot === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlot(s.id)}
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl border transition-colors ${
                    active ? "border-primary bg-primary/5" : "border-border bg-card"
                  }`}
                >
                  <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${active ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 text-left">
                    <div className="font-semibold">{s.label}</div>
                    <div className="text-sm text-muted-foreground">{s.time}</div>
                  </div>
                </button>
              );
            })}
          </div>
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
