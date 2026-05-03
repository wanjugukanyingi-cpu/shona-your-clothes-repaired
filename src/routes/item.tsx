import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, Camera, Check } from "lucide-react";
import { getState, setState } from "@/lib/prototype-store";

export const Route = createFileRoute("/item")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.waitlistJoined) throw redirect({ to: "/landing" });
    if (!s.selectedTailorId) throw redirect({ to: "/tailors" });
  },
  component: Item,
  head: () => ({ meta: [{ title: "What needs fixing? — Shona" }] }),
});

const ISSUES = [
  "Repair tear/hole",
  "Replace zipper",
  "Adjust size",
  "Hem clothing",
  "Fix seam",
  "Button replacement",
  "General alteration",
];

function Item() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(getState().photoDataUrl);
  const [issue, setIssue] = useState<string | null>(getState().issue);
  const [desc, setDesc] = useState(getState().description);

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result as string);
    reader.readAsDataURL(f);
  };

  const canContinue = !!photo && !!issue;

  const cont = () => {
    setState({ photoDataUrl: photo, issue, description: desc });
    navigate({ to: "/confirm-condition" });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/tailors" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">What needs fixing?</h1>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="mt-6 w-full aspect-[4/3] rounded-2xl border-2 border-dashed border-border bg-secondary flex flex-col items-center justify-center gap-2 overflow-hidden"
        >
          {photo ? (
            <img src={photo} alt="Item" className="h-full w-full object-cover" />
          ) : (
            <>
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Camera className="h-6 w-6 text-primary" />
              </div>
              <div className="text-sm font-medium">Upload photo of item</div>
              <div className="text-xs text-muted-foreground">Required — tap to add a clear photo</div>
            </>
          )}
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhoto} />

        <div className="mt-6">
          <div className="text-sm font-medium mb-3">Service type</div>
          <div className="grid grid-cols-2 gap-3">
            {ISSUES.map((opt) => {
              const active = issue === opt;
              return (
                <button
                  key={opt}
                  onClick={() => setIssue(opt)}
                  className={`min-h-12 px-3 py-2 rounded-xl border text-sm font-medium transition-colors flex items-center justify-center gap-2 text-center ${
                    active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
                  }`}
                >
                  {active && <Check className="h-4 w-4 shrink-0" />}
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <div className="text-sm font-medium mb-2">Describe the issue <span className="text-muted-foreground font-normal">(optional)</span></div>
          <Textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value.slice(0, 500))}
            placeholder="e.g. Small tear near the back pocket, about 3cm long."
            className="rounded-xl min-h-[110px] resize-none"
          />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-frame px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
          <Button size="lg" disabled={!canContinue} onClick={cont} className="w-full h-14 rounded-2xl text-base">
            Continue
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}
