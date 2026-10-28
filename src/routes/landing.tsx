import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { MobileFrame } from "@/components/MobileFrame";
import { Truck, Scissors, Package, Bike } from "lucide-react";
import { useEffect,useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute("/landing")({
  component: Landing,
  head: () => ({ meta: [{ title: "Shona — Join the waitlist" }, { name: "description", content: "Shona clothing repair, alterations and local tailor pickups in Nairobi." }, { property: "og:title", content: "Shona — Join the waitlist" }, { property: "og:description", content: "Shona clothing repair, alterations and local tailor pickups in Nairobi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

function Landing() {
  const [signedIn,setSignedIn]=useState(false);
  useEffect(()=>{supabase.auth.getUser().then(({data})=>setSignedIn(!!data.user));},[]);
  const navigate = useNavigate();
  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-14 pb-8">
        <div className="flex-1 flex flex-col">
          <div className="mb-8 flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
              <Scissors className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold tracking-tight">SHONA</span>
          </div>

          <h1 className="text-[2.4rem] leading-[1.1] font-bold tracking-tight">
            Fix your clothes <span className="text-primary">without leaving home</span>
          </h1>
          <p className="mt-4 text-base text-muted-foreground">Pickup. Repair. Delivery.</p>

          <div className="mt-10 grid gap-4">
            <FeatureRow icon={<Package className="h-5 w-5" />} title="We pick up" desc="From your door, on your schedule." />
            <FeatureRow icon={<Scissors className="h-5 w-5" />} title="Expert tailors" desc="Vetted, rated, trusted." />
            <FeatureRow icon={<Truck className="h-5 w-5" />} title="Delivered back" desc="Fixed and ready in 2–3 days." />
          </div>
        </div>

        <Button size="lg" className="h-14 text-base rounded-2xl mt-8" onClick={() => navigate({ to: signedIn ? "/tailors" : "/auth" })}>
          {signedIn ? 'Continue to Shona' : 'Sign Up'}
        </Button>

        <div className="mt-6 rounded-2xl border border-border/60 bg-secondary/50 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Work with Shona</div>
          <div className="mt-3 grid gap-3">
            <button
              type="button"
              onClick={() => navigate({ to: "/fundi" })}
              className="flex items-center gap-3 text-left"
            >
              <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Scissors className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold">Fundi dashboard</div>
                <div className="text-xs text-muted-foreground">Join as a tailor, see who is booking you.</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => navigate({ to: "/rider" })}
              className="flex items-center gap-3 text-left"
            >
              <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Bike className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold">Boda boda dashboard</div>
                <div className="text-xs text-muted-foreground">Join as a rider, get pickup jobs.</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </MobileFrame>
  );
}

function FeatureRow({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-4 rounded-2xl bg-secondary p-4">
      <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">{icon}</div>
      <div>
        <div className="font-semibold">{title}</div>
        <div className="text-sm text-muted-foreground">{desc}</div>
      </div>
    </div>
  );
}
