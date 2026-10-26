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
      <div className="relative w-full h-[34dvh] rounded-2xl overflow-hidden border-2 border-dashed border-border bg-secondary">
        {photo ? (
          <img src={photo} alt="Your garment photo" className="h-full w-full object-contain bg-secondary" />
        ) : live ? (
          <>
            <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
            {/* Garment outline guide */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <Shirt className="h-[70%] w-[70%] text-primary-foreground/80 drop-shadow" strokeWidth={0.6} />
            </div>
            <div className="absolute top-2 inset-x-2 rounded-lg bg-foreground/60 px-3 py-1.5 text-center text-xs font-medium text-background">
              Place your garment here.
            </div>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <Shirt className="h-16 w-16 text-primary/70" strokeWidth={1} />
            <div className="text-sm font-medium">Place your garment on a clean, flat surface.</div>
            <div className="text-xs text-muted-foreground">Required · garment photos only</div>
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
        ) : live ? (
          <>
            <Button type="button" className="h-12 rounded-xl" onClick={snap}><Camera className="h-4 w-4" /> Take photo</Button>
            <Button type="button" variant="outline" className="h-12 rounded-xl" onClick={stop}>Cancel</Button>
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

      <div className="mt-3 rounded-xl bg-secondary/60 p-3 space-y-1.5 text-xs text-muted-foreground">
        <Tip icon={<Sun className="h-3.5 w-3.5" />}>Use good light. Avoid shadows.</Tip>
        <Tip icon={<Shirt className="h-3.5 w-3.5" />}>Show the part that needs fixing.</Tip>
        <Tip icon={<Maximize2 className="h-3.5 w-3.5" />}>Keep the whole garment in the picture.</Tip>
        <Tip icon={<RotateCcw className="h-3.5 w-3.5" />}>Take another photo if this one is unclear.</Tip>
      </div>
    </div>
  );
}

function Tip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return <div className="flex items-center gap-2"><span className="text-primary">{icon}</span>{children}</div>;
}
