import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, Sun, Sunset, Moon, Truck } from "lucide-react";
import { getState, setState, commitOrder } from "@/lib/prototype-store";

export const Route = createFileRoute("/schedule")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.waitlistJoined) throw redirect({ to: "/landing" });
    if (!s.issue) throw redirect({ to: "/item" });
  },
  component: Schedule,
  head: () => ({ meta: [{ title: "Schedule pickup — Shona" }] }),
});

function buildDays() {
  const days = [];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    days.push(d);
  }
  return days;
}

const SLOTS = [
  { id: "morning", label: "Morning", time: "8 – 11 AM", icon: Sun },
  { id: "afternoon", label: "Afternoon", time: "12 – 4 PM", icon: Sunset },
  { id: "evening", label: "Evening", time: "5 – 8 PM", icon: Moon },
];

function Schedule() {
  const navigate = useNavigate();
  const days = buildDays();
  const [date, setDate] = useState<string>(days[0].toISOString());
  const [slot, setSlot] = useState<string | null>(null);

  const confirm = () => {
    if (!slot) return;
    setState({ date, timeSlot: slot });
    const order = commitOrder();
    if (order) navigate({ to: "/confirmation" });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/summary" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Schedule pickup</h1>
        <p className="mt-1 text-muted-foreground">Pick a day and a time that works for you.</p>

        <div className="mt-6 -mx-6 px-6 overflow-x-auto">
          <div className="flex gap-2 pb-1">
            {days.map((d) => {
              const iso = d.toISOString();
              const active = iso === date;
              return (
                <button
                  key={iso}
                  onClick={() => setDate(iso)}
                  className={`shrink-0 w-16 py-3 rounded-2xl border text-center transition-colors ${
                    active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
                  }`}
                >
                  <div className="text-xs font-medium opacity-80">
                    {d.toLocaleDateString(undefined, { weekday: "short" })}
                  </div>
                  <div className="text-lg font-bold mt-0.5">{d.getDate()}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 space-y-3">
          {SLOTS.map((s) => {
            const Icon = s.icon;
            const active = slot === s.id;
            return (
              <button
                key={s.id}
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

        {(() => {
          const pickup = new Date(date);
          const delivery = new Date(pickup);
          delivery.setDate(pickup.getDate() + 3);
          return (
            <div className="mt-6 flex items-center gap-3 rounded-2xl bg-secondary p-4">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Truck className="h-5 w-5" />
              </div>
              <div className="text-sm">
                <div className="text-muted-foreground">Estimated delivery</div>
                <div className="font-semibold">
                  {delivery.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-frame px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
          <Button size="lg" disabled={!slot} onClick={confirm} className="w-full h-14 rounded-2xl text-base">
            Confirm Booking
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}
