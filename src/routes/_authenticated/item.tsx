import { createFileRoute, useNavigate, redirect, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { Button } from "@/components/ui/button";
import { MobileFrame } from "@/components/MobileFrame";
import { GuidedCamera } from "@/components/GuidedCamera";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Tool, ToolHeader, ToolContent, ToolOutput } from "@/components/ai-elements/tool";
import { Shimmer } from "@/components/ai-elements/shimmer";
import {
  ArrowLeft,
  ImagePlus,
  Phone,
  MessageCircle,
  Trash2,
  Scissors,
  Loader2,
} from "lucide-react";
import { getState, setState, TAILORS } from "@/lib/prototype-store";
import { supabase } from "@/integrations/supabase/client";
import {
  loadRepairConversation,
  addRepairPhoto,
  removeRepairPhoto,
  reviewRepair,
} from "@/lib/repair-chat.functions";
import {
  canReviewRepair,
  repairNotes,
  tailorContactLinks,
  type RepairBrief,
} from "@/lib/repair-brief";
import shonaLogo from "@/assets/shona-logo.png";

type Saved = Awaited<ReturnType<typeof loadRepairConversation>>;
export const Route = createFileRoute("/_authenticated/item")({
  beforeLoad: () => {
    if (typeof window !== "undefined" && !getState().selectedTailorId)
      throw redirect({ to: "/tailors" });
  },
  component: Item,
  head: () => ({
    meta: [
      { title: "Chat about your garment — Shona" },
      {
        name: "description",
        content:
          "Share a garment photo with Shona, discuss repairs and review practical instructions for your selected tailor.",
      },
      { property: "og:title", content: "Chat about your garment — Shona" },
      {
        property: "og:description",
        content: "Photo-led garment repair advice and tailor-ready instructions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
function Item() {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    loadRepairConversation()
      .then(setSaved)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <MobileFrame>
      {saved ? (
        <RepairJourney initial={saved} />
      ) : (
        <div className="px-6 pt-12">
          {error ? (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          ) : (
            <Loader2 className="animate-spin text-primary" />
          )}
        </div>
      )}
    </MobileFrame>
  );
}
function RepairJourney({ initial }: { initial: Saved }) {
  const navigate = useNavigate();
  const tailor = TAILORS.find((t) => t.id === getState().selectedTailorId);
  const [saved, setSaved] = useState(initial);
  const [stage, setStage] = useState<"photo" | "chat" | "contact" | "review">(
    initial.photos.length && !initial.reviewed ? "chat" : "photo",
  );
  const [candidate, setCandidate] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const composer = useRef<HTMLTextAreaElement>(null);
  const keyRef = useRef(initial.garmentKey);
  const sync = async () => {
    const next = await loadRepairConversation();
    keyRef.current = next.garmentKey;
    setSaved(next);
    return next;
  };
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/repair-chat",
        body: () => ({ garmentKey: keyRef.current }),
        fetch: async (input, init) => {
          const { data } = await supabase.auth.getSession();
          if (!data.session) throw new Error("Please sign in again.");
          const headers = new Headers(init?.headers);
          headers.set("Authorization", `Bearer ${data.session.access_token}`);
          return fetch(input, { ...init, headers });
        },
      }),
    [],
  );
  const { messages, sendMessage, status, stop } = useChat({
    id: "shona-repair",
    messages: JSON.parse(initial.messagesJson) as UIMessage[],
    transport,
    onError: (e) => {
      setError(e.message);
      void sync().catch(() => {});
    },
    onFinish: () => {
      void sync().catch((e) => setError(e.message));
      composer.current?.focus();
    },
  });
  const generating = status === "submitted" || status === "streaming";
  useEffect(() => {
    if (stage === "chat" && !adding) composer.current?.focus();
  }, [stage, adding, status]);
  const currentBrief = saved.brief;
  const links = tailorContactLinks(tailor, currentBrief, typeof window === "undefined" ? undefined : `${window.location.origin}/item`);
  const acceptPhoto = async () => {
    if (!candidate || !tailor || generating || busy) return;
    setBusy(true);
    setError("");
    try {
      const added = await addRepairPhoto({ data: { image: candidate, tailorId: tailor.id } });
      if (!added.accepted || !added.path || !added.key) {
        setCandidate(null);
        throw new Error(added.message);
      }
      const path = added.path;
      keyRef.current = added.key;
      await sync();
      setCandidate(null);
      setAdding(false);
      setStage("chat");
      await sendMessage({
        text: added.newGarment
          ? "This is a new garment for my repair request. Please look at the photo and help me figure out what needs fixing."
          : "Here is another photo of this garment. Please update your assessment.",
        files: [{ type: "file", mediaType: "image/jpeg", url: `shona-private:${path}` }],
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your photo could not be checked.");
    } finally {
      setBusy(false);
    }
  };
  const submit = async (value: string) => {
    if (!value.trim() || generating || busy || !keyRef.current) return;
    setError("");
    setSaved((previous) => ({ ...previous, brief: null }));
    setText("");
    composer.current?.focus();
    await sendMessage({ text: value }).catch((e) => setError(e.message));
  };
  const remove = async (path: string) => {
    setBusy(true);
    try {
      await removeRepairPhoto({ data: { path } });
      await sync();
      setAdding(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photo could not be removed.");
    } finally {
      setBusy(false);
    }
  };
  const handoff = async () => {
    if (!saved.garmentKey || busy || generating) return;
    setBusy(true);
    setError("");
    try {
      const reviewed = await reviewRepair({ data: { key: saved.garmentKey } });
      const primary = saved.photos[0];
      if (!primary) throw new Error("Add a garment photo.");
      const existing = getState();
      const garment = {
        id: reviewed.key,
        photoDataUrl: primary.url,
        issue: reviewed.brief.issue,
        location: reviewed.brief.affectedArea.slice(0, 60),
        notes: repairNotes(reviewed.brief),
        imagePaths: reviewed.paths,
        repairBrief: reviewed.brief,
      };
      setState({
        garments: [...existing.garments.filter((g) => g.id !== reviewed.key), garment],
        draftPhoto: null,
        draftIssue: "",
        draftLocation: "",
        draftNotes: "",
      });
      await navigate({ to: "/batch-review" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your review could not be saved.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex h-[100dvh] min-h-0 flex-col bg-background">
      <header className="shrink-0 border-b border-border px-5 pt-6 pb-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={getState().garments.length ? "/batch-review" : "/map-view"}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground"
          >
            <ArrowLeft className="size-4" /> Back
          </Link>
          <span className="text-xs text-muted-foreground">{tailor?.name}</span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <img src={shonaLogo} alt="Shona" className="h-9 w-12 object-contain" />
          <h1 className="text-xl font-semibold">
            {stage === "photo"
              ? "Let's figure out your repair."
              : stage === "chat"
                ? "Chat with Shona"
                : stage === "contact"
                  ? "Talk to your tailor"
                  : "Review repair request"}
          </h1>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-[11px] text-muted-foreground">
          {["Photo", "Chat", "Tailor", "Review"].map((label, i) => (
            <span
              key={label}
              className={`border-t-2 pt-1 ${["photo", "chat", "contact", "review"][i] === stage ? "border-primary text-primary" : "border-border"}`}
            >
              {label}
            </span>
          ))}
        </div>
      </header>
      {error && (
        <p role="alert" className="shrink-0 px-5 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {stage === "photo" || adding ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
          <p className="mt-4 text-sm text-muted-foreground">
            Upload a photo of your garment and Shona will help you understand what needs fixing.
          </p>
          <GuidedCamera photo={candidate} onChange={setCandidate} />
          <p className="mt-3 text-xs text-muted-foreground">
            Garment photos only, worn or laid flat. Accepted photos and this conversation are saved
            privately in your account; no booking is created.
          </p>
          <Button
            className="mt-5 h-12 w-full rounded-xl"
            disabled={!candidate || busy || generating}
            onClick={acceptPhoto}
          >
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Checking photo…
              </>
            ) : (
              "Chat with Shona"
            )}
          </Button>
          {stage === "photo" && saved.photos.length > 0 && (
            <Button
              variant="outline"
              className="mt-3 h-12 w-full rounded-xl"
              onClick={() => setStage("chat")}
            >
              Return to your saved repair conversation
            </Button>
          )}
          {adding && (
            <Button variant="ghost" className="mt-2 w-full" onClick={() => setAdding(false)}>
              Return to chat
            </Button>
          )}
        </div>
      ) : stage === "chat" ? (
        <>
          <Conversation className="min-h-0 flex-1">
            <ConversationContent className="gap-5 px-5 py-5">
              {messages.map((message) => (
                <Message key={message.id} from={message.role}>
                  <MessageContent
                    className={
                      message.role === "user"
                        ? "group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground"
                        : ""
                    }
                  >
                    {message.parts.map((part, index) =>
                      part.type === "text" ? (
                        <MessageResponse key={index}>{part.text}</MessageResponse>
                      ) : part.type === "file" ? (
                        <div key={index} className="flex items-center gap-2 text-xs">
                          <ImagePlus className="size-4" /> Garment photo
                        </div>
                      ) : part.type === "reasoning" ? (
                        <details key={index} className="text-xs text-muted-foreground">
                          <summary>Shona’s assessment</summary>
                          {part.text}
                        </details>
                      ) : part.type === "tool-updateRepairBrief" ? (
                        <Tool key={index} defaultOpen={false}>
                          <ToolHeader title="Repair brief" type={part.type} state={part.state} />
                          <ToolContent>
                            <ToolOutput
                              errorText={part.state === "output-error" ? part.errorText : undefined}
                              output={
                                part.state === "output-available" ? (
                                  <BriefView brief={part.output as RepairBrief} />
                                ) : undefined
                              }
                            />
                          </ToolContent>
                        </Tool>
                      ) : null,
                    )}
                  </MessageContent>
                </Message>
              ))}
              {status === "submitted" && <Shimmer>Shona is looking at your repair…</Shimmer>}
              {saved.photos.length > 0 && (
                <div className="flex gap-2 overflow-x-auto">
                  {saved.photos.map((photo) => (
                    <div key={photo.path} className="relative shrink-0">
                      <img
                        src={photo.url}
                        alt="Current garment"
                        className="h-24 w-24 rounded-lg object-cover"
                      />
                      <Button
                        size="icon-sm"
                        variant="outline"
                        title="Remove this photo"
                        aria-label="Remove this photo"
                        disabled={busy || generating}
                        onClick={() => remove(photo.path)}
                        className="absolute right-1 top-1"
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>
          <div className="shrink-0 border-t border-border bg-background px-5 pt-3 pb-4">
            {currentBrief && (
              <details className="mb-3 text-sm">
                <summary className="cursor-pointer font-medium text-primary">
                  View repair summary
                </summary>
                <BriefView brief={currentBrief} />
              </details>
            )}
            {!generating && messages.length < 4 && (
              <Button
                variant="ghost"
                className="mb-2 h-auto whitespace-normal text-xs"
                onClick={() => submit("What are my repair options?")}
              >
                What are my repair options?
              </Button>
            )}
            <PromptInput onSubmit={async () => submit(text)}>
              <PromptInputTextarea
                ref={composer}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tell Shona what you’d like fixed…"
                aria-label="Message Shona"
                className="min-h-16 max-h-32"
              />
              <PromptInputFooter className="justify-between">
                <Button
                  variant="ghost"
                  size="icon"
                  title="Add a garment photo"
                  aria-label="Add a garment photo"
                  disabled={generating || busy}
                  onClick={() => {
                    setCandidate(null);
                    setAdding(true);
                  }}
                >
                  <ImagePlus className="size-4" />
                </Button>
                <PromptInputSubmit
                  status={status}
                  onStop={stop}
                  disabled={!generating && (!text.trim() || busy)}
                />
              </PromptInputFooter>
            </PromptInput>
            <Button
              className="mt-3 h-11 w-full rounded-xl"
              disabled={
                generating ||
                busy ||
                !canReviewRepair(
                  currentBrief,
                  saved.photos.map((p) => p.path),
                )
              }
              onClick={() => setStage("contact")}
            >
              Continue to repair review
            </Button>
          </div>
        </>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6">
          {stage === "contact" ? (
            <>
              <h2 className="text-2xl font-semibold">Want to talk to your tailor first?</h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Have a question or want to confirm the repair? You can contact your selected tailor
                before submitting your request.
              </p>
              <div className="mt-5 border-y border-border py-5">
                <div className="font-semibold">{tailor?.name}</div>
                <Button asChild className="mt-4 h-12 w-full rounded-xl">
                  <a href={links.whatsapp} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" />{" "}
                    {links.toShona ? "WhatsApp the Shona team" : "WhatsApp your tailor"}
                  </a>
                </Button>
                {links.toShona && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    This tailor hasn't shared WhatsApp yet. The Shona team will pass on your message.
                  </p>
                )}
                {links.phone ? (
                  <Button asChild variant="outline" className="mt-3 h-12 w-full rounded-xl">
                    <a href={links.phone}>
                      <Phone className="size-4" /> Call your tailor
                    </a>
                  </Button>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Direct phone contact is not available yet. Shona will coordinate your request.
                  </p>
                )}
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                WhatsApp is an external service. Opening it does not send a message or confirm a
                booking. You can edit the message and attach photos separately.
              </p>
              <Button className="mt-6 h-12 w-full rounded-xl" onClick={() => setStage("review")}>
                Skip and review repair request
              </Button>
            </>
          ) : (
            <>
              <div className="flex gap-3 overflow-x-auto">
                {saved.photos.map((photo) => (
                  <img
                    key={photo.path}
                    src={photo.url}
                    alt="Garment for review"
                    className="h-36 w-36 shrink-0 rounded-xl object-contain bg-secondary"
                  />
                ))}
              </div>
              {currentBrief && <BriefView brief={currentBrief} />}
              <div className="mt-5 border-t border-border pt-4">
                <div className="text-xs text-muted-foreground">Selected tailor</div>
                <div className="font-semibold">{tailor?.name}</div>
                {tailor?.phone && <p className="mt-1 text-sm">{tailor.phone}</p>}
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                These instructions are guidance. Your tailor confirms feasibility and any details
                requiring physical inspection.
              </p>
              <Button
                variant="outline"
                className="mt-5 h-12 w-full rounded-xl"
                onClick={() => setStage("chat")}
              >
                Return to chat and make changes
              </Button>
              <Button
                className="mt-3 h-12 w-full rounded-xl"
                disabled={
                  busy ||
                  !canReviewRepair(
                    currentBrief,
                    saved.photos.map((p) => p.path),
                  )
                }
                onClick={handoff}
              >
                {busy ? "Saving review…" : "Confirm repair request"}
              </Button>
            </>
          )}
          <Button variant="ghost" className="mt-3 w-full" onClick={() => setStage("chat")}>
            <Scissors className="size-4" /> Back to Shona
          </Button>
        </div>
      )}
    </div>
  );
}
function BriefView({ brief }: { brief: RepairBrief }) {
  return (
    <dl className="mt-4 space-y-3 text-sm">
      {[
        ["Garment", brief.garmentType],
        ["Visible issue", brief.visibleIssue],
        ["Affected area", brief.affectedArea],
        ["Your desired outcome", brief.desiredOutcome],
        ["Proposed repair", brief.proposedRepair],
        ["Tailor instructions", brief.instructions],
        ["Your preferences", brief.preferences],
        ["Needs physical assessment", brief.uncertainties],
      ]
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words">{value}</dd>
          </div>
        ))}
    </dl>
  );
}
