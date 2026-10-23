import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, Camera, ShieldCheck, Sun, Maximize2 } from "lucide-react";
import {
  getState,
  setState,
  ISSUE_OPTIONS,
  LOCATION_OPTIONS,
  commitDraftGarment,
} from "@/lib/prototype-store";

export const Route = createFileRoute("/_authenticated/item")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.waitlistJoined) throw redirect({ to: "/landing" });
    if (!s.selectedTailorId) throw redirect({ to: "/tailors" });
  },
  component: Item,
  head: () => ({ meta: [{ title: "Add Garment — Shona" }] }),
});

function Item() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const initial = getState();
  const isAdditional = initial.garments.length > 0;
  const [photo, setPhoto] = useState<string | null>(initial.draftPhoto);
  const [issue, setIssue] = useState<string>(initial.draftIssue);
  const [location, setLocation] = useState<string>(initial.draftLocation);
  const [notes, setNotes] = useState(initial.draftNotes);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhotoError(null);
    if (f.size < 20 * 1024) {
      setPhotoError("Image looks low quality. Please upload a clearer photo.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        if (img.width < 400 || img.height < 400) {
          setPhotoError("Image resolution is too low. Please upload a clearer photo.");
          return;
        }
        setPhoto(dataUrl);
      };
      img.onerror = () => setPhotoError("Could not read image. Try another photo.");
      img.src = dataUrl;
    };
    reader.readAsDataURL(f);
  };

  const canContinue = !!photo && !!issue;

  const cont = () => {
    if (!canContinue) return;
    setState({
      draftPhoto: photo,
      draftIssue: issue,
      draftLocation: location,
      draftNotes: notes,
    });
    commitDraftGarment();
    navigate({ to: "/batch-review" });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link
          to={isAdditional ? "/batch-review" : "/map-view"}
          search={isAdditional ? undefined : { nearest: undefined }}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">
          {isAdditional ? "Add Another Garment" : "Add Garment"}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {isAdditional
            ? `Garment ${initial.garments.length + 1} for this pickup.`
            : "Tell us about the piece you'd like cared for."}
        </p>

        {/* Image upload */}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="mt-6 w-full h-[28dvh] rounded-2xl border-2 border-dashed border-border bg-secondary flex flex-col items-center justify-center gap-2 overflow-hidden relative"
        >
          {photo ? (
            <img src={photo} alt="Garment preview" className="h-full w-full object-cover" />
          ) : (
            <>
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Camera className="h-6 w-6 text-primary" />
              </div>
              <div className="text-sm font-medium">Upload photo of garment</div>
              <div className="text-xs text-muted-foreground">Required</div>
            </>
          )}
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhoto} />
        {photoError && <p className="mt-2 text-xs text-destructive">{photoError}</p>}

        {/* Photo guidance */}
        <div className="mt-3 rounded-xl bg-secondary/60 p-3 space-y-1.5">
          <Tip icon={<Sun className="h-3.5 w-3.5" />}>Use clear, natural lighting</Tip>
          <Tip icon={<Maximize2 className="h-3.5 w-3.5" />}>Capture the full garment in frame</Tip>
          <Tip icon={<ShieldCheck className="h-3.5 w-3.5" />}>Photos protect your garment and improve repair accuracy</Tip>
        </div>

        {/* Step 1 — issue */}
        <Section step="1" label="What needs fixing?">
          <Chips options={ISSUE_OPTIONS} value={issue} onChange={setIssue} />
        </Section>

        {/* Step 2 — location */}
        <Section step="2" label="Where is the issue?">
          <Chips options={LOCATION_OPTIONS} value={location} onChange={setLocation} />
        </Section>

        {/* Step 3 — notes */}
        <Section step="3" label="Anything else? (optional)">
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value.slice(0, 500))}
            placeholder="Add measurements or specific instructions."
            className="rounded-xl min-h-[90px] resize-none"
          />
        </Section>

        <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Protected by the Shona Quality Guarantee
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-bottom-bar px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
          <Button size="lg" disabled={!canContinue} onClick={cont} className="w-full h-14 rounded-2xl text-base">
            Continue
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}

function Tip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <span className="text-primary">{icon}</span>
      {children}
    </div>
  );
}

function Section({ step, label, children }: { step: string; label: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
          {step}
        </span>
        <label className="text-sm font-semibold">{label}</label>
      </div>
      {children}
    </div>
  );
}

function Chips({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`px-3.5 py-2 rounded-full text-sm font-medium border transition-colors ${
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
