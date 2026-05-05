import { createFileRoute, Link, useNavigate, notFound } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { MobileFrame } from "@/components/MobileFrame";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Camera, Check, X } from "lucide-react";
import { getOrder, submitComplaint, type ComplaintType } from "@/lib/prototype-store";
import { toast } from "sonner";

export const Route = createFileRoute("/orders/$orderId/report")({
  component: ReportIssue,
  loader: ({ params }) => {
    const o = getOrder(params.orderId);
    if (!o) throw notFound();
    return null;
  },
  head: () => ({ meta: [{ title: "Report an issue — Shona" }] }),
});

const TYPES: { id: ComplaintType; label: string }[] = [
  { id: "poor_quality", label: "Poor quality" },
  { id: "wrong_repair", label: "Wrong repair" },
  { id: "damaged_item", label: "Damaged item" },
];

function ReportIssue() {
  const { orderId } = Route.useParams();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<ComplaintType | null>(null);
  const [desc, setDesc] = useState("");
  const [images, setImages] = useState<string[]>([]);

  const onFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => setImages((prev) => [...prev, reader.result as string]);
      reader.readAsDataURL(f);
    });
    e.target.value = "";
  };

  const canSubmit = !!type && images.length > 0;

  const submit = () => {
    if (!type || images.length === 0) return;
    submitComplaint(orderId, {
      type,
      description: desc,
      imageDataUrls: images,
      submittedAt: new Date().toISOString(),
    });
    toast.success("Complaint submitted. We'll review within 3–5 business days.");
    navigate({ to: "/orders/$orderId", params: { orderId } });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link
          to="/orders/$orderId"
          params={{ orderId }}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Report an Issue</h1>
        <p className="mt-1 text-muted-foreground">Help us make it right.</p>

        <div className="mt-6">
          <div className="text-sm font-medium mb-3">Issue type</div>
          <div className="grid grid-cols-1 gap-2">
            {TYPES.map((t) => {
              const active = type === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setType(t.id)}
                  className={`flex items-center justify-between p-4 rounded-xl border text-sm font-medium transition-colors ${
                    active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
                  }`}
                >
                  <span>{t.label}</span>
                  {active && <Check className="h-4 w-4" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <div className="text-sm font-medium mb-2">
            Photos <span className="text-muted-foreground font-normal">(required)</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {images.map((src, i) => (
              <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-secondary">
                <img src={src} alt={`Evidence ${i + 1}`} className="h-full w-full object-cover" />
                <button
                  onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/70 text-white grid place-items-center"
                  aria-label="Remove image"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            <button
              onClick={() => fileRef.current?.click()}
              className="aspect-square rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 text-muted-foreground"
            >
              <Camera className="h-5 w-5" />
              <span className="text-xs">Add photo</span>
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={onFiles} />
        </div>

        <div className="mt-6">
          <div className="text-sm font-medium mb-2">
            Description <span className="text-muted-foreground font-normal">(optional)</span>
          </div>
          <Textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value.slice(0, 500))}
            placeholder="What went wrong?"
            className="rounded-xl min-h-[110px] resize-none"
          />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-bottom-bar px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
          <Button size="lg" disabled={!canSubmit} onClick={submit} className="w-full h-14 rounded-2xl text-base">
            Submit complaint
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}
