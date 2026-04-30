import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { MobileFrame } from "@/components/MobileFrame";
import { CheckCircle2 } from "lucide-react";
import { getState } from "@/lib/prototype-store";

export const Route = createFileRoute("/confirmation")({
  beforeLoad: () => {
    const s = getState();
    if (!s.waitlistJoined) throw redirect({ to: "/landing" });
    if (!s.orderId) throw redirect({ to: "/tailors" });
  },
  component: Confirmation,
  head: () => ({ meta: [{ title: "Booking confirmed — Shona" }] }),
});

function Confirmation() {
  const navigate = useNavigate();
  const s = getState();

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-8">
        <div className="flex-1 flex flex-col items-center justify-center text-center animate-fade-in">
          <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center mb-6">
            <CheckCircle2 className="h-12 w-12 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Booking Confirmed 🎉</h1>
          <p className="mt-3 text-muted-foreground max-w-xs">
            We'll pick up your item at the scheduled time.
          </p>

          <div className="mt-8 rounded-2xl bg-secondary px-6 py-4">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Order ID</div>
            <div className="text-2xl font-bold tracking-tight mt-1">{s.orderId}</div>
          </div>
        </div>

        <Button size="lg" className="h-14 rounded-2xl text-base" onClick={() => navigate({ to: "/tailors" })}>
          Done
        </Button>
      </div>
    </MobileFrame>
  );
}
