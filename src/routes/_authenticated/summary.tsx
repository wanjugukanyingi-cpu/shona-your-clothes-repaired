import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useState } from 'react';
import {Input} from '@/components/ui/input';
import { useServerFn } from '@tanstack/react-start';
import { saveBooking } from '@/lib/cloud.functions';
import { uploadPrivateImage } from '@/lib/cloud-client';
import { setState } from '@/lib/prototype-store';
import { toast } from 'sonner';
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, ShieldCheck, Clock, Star, MapPin, Check, X, CalendarDays } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  getState,
  TAILORS,
  priceForGarments,
  priceForIssue,
  deliveryFor,
  commitOrder,
} from "@/lib/prototype-store";

export const Route = createFileRoute("/_authenticated/summary")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.garments || s.garments.length === 0) throw redirect({ to: "/item" });
    if (!s.pickupDate || !s.deliveryDate || !s.pickupTime || !s.deliveryTime) {
      throw redirect({ to: "/schedule" });
    }
  },
  component: Summary,
  head: () => ({ meta: [{ title: "Order summary — Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "Order summary — Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

function formatTime(t: string | null) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hr = ((h + 11) % 12) + 1;
  return `${hr}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function Summary() {
  const [busy,setBusy]=useState(false);
  const [contact,setContact]=useState({name:getState().customerName,phone:getState().customerPhone,address:getState().pickupAddress,area:getState().pickupNeighborhood});
  const [location,setLocation]=useState<{lat:number;lng:number}|null>(getState().pickupLat!=null&&getState().pickupLng!=null?{lat:getState().pickupLat as number,lng:getState().pickupLng as number}:null);
  const save=useServerFn(saveBooking);
  const navigate = useNavigate();
  const s = getState();
  const tailor = s.selectedTailor;
  const repair = priceForGarments(s.garments);
  const delivery = 200;
  const total = repair + delivery;
  const pickupDate = s.pickupDate ? new Date(s.pickupDate) : null;
  const deliveryDate = s.deliveryDate ? new Date(s.deliveryDate) : null;

  const confirm = async () => {
    if(busy || !s.selectedTailorId || !s.pickupDate || !s.deliveryDate || !s.pickupTime || !s.deliveryTime || !location) return;
    setBusy(true);
    const key=s.submissionKey ?? crypto.randomUUID();
    setState({submissionKey:key});
    try {
      const garments=await Promise.all(s.garments.map(async(g,i)=>({issue:g.issue,location:g.location,notes:g.notes,image_path:g.imagePaths?.[0] ?? await uploadPrivateImage(g.photoDataUrl,key,i),image_paths:g.imagePaths,brief:g.repairBrief})));
      setState({customerName:contact.name,customerPhone:normalizePhone(contact.phone),pickupAddress:contact.address,pickupNeighborhood:contact.area,pickupLat:location.lat,pickupLng:location.lng});
      const id=await save({data:{key,tailorId:s.selectedTailorId,serviceType:s.serviceType,pickupDate:s.pickupDate,deliveryDate:s.deliveryDate,pickupTime:s.pickupTime,deliveryTime:s.deliveryTime,customerName:contact.name,customerPhone:normalizePhone(contact.phone),pickupAddress:contact.address,neighborhood:contact.area,pickupLat:location.lat,pickupLng:location.lng,garments}});
      setState({orderId:id});
      await navigate({to:'/confirmation'});
    } catch(e) { toast.error(e instanceof Error ? e.message : 'Your booking could not be saved.'); }
    finally {setBusy(false);}
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/schedule" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Order summary</h1>
        <section className="mt-6 space-y-3 border-y border-border py-5"><h2 className="font-semibold">Pickup details</h2>{([['name','Your name'],['phone','Phone (+254…)'],['address','Pickup address'],['area','Neighbourhood']] as const).map(([key,label])=><label key={key} className="block text-sm">{label}<Input className="mt-1" value={contact[key]} onChange={e=>setContact({...contact,[key]:e.target.value})} autoComplete={key==='phone'?'tel':key==='name'?'name':'off'}/></label>)}<Button variant="outline" onClick={()=>navigator.geolocation.getCurrentPosition(p=>setLocation({lat:p.coords.latitude,lng:p.coords.longitude}),()=>toast.error('Allow location access at your pickup address.'),{enableHighAccuracy:true,timeout:10000})}><MapPin/>{location?'Pickup location selected · update':'Use current pickup location'}</Button><p className="text-xs text-muted-foreground">Only assigned providers see the contact details needed for your booking.</p></section>

        {tailor && (
          <div className="mt-6 rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Requested tailor · subject to verification</div>
            <div className="mt-1 font-semibold text-lg">{tailor.name}</div>
            <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Approved fundi
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {tailor.distanceKm} km away
              </span>
            </div>
          </div>
        )}

        <div className="mt-4 rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="text-xs uppercase tracking-wide text-muted-foreground mb-3">
            Garments ({s.garments.length})
          </div>
          <div className="space-y-3">
            {s.garments.map((g, i) => (
              <div key={g.id} className="flex items-center gap-3">
                <img src={g.photoDataUrl} alt={`Garment ${i + 1}`} className="h-14 w-14 rounded-xl object-cover" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{g.issue}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {g.location || "—"}{g.notes ? ` · ${g.notes}` : ""}
                  </div>
                </div>
                <div className="text-sm font-semibold">KES {priceForIssue(g.issue)}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="flex items-center gap-2 text-sm font-semibold mb-3">
            <CalendarDays className="h-4 w-4 text-primary" /> Schedule
          </div>
          {pickupDate && (
            <Row
              label="Preferred pickup"
              value={`${pickupDate.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · ${formatTime(s.pickupTime)}`}
            />
          )}
          {deliveryDate && (
            <>
              <div className="my-2 h-px bg-border" />
              <Row
                label="Preferred delivery"
                value={`${deliveryDate.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · ${formatTime(s.deliveryTime)}`}
              />
            </>
          )}
          <div className="mt-3 text-xs text-muted-foreground">We'll do our best to match your selected schedule.</div>
        </div>

        <div className="mt-4 rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-card)" }}>
          <Row label={`Repair (${s.garments.length} ${s.garments.length === 1 ? "piece" : "pieces"})`} value={`KES ${repair}`} />
          <div className="my-3 h-px bg-border" />
          <Row label="Pickup & delivery" value={`KES ${delivery}`} />
          <div className="my-3 h-px bg-border" />
          <Row label="Estimated total" value={`KES ${total}`} bold />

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
        <div className="mobile-bottom-bar px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
            {(() => { const missing = [contact.name.trim().length<2&&'your name', !/^\+[1-9]\d{7,14}$/.test(normalizePhone(contact.phone))&&'a valid phone number', contact.address.trim().length<5&&'pickup address', contact.area.trim().length<2&&'neighbourhood', !location&&'your location (tap Use current pickup location)'].filter(Boolean); return missing.length ? <p className="mb-2 rounded-xl bg-background px-3 py-2 text-center text-sm text-muted-foreground">To confirm, add {missing.join(', ')} above.</p> : null; })()}
            <Button size="lg" disabled={busy||!location||contact.name.trim().length<2||!/^\+[1-9]\d{7,14}$/.test(normalizePhone(contact.phone))||contact.address.trim().length<5||contact.area.trim().length<2} onClick={confirm} className="w-full h-14 rounded-2xl text-base">
            {busy ? 'Saving your request…' : 'Confirm Booking'}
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

function normalizePhone(raw: string) {
  const d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) return d;
  if (/^0[17]\d{8}$/.test(d)) return "+254" + d.slice(1);
  if (/^[17]\d{8}$/.test(d)) return "+254" + d;
  return "+" + d;
}
