import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, Camera, Check } from "lucide-react";
import { getState, setState, ISSUE_OPTIONS, type Measurements } from "@/lib/prototype-store";

export const Route = createFileRoute("/item")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.waitlistJoined) throw redirect({ to: "/landing" });
    if (!s.selectedTailorId) throw redirect({ to: "/tailors" });
  },
  component: Item,
  head: () => ({ meta: [{ title: "Item Description — Shona" }] }),
});

function Item() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const initial = getState();
  const [photo, setPhoto] = useState<string | null>(initial.photoDataUrl);
  const [issues, setIssues] = useState<string[]>(initial.issues || []);
  const [desc, setDesc] = useState(initial.description);
  const [m, setM] = useState<Measurements>(initial.measurements || {});

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result as string);
    reader.readAsDataURL(f);
  };

  const toggleIssue = (opt: string) => {
    setIssues((prev) => (prev.includes(opt) ? prev.filter((p) => p !== opt) : [...prev, opt]));
  };

  const canContinue = !!photo && issues.length > 0;

  const cont = () => {
    if (!canContinue) return;
    setState({ photoDataUrl: photo, issues, description: desc, measurements: m });
    navigate({ to: "/schedule" });
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-28">
        <Link to="/map-view" search={{ nearest: undefined }} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Item Description</h1>
        <p className="mt-1 text-muted-foreground">Tell us about the item you need fixed.</p>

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
          <div className="text-sm font-medium mb-3">
            Issues <span className="text-muted-foreground font-normal">(select all that apply)</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {ISSUE_OPTIONS.map((opt) => {
              const active = issues.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleIssue(opt)}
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
          <div className="text-sm font-medium mb-2">
            Describe the issue <span className="text-muted-foreground font-normal">(optional)</span>
          </div>
          <Textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value.slice(0, 500))}
            placeholder="e.g. Small tear near the back pocket, about 3cm long."
            className="rounded-xl min-h-[100px] resize-none"
          />
        </div>

        <div className="mt-6">
          <div className="text-sm font-medium mb-2">
            Measurements <span className="text-muted-foreground font-normal">(optional, cm)</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(["chest", "waist", "length", "sleeve"] as const).map((k) => (
              <div key={k}>
                <label className="text-xs text-muted-foreground capitalize">{k}</label>
                <Input
                  inputMode="numeric"
                  value={m[k] ?? ""}
                  onChange={(e) => setM({ ...m, [k]: e.target.value })}
                  placeholder="—"
                  className="rounded-xl mt-1"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0">
        <div className="mobile-bottom-bar px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background to-background/0">
          <Button size="lg" disabled={!canContinue} onClick={cont} className="w-full h-14 rounded-2xl text-base">
            Continue to Scheduling
          </Button>
        </div>
      </div>
    </MobileFrame>
  );
}
