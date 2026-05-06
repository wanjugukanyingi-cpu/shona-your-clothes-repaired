import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, Camera } from "lucide-react";
import { getState, setState } from "@/lib/prototype-store";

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

const ISSUE_DROPDOWN = [
  "Zip replacement",
  "Tear / hole repair",
  "Button replacement",
  "Seam stitching",
  "Hemming",
  "Minor resizing",
  "Other",
];

function Item() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const initial = getState();
  const [photo, setPhoto] = useState<string | null>(initial.photoDataUrl);
  const [issue, setIssue] = useState<string>(initial.issues?.[0] ?? "");
  const [desc, setDesc] = useState(initial.description);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhotoError(null);

    // Reject low-quality: too small file (likely blurry/low-res) or low resolution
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
      photoDataUrl: photo,
      issues: [issue],
      description: desc,
      measurements: {},
    });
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

        {/* 1. Image upload — ~30% screen height */}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="mt-6 w-full h-[30dvh] rounded-2xl border-2 border-dashed border-border bg-secondary flex flex-col items-center justify-center gap-2 overflow-hidden"
        >
          {photo ? (
            <img src={photo} alt="Item preview" className="h-full w-full object-cover" />
          ) : (
            <>
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Camera className="h-6 w-6 text-primary" />
              </div>
              <div className="text-sm font-medium">Upload photo of item</div>
              <div className="text-xs text-muted-foreground">Required — clear, well-lit photo</div>
            </>
          )}
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhoto} />
        {photoError && <p className="mt-2 text-xs text-destructive">{photoError}</p>}

        {/* 2. Issue dropdown */}
        <div className="mt-6">
          <label className="text-sm font-medium mb-2 block">What needs fixing?</label>
          <Select value={issue} onValueChange={setIssue}>
            <SelectTrigger className="rounded-xl h-12">
              <SelectValue placeholder="Select an issue" />
            </SelectTrigger>
            <SelectContent>
              {ISSUE_DROPDOWN.map((opt) => (
                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* 3. Desired outcome */}
        <div className="mt-6">
          <label className="text-sm font-medium mb-2 block">How would you like it fixed?</label>
          <Textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value.slice(0, 500))}
            placeholder="Be specific. Add measurements if needed."
            className="rounded-xl min-h-[100px] resize-none"
          />
          <p className="mt-1 text-xs text-muted-foreground">Be specific. Add measurements if needed.</p>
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
