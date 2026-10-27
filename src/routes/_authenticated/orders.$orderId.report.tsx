import { createFileRoute, Link, useNavigate, notFound } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { MobileFrame } from "@/components/MobileFrame";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Camera, Check, X, ShieldCheck, Sparkles, ChevronRight } from "lucide-react";
import { readOrders, saveSupport } from "@/lib/cloud.functions";
import { uploadPrivateImage } from "@/lib/cloud-client";
import { COMPLAINT_TYPES, type ComplaintType, type Order } from "@/lib/prototype-store";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/orders/$orderId/report")({
  component: RequestSupport,
  loader: async ({ params }) => {
    const orders = await readOrders();
    const order = orders.find((o) => o.id === params.orderId);
    if (!order) throw notFound();
    return { order };
  },
  head: () => ({ meta: [{ title: "Request Support — Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "Request Support — Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

type Step = 1 | 2 | 3 | 4 | 5;

function RequestSupport() {
  const { order } = Route.useLoaderData();
  const orderId = order.id;
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>(1);
  const [type, setType] = useState<ComplaintType | null>(null);
  const [desc, setDesc] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const onFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => setImages((prev) => [...prev, reader.result as string]);
      reader.readAsDataURL(f);
    });
    e.target.value = "";
  };

  const submit = async () => {
    if (!type || busy) return;
    setBusy(true);
    try {
      const saved = await Promise.all(images.map((src, i) => uploadPrivateImage(src, orderId, 100 + i)));
      await saveSupport({ data: { orderId, concern: type, description: desc, images: saved } });
      setStep(5);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Your request could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const back = () => {
    if (step === 1 || step === 5) {
      navigate({ to: "/orders/$orderId", params: { orderId } });
    } else {
      setStep((s) => (s - 1) as Step);
    }
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        {step !== 5 && (
          <button onClick={back} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground self-start">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        )}

        {step !== 5 && (
          <div className="mb-4 flex items-center gap-1.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className={`h-1 flex-1 rounded-full transition-colors ${n <= step ? "bg-primary" : "bg-secondary"}`}
              />
            ))}
          </div>
        )}

        {step === 1 && (
          <Step1 type={type} setType={setType} onNext={() => setStep(2)} />
        )}
        {step === 2 && (
          <Step2
            images={images}
            onAdd={() => fileRef.current?.click()}
            onRemove={(i) => setImages((prev) => prev.filter((_, idx) => idx !== i))}
            onNext={() => setStep(3)}
          />
        )}
        {step === 3 && (
          <Step3 desc={desc} setDesc={setDesc} onNext={() => setStep(4)} />
        )}
        {step === 4 && (
          <Step4 order={order} type={type} desc={desc} images={images} onSubmit={submit} busy={busy} />
        )}
        {step === 5 && <Step5 onDone={() => navigate({ to: "/orders/$orderId", params: { orderId } })} />}

        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={onFiles} />
      </div>
    </MobileFrame>
  );
}

function Step1({ type, setType, onNext }: { type: ComplaintType | null; setType: (t: ComplaintType) => void; onNext: () => void }) {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Request Support</h1>
      <p className="mt-1 text-muted-foreground">What would you like help with?</p>

      <div className="mt-6 grid grid-cols-1 gap-2">
        {COMPLAINT_TYPES.map((t) => {
          const active = type === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setType(t.id)}
              className={`flex items-center justify-between p-4 rounded-2xl border text-sm font-medium transition-colors ${
                active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
              }`}
            >
              <span>{t.label}</span>
              {active ? <Check className="h-4 w-4" /> : <ChevronRight className="h-4 w-4 opacity-40" />}
            </button>
          );
        })}
      </div>

      <BottomBar>
        <Button size="lg" disabled={!type} onClick={onNext} className="w-full h-14 rounded-2xl text-base">
          Continue
        </Button>
      </BottomBar>
    </>
  );
}

