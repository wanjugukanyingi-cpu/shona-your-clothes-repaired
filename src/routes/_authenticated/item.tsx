import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MobileFrame } from "@/components/MobileFrame";
import { GuidedCamera } from "@/components/GuidedCamera";
import { ArrowLeft, ShieldCheck, Sparkles, Phone, MessageSquare, Loader2 } from "lucide-react";
import {
  getState,
  setState,
  ISSUE_OPTIONS,
  LOCATION_OPTIONS,
  GARMENT_TYPES,
  FABRIC_TYPES,
  TAILORS,
  commitDraftGarment,
} from "@/lib/prototype-store";
import { checkGarmentPhoto, type GarmentCheck } from "@/lib/garment-ai.functions";
import { unwrapClient } from "@/lib/cloud.functions";

const checkPhoto = unwrapClient(checkGarmentPhoto);

export const Route = createFileRoute("/_authenticated/item")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getState();
    if (!s.selectedTailorId) throw redirect({ to: "/tailors" });
  },
  component: Item,
  head: () => ({ meta: [{ title: "Add Garment — Shona" }] }),
});

function Item() {
  const navigate = useNavigate();
  const initial = getState();
  const isAdditional = initial.garments.length > 0;
  const tailor = TAILORS.find((t) => t.id === initial.selectedTailorId);
  const [photo, setPhoto] = useState<string | null>(initial.draftPhoto);
  const [garmentType, setGarmentType] = useState("");
  const [fabric, setFabric] = useState("");
  const [issue, setIssue] = useState<string>(initial.draftIssue);
  const [location, setLocation] = useState<string>(initial.draftLocation);
  const [note, setNote] = useState("");
  const [check, setCheck] = useState<GarmentCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [instruction, setInstruction] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const resetCheck = () => { setCheck(null); setInstruction(""); setConfirmed(false); setCheckError(null); };
  const changePhoto = (p: string | null) => { setPhoto(p); resetCheck(); };

  const runCheck = async () => {
    if (!photo) return;
    setChecking(true);
    setCheckError(null);
    try {
      const r = await checkPhoto({ data: { image: photo, garmentType, fabric, issue, location, note } });
      setCheck(r);
      if (!r.safe) setPhoto(null); // discard unsafe images immediately; never stored
      setInstruction(r.instruction);
      setConfirmed(false);
    } catch (e) {
      setCheckError(e instanceof Error ? e.message : "We could not check this photo. Please try again.");
    } finally {
      setChecking(false);
    }
  };

  const photoOk = !!photo && !!check && check.safe && check.garmentVisible;
  const canContinue = photoOk && !!garmentType && !!issue && instruction.trim().length > 2 && confirmed;

  const cont = () => {
    if (!canContinue) return;
    const notes = [
      `Garment: ${garmentType}`,
      fabric && `Fabric: ${fabric}`,
      `Instruction: ${instruction.trim()}`,
      check?.inspect && `Tailor check: ${check.inspect}`,
      note.trim() && `Customer note: ${note.trim()}`,
    ].filter(Boolean).join(" · ").slice(0, 500);
    setState({ draftPhoto: photo, draftIssue: issue, draftLocation: location, draftNotes: notes });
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
        <h1 className="text-3xl font-bold tracking-tight">{isAdditional ? "Add Another Garment" : "Add Garment"}</h1>
        <p className="mt-1 text-muted-foreground">
          {isAdditional ? `Garment ${initial.garments.length + 1} for this pickup.` : "Take a photo. We'll help you explain the repair."}
        </p>

        <GuidedCamera photo={photo} onChange={changePhoto} />
        <p className="mt-2 text-[11px] text-muted-foreground">
          Photos are only saved when you confirm your booking. Garment photos only — no faces or documents.
        </p>

        <Section step="1" label="What is it?">
          <Chips options={GARMENT_TYPES} value={garmentType} onChange={(v) => { setGarmentType(v); resetCheck(); }} />
        </Section>
        <Section step="2" label="What fabric? (optional)">
          <Chips options={FABRIC_TYPES} value={fabric} onChange={(v) => { setFabric(v); resetCheck(); }} />
        </Section>
        <Section step="3" label="What needs fixing?">
          <Chips options={ISSUE_OPTIONS} value={issue} onChange={(v) => { setIssue(v); resetCheck(); }} />
        </Section>
        <Section step="4" label="Where is the problem?">
          <Chips options={LOCATION_OPTIONS} value={location} onChange={(v) => { setLocation(v); resetCheck(); }} />
        </Section>
        <Section step="5" label="Tell the tailor anything else they should know. (optional)">
          <Textarea
            value={note}
            onChange={(e) => { setNote(e.target.value.slice(0, 300)); if (check) resetCheck(); }}
            placeholder="For example: shorten by 3 cm."
            className="rounded-xl min-h-[80px] resize-none"
          />
        </Section>

        {/* Photo check + suggested instruction */}
        <div className="mt-6 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="h-4 w-4 text-primary" /> Repair instruction for the tailor
          </div>
          {!check && (
            <>
              <p className="mt-1 text-xs text-muted-foreground">We check your photo and suggest a short instruction. You can edit it.</p>
              <Button type="button" variant="outline" className="mt-3 w-full h-12 rounded-xl" disabled={!photo || !garmentType || !issue || checking} onClick={runCheck}>
                {checking ? <><Loader2 className="h-4 w-4 animate-spin" /> Checking photo…</> : "Check photo"}
              </Button>
              {(!photo || !garmentType || !issue) && <p className="mt-2 text-[11px] text-muted-foreground">Add a photo and answer steps 1 and 3 first.</p>}
            </>
          )}
          {checkError && <p className="mt-2 text-xs text-destructive">{checkError}</p>}
          {check && !check.safe && (
            <p className="mt-2 text-sm text-destructive">This photo can't be used and was removed. Please take a photo of the garment only.</p>
          )}
          {check && check.safe && !check.garmentVisible && (
            <p className="mt-2 text-sm text-destructive">We can't see a garment in this photo. Please take another photo.</p>
          )}
          {check && photoOk && (
            <>
              {!check.clear && <p className="mt-2 text-xs text-destructive">{check.message || "This photo is unclear. Take another photo or write the instruction yourself."}</p>}
              <Textarea
                value={instruction}
                onChange={(e) => { setInstruction(e.target.value.slice(0, 120)); setConfirmed(false); }}
                placeholder="Write a short instruction, e.g. Stitch the loose seam."
                className="mt-3 rounded-xl min-h-[64px] resize-none"
              />
              {check.inspect && <p className="mt-2 text-xs text-muted-foreground">Tailor will check: {check.inspect}</p>}
              <p className="mt-1 text-[11px] text-muted-foreground">This is a suggestion. The tailor confirms the repair and price after inspection.</p>
              <label className="mt-3 flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-5 w-5 accent-primary" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} disabled={instruction.trim().length < 3} />
                This instruction is correct
              </label>
            </>
          )}
        </div>

        {/* Contact the tailor */}
        <div className="mt-6 rounded-2xl border border-border bg-card p-4">
          <div className="text-sm font-semibold">Call or Text Tailor</div>
          {tailor?.phone ? (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button asChild variant="outline" className="h-12 rounded-xl"><a href={`tel:${tailor.phone}`}><Phone className="h-4 w-4" /> Call</a></Button>
              <Button asChild variant="outline" className="h-12 rounded-xl"><a href={`sms:${tailor.phone}`}><MessageSquare className="h-4 w-4" /> Text</a></Button>
            </div>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">
              {tailor?.name ?? "This tailor"} hasn't shared contact details yet. You can still book — Shona will coordinate with them.
            </p>
          )}
          <p className="mt-2 text-[11px] text-muted-foreground">Contacting the tailor does not create a booking or charge you.</p>
        </div>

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

function Section({ step, label, children }: { step: string; label: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-6 w-6 shrink-0 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">{step}</span>
        <label className="text-sm font-semibold">{label}</label>
      </div>
      {children}
    </div>
  );
}

function Chips({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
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
              active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
