import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MobileFrame } from "@/components/MobileFrame";
import { Home, Scissors, Truck } from "lucide-react";
import { setState } from "@/lib/prototype-store";
import { AdminEntranceCard } from "@/components/AdminEntranceCard";

export const Route = createFileRoute("/_authenticated/onboarding")({
  component: Onboarding,
  head: () => ({ meta: [{ title: "Welcome to Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "Welcome to Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

const SLIDES = [
  { icon: Home, title: "Fix clothes without leaving the house", desc: "Book a repair from your couch. We handle the rest." },
  { icon: Scissors, title: "Expert tailors near you", desc: "Vetted professionals — every stitch backed by our quality guarantee." },
  { icon: Truck, title: "We pick up and deliver", desc: "Door-to-door pickup and delivery, in 2–3 days." },
];

function Onboarding() {
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const slide = SLIDES[i];
  const Icon = slide.icon;
  const last = i === SLIDES.length - 1;

  const choose = (serviceType: 'repair' | 'alteration') => { setState({serviceType}); navigate({to:'/tailors'}); };
  const next = () => setI(Math.min(i + 1,2));

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-8">
        <div className="flex justify-end">
          <button onClick={() => setI(2)} className="text-sm text-muted-foreground">
            Skip
          </button>
        </div>
        <AdminEntranceCard className="mt-4" />

        <div className="flex-1 flex flex-col items-center justify-center text-center animate-fade-in" key={i}>
          <div className="h-28 w-28 rounded-3xl bg-primary/10 flex items-center justify-center mb-8">
            <Icon className="h-14 w-14 text-primary" strokeWidth={1.8} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight max-w-xs">{slide.title}</h1>
          <p className="mt-4 text-muted-foreground max-w-xs">{slide.desc}</p>
        </div>

        <div className="flex justify-center gap-2 mb-6">
          {SLIDES.map((_, idx) => (
            <div key={idx} className={`h-1.5 rounded-full transition-all ${idx === i ? "w-8 bg-primary" : "w-1.5 bg-muted"}`} />
          ))}
        </div>

        {last ? <div className="grid grid-cols-2 gap-3"><Button size="lg" className="h-14 rounded-2xl text-base" onClick={()=>choose('repair')}>Repair</Button><Button size="lg" variant="outline" className="h-14 rounded-2xl text-base" onClick={()=>choose('alteration')}>Alteration</Button></div> : <Button size="lg" className="h-14 rounded-2xl text-base" onClick={next}>Next</Button>}
      </div>
    </MobileFrame>
  );
}