function Step2({ images, onAdd, onRemove, onNext }: { images: string[]; onAdd: () => void; onRemove: (i: number) => void; onNext: () => void }) {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Share after-repair photos</h1>
      <p className="mt-1 text-muted-foreground">Photos help us review your request fairly and accurately.</p>

      <div className="mt-6 grid grid-cols-3 gap-2">
        {images.map((src, i) => (
          <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-secondary">
            <img src={src} alt={`Evidence ${i + 1}`} className="h-full w-full object-cover" />
            <button
              onClick={() => onRemove(i)}
              className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/70 text-white grid place-items-center"
              aria-label="Remove image"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        <button
          onClick={onAdd}
          className="aspect-square rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 text-muted-foreground"
        >
          <Camera className="h-5 w-5" />
          <span className="text-xs">Add photo</span>
        </button>
      </div>

      <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
        <span>Photos protect both you and your tailor — and help us resolve quickly.</span>
      </div>

      <BottomBar>
        <Button size="lg" disabled={images.length === 0} onClick={onNext} className="w-full h-14 rounded-2xl text-base">
          Continue
        </Button>
      </BottomBar>
    </>
  );
}

function Step3({ desc, setDesc, onNext }: { desc: string; setDesc: (v: string) => void; onNext: () => void }) {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Tell us more</h1>
      <p className="mt-1 text-muted-foreground">Optional — adds context for our review.</p>
      <div className="mt-6">
        <Textarea
          value={desc}
          onChange={(e) => setDesc(e.target.value.slice(0, 600))}
          placeholder="Describe what went wrong with the repair."
          className="rounded-xl min-h-[140px] resize-none"
        />
      </div>
      <BottomBar>
        <Button size="lg" onClick={onNext} className="w-full h-14 rounded-2xl text-base">
          Continue
        </Button>
      </BottomBar>
    </>
  );
}

function Step4({
  order,
  type,
  desc,
  images,
  onSubmit,
  busy,
}: {
  order: Order;
  type: ComplaintType | null;
  desc: string;
  images: string[];
  onSubmit: () => void;
  busy: boolean;
}) {
  const typeLabel = COMPLAINT_TYPES.find((c) => c.id === type)?.label ?? "—";
  const beforeImages = order.garments.map((g) => g.photoDataUrl).filter(Boolean) as string[];
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Review your request</h1>
      <p className="mt-1 text-muted-foreground">Take a moment to confirm everything looks right.</p>

      <div className="mt-6 rounded-2xl border border-border bg-card p-5 space-y-3" style={{ boxShadow: "var(--shadow-card)" }}>
        <Row label="Order ID" value={order.id} />
        <div className="h-px bg-border" />
        <Row label="Original request" value={order.issues.join(", ") || "—"} />
        <div className="h-px bg-border" />
        <Row label="Concern" value={typeLabel} />
      </div>

      <div className="mt-4">
        <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Before pickup</div>
        <ImageStrip images={beforeImages} empty="No before images" />
      </div>

      <div className="mt-4">
        <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">After repair</div>
        <ImageStrip images={images} empty="No after images" />
      </div>

      {desc && (
        <div className="mt-4 rounded-2xl border border-border bg-card p-4 text-sm" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Your note</div>
          {desc}
        </div>
      )}

      <BottomBar>
        <Button size="lg" disabled={busy} onClick={onSubmit} className="w-full h-14 rounded-2xl text-base">
          {busy ? "Submitting…" : "Submit request"}
        </Button>
      </BottomBar>
    </>
  );
}

function Step5({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center pt-10">
      <div className="h-16 w-16 rounded-full bg-primary/10 grid place-items-center text-primary mb-5">
        <Sparkles className="h-7 w-7" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight">Request received</h1>
      <p className="mt-2 text-muted-foreground max-w-xs">
        Your request has been submitted for review. Shona typically responds within 24–48 hours.
      </p>
      <div className="mt-6 flex items-center gap-2 rounded-full bg-primary/10 text-primary px-4 py-2 text-sm font-medium">
        <ShieldCheck className="h-4 w-4" /> Protected by the Shona Quality Guarantee
      </div>
      <BottomBar>
        <Button size="lg" onClick={onDone} className="w-full h-14 rounded-2xl text-base">
          Back to order
        </Button>
      </BottomBar>
    </div>
  );
}

function ImageStrip({ images, empty }: { images: string[]; empty: string }) {
  if (images.length === 0) {
    return <div className="text-sm text-muted-foreground">{empty}</div>;
  }
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {images.map((src, i) => (
        <img
          key={i}
          src={src}
          alt={`img ${i + 1}`}
          className="h-20 w-20 rounded-xl object-cover shrink-0 border border-border"
        />
      ))}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}

function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0">
      <div className="mobile-bottom-bar px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
        {children}
      </div>
    </div>
  );
}
