import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Camera, ImagePlus, RotateCcw, Trash2, Sun, Shirt, Maximize2 } from "lucide-react";

/** Resize any image source to a JPEG data URL (max 1280px). Nothing is uploaded here. */
function toJpeg(src: CanvasImageSource, w: number, h: number) {
  const scale = Math.min(1, 1280 / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  c.getContext("2d")!.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85);
}

export function GuidedCamera({ photo, onChange }: { photo: string | null; onChange: (p: string | null) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLive(false);
  };
  useEffect(() => stop, []);

  const start = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) { fileRef.current?.click(); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = s;
      setLive(true);
      requestAnimationFrame(() => { if (videoRef.current) { videoRef.current.srcObject = s; void videoRef.current.play(); } });
    } catch {
      setError("Camera not available. Choose a photo instead.");
    }
  };

  const snap = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const url = toJpeg(v, v.videoWidth, v.videoHeight);
    stop();
    onChange(url);
  };

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setError(null);
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setError("Choose a JPG, PNG or WebP photo."); return; }
    const img = new Image();
    const objectUrl = URL.createObjectURL(f);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (img.width < 400 || img.height < 400) { setError("This photo is too small. Take another photo."); return; }
      onChange(toJpeg(img, img.width, img.height));
    };
    img.onerror = () => setError("Could not read this photo. Try another one.");
    img.src = objectUrl;
  };

  return (
    <div className="mt-6">
      {live && (
        <div className="fixed inset-0 z-50 flex flex-col bg-foreground">
          <div className="relative flex-1 overflow-hidden">
            <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
            {/* Large framing guide: works for flat or worn garments */}
            <div className="pointer-events-none absolute inset-x-[6%] top-[12%] bottom-[30%]">
              <Corner className="left-0 top-0 border-l-4 border-t-4 rounded-tl-2xl" />
              <Corner className="right-0 top-0 border-r-4 border-t-4 rounded-tr-2xl" />
              <Corner className="left-0 bottom-0 border-l-4 border-b-4 rounded-bl-2xl" />
              <Corner className="right-0 bottom-0 border-r-4 border-b-4 rounded-br-2xl" />
            </div>
            <div className="absolute top-4 inset-x-4 rounded-xl bg-foreground/70 px-3 py-2 text-center text-sm font-semibold text-background">
              Fill the frame with the part that needs fixing
            </div>
            <div className="absolute bottom-3 inset-x-4 rounded-xl bg-foreground/70 p-3 space-y-1.5 text-xs text-background">
              <Tip icon={<Shirt className="h-3.5 w-3.5" />}>Lay it flat or wear it — both are fine.</Tip>
              <Tip icon={<Maximize2 className="h-3.5 w-3.5" />}>Move close to the tear, zip, seam or hem.</Tip>
              <Tip icon={<Sun className="h-3.5 w-3.5" />}>Use good light. Avoid shadows.</Tip>
              <Tip icon={<RotateCcw className="h-3.5 w-3.5" />}>No faces, screens or documents.</Tip>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 bg-foreground p-4 pb-8">
            <Button type="button" variant="outline" className="h-14 rounded-xl" onClick={stop}>Cancel</Button>
            <Button type="button" className="h-14 rounded-xl" onClick={snap}><Camera className="h-5 w-5" /> Take photo</Button>
          </div>
        </div>
      )}

      <div className="relative w-full h-[34dvh] rounded-2xl overflow-hidden border-2 border-dashed border-border bg-secondary">
        {photo ? (
          <img src={photo} alt="Your garment photo" className="h-full w-full object-contain bg-secondary" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <Shirt className="h-16 w-16 text-primary/70" strokeWidth={1} />
            <div className="text-sm font-medium">Photograph the part that needs fixing.</div>
            <div className="text-xs text-muted-foreground">Lay it flat or wear it · garment photos only</div>
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {photo ? (
          <>
            <Button type="button" variant="outline" className="h-12 rounded-xl" onClick={() => { onChange(null); void start(); }}>
              <RotateCcw className="h-4 w-4" /> Retake
            </Button>
            <Button type="button" variant="outline" className="h-12 rounded-xl" onClick={() => onChange(null)}>
              <Trash2 className="h-4 w-4" /> Delete photo
            </Button>
          </>
        ) : (
          <>
            <Button type="button" className="h-12 rounded-xl" onClick={start}><Camera className="h-4 w-4" /> Open camera</Button>
            <Button type="button" variant="outline" className="h-12 rounded-xl" onClick={() => fileRef.current?.click()}>
              <ImagePlus className="h-4 w-4" /> Choose photo
            </Button>
          </>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}

function Corner({ className }: { className: string }) {
  return <span className={`absolute h-12 w-12 border-primary ${className}`} />;
}

function Tip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return <div className="flex items-center gap-2"><span className="text-primary">{icon}</span>{children}</div>;
}

function Tip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return <div className="flex items-center gap-2"><span className="text-primary">{icon}</span>{children}</div>;
}
