import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageCircle, Send, Phone, Video, Loader2, ArrowLeft, Flag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  readHumanChat,
  sendHumanMessage,
  markHumanChatRead,
  reportHumanChat,
  startFundiEnquiry,
} from "@/lib/provider-chat.functions";
import { canPreviewFundiChat, chatGreetings, chatQuestions, type ChatLanguage } from "@/lib/provider-rules";
import { getState } from "@/lib/prototype-store";

export function FundiEnquiry({
  providerId,
  garmentKey,
  onContinue,
}: {
  providerId: string;
  garmentKey: string | null;
  onContinue: () => void;
}) {
  const [language, setLanguage] = useState<ChatLanguage>("en"),
    [share, setShare] = useState(false),
    [chatId, setChatId] = useState<string | null>(null),
    [preview, setPreview] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function start() {
    if (canPreviewFundiChat(providerId)) {
      setError("");
      setPreview(true);
      return;
    }
    if (!garmentKey) return;
    if (!/^[0-9a-f-]{36}$/i.test(providerId)) {
      setError(
        language === "en"
          ? "This tailor is not on Shona chat yet. You can continue booking."
          : "Fundi huyu bado hayuko kwenye chat ya Shona. Endelea na booking.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const id = await startFundiEnquiry({
        data: { providerId, key: garmentKey, language, share },
      });
      setChatId(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chat could not be opened.");
    } finally {
      setBusy(false);
    }
  }
  if (chatId || preview)
    return (
      <>
        <ProviderChat id={chatId ?? providerId} preview={preview} initialLanguage={language} />
        <Button className="mt-4 h-12 w-full" onClick={onContinue}>
          Continue booking
        </Button>
      </>
    );
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Talk to your fundi</h2>
      <LanguageChoice value={language} onChange={setLanguage} />
      <p className="text-sm">{chatGreetings[language]}</p>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
        {language === "en"
          ? "Share this garment photo and repair details"
          : "Shiriki picha ya nguo na maelezo ya repair"}
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        className="h-12 w-full"
        disabled={(!garmentKey && !canPreviewFundiChat(providerId)) || busy}
        onClick={start}
      >
        <MessageCircle />
        {busy ? "Opening…" : language === "en" ? "Open chat" : "Fungua chat"}
      </Button>
      <Button variant="outline" className="h-12 w-full" onClick={onContinue}>
        Continue booking
      </Button>
    </section>
  );
}
export function LanguageChoice({
  value,
  onChange,
}: {
  value: ChatLanguage;
  onChange: (v: ChatLanguage) => void;
}) {
  return (
    <div className="flex gap-2" role="group" aria-label="Chat language">
      {(["en", "sw"] as const).map((v) => (
        <Button
          key={v}
          size="sm"
          variant={value === v ? "default" : "outline"}
          aria-pressed={value === v}
          onClick={() => onChange(v)}
        >
          {v === "en" ? "English" : "Kiswahili"}
        </Button>
      ))}
    </div>
  );
}
export function ProviderChat({ id, preview = false, initialLanguage = "en" }: { id: string; preview?: boolean; initialLanguage?: ChatLanguage }) {
  type Data = Awaited<ReturnType<typeof readHumanChat>>;
  const [data, setData] = useState<Data | null>(null),
    [language, setLanguage] = useState<ChatLanguage>(initialLanguage),
    [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [failed, setFailed] = useState<{ id: string; body: string } | null>(null),
    [callNotice, setCallNotice] = useState(""),
    [report, setReport] = useState(false),
    [reason, setReason] = useState("");
  const end = useRef<HTMLDivElement>(null),
    initialized = useRef(false);
  const refresh = useCallback(async () => {
    if (preview && canPreviewFundiChat(id)) {
      setData({
        userId: "preview-customer",
        providerName: getState().selectedTailor?.name ?? "Example fundi",
        chat: {
          id, customer_id: "preview-customer", customer_name: "Customer",
          provider_id: id, language: initialLanguage, brief: null,
          photo_paths: [], garment_key: null, order_id: null, order_reference: null, task_id: null,
          closed_at: null, customer_read_at: null, provider_read_at: null,
          created_at: new Date().toISOString(),
        },
        messages: [], photos: [], orderPhotos: [],
      });
      return;
    }
    const next = await readHumanChat({ data: { id } });
    setData(next);
    if (!initialized.current) {
      setLanguage(next.chat.language as ChatLanguage);
      initialized.current = true;
    }
    await markHumanChatRead({ data: { id } });
  }, [id, preview, initialLanguage]);
  useEffect(() => {
    void refresh().catch((e) => setError(e.message));
    if (preview) return;
    const channel = supabase
      .channel(`human-chat-${id}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "provider_messages",
          filter: `chat_id=eq.${id}`,
        },
        () => void refresh().catch((e) => setError(e.message)),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [id, refresh, preview]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [data?.messages.length]);
  async function send(body: string, retry?: string) {
    if (!body.trim() || busy) return;
    const pending = { id: retry ?? crypto.randomUUID(), body };
    if (preview) {
      if (!canPreviewFundiChat(id)) return;
      setData((current) => current ? {
        ...current,
        messages: [...current.messages,
          { ...pending, chat_id: id, sender_id: current.userId, created_at: new Date().toISOString() },
          { id: crypto.randomUUID(), chat_id: id, sender_id: id, created_at: new Date().toISOString(),
            body: language === "en" ? "Preview reply: Tell me what you’d like fixed." : "Jibu la mfano: Niambie unataka kurekebisha nini." },
        ],
      } : current);
      setText("");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await sendHumanMessage({ data: { chatId: id, ...pending } });
      setText("");
      setFailed(null);
      await refresh();
    } catch (e) {
      setFailed(pending);
      setError(e instanceof Error ? e.message : "Message not sent.");
    } finally {
      setBusy(false);
    }
  }
  if (!data)
    return (
      <div className="py-8">
        {error ? (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        ) : (
          <Loader2 className="animate-spin text-primary" />
        )}
      </div>
    );
  const customer = data.chat.customer_id === data.userId,
    readAt = customer ? data.chat.provider_read_at : data.chat.customer_read_at;
  return (
    <section className="flex min-h-0 flex-col">
      {preview && (
        <p role="status" className="border-b border-border bg-secondary px-3 py-2 text-sm text-secondary-foreground">
          {language === "en" ? "Chat preview · No real tailor is connected. Messages are not sent or saved." : "Chat ya mfano · Hakuna fundi aliyeunganishwa. Ujumbe hautumwi wala kuhifadhiwa."}
        </p>
      )}
      <header className="flex items-center justify-between gap-2 border-b border-border py-3">
        <div className="min-w-0">
          <h2 className="break-words font-semibold">
            {customer ? data.providerName : data.chat.customer_name}
          </h2>
          <span className="text-xs text-muted-foreground">
            {data.chat.order_id ? `Booking ${data.chat.order_reference ?? data.chat.order_id}` : "Garment enquiry"}
          </span>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button
            variant="ghost"
            size="icon"
            title="Voice call"
            aria-label="Voice call"
            onClick={() =>
              setCallNotice(
                preview ? "Preview only. No voice call was started." : "Voice calls need Shona’s calling service to be connected. You can chat here now.",
              )
            }
          >
            <Phone />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Video call"
            aria-label="Video call"
            onClick={() =>
              setCallNotice(
                preview ? "Preview only. No video call was started." : "Video calls need Shona’s calling service to be connected. You can chat here now.",
              )
            }
          >
            <Video />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Report conversation"
            aria-label="Report conversation"
            onClick={() => preview ? setCallNotice("Preview only. There is no real conversation to report.") : setReport(!report)}
          >
            <Flag />
          </Button>
        </div>
      </header>
      {callNotice && (
        <p role="status" className="my-3 text-sm text-muted-foreground">
          {callNotice}
        </p>
      )}
      <div className="my-3">
        <LanguageChoice value={language} onChange={setLanguage} />
      </div>
      {(data.photos.length > 0 || data.orderPhotos.length > 0) && (
        <details className="mb-3 text-sm">
          <summary className="cursor-pointer text-primary">Garment details</summary>
          <div className="mt-2 flex gap-2 overflow-x-auto">
            {data.photos.map((src) => (
              <img
                key={src}
                src={src}
                alt="Shared garment"
                className="h-28 w-28 shrink-0 rounded-lg object-contain bg-secondary"
              />
            ))}
          </div>
          {data.chat.brief && (
            <p className="mt-2">
              {String((data.chat.brief as Record<string, unknown>).instructions ?? "")}
            </p>
          )}
          {data.orderPhotos.map((g) => (
            <div key={g.url} className="mt-3 flex gap-3">
              <img
                src={g.url}
                alt={g.issue}
                className="size-20 rounded-lg object-contain bg-secondary"
              />
              <div>
                <p className="font-medium">{g.issue}</p>
                <p>{g.notes}</p>
              </div>
            </div>
          ))}
        </details>
      )}
      <div
        className="h-[min(42dvh,420px)] min-h-48 overflow-y-auto border-y border-border py-4"
        role="log"
        aria-label="Fundi messages"
      >
        <div className="space-y-3">
          {!data.messages.length && (
            <p className="text-center text-sm text-muted-foreground">
              {language === "en" ? "No messages yet" : "Hakuna ujumbe bado"}
            </p>
          )}
          {data.messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.sender_id === data.userId ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 ${m.sender_id === data.userId ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
              >
                <p className="whitespace-pre-wrap break-words text-sm">{m.body}</p>
                <span className="mt-1 block text-[10px] opacity-75">
                  {new Date(m.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {!preview && m.sender_id === data.userId
                    ? readAt && readAt >= m.created_at
                      ? " · Read"
                      : " · Sent"
                    : ""}
                </span>
              </div>
            </div>
          ))}
          <div ref={end} />
        </div>
      </div>
      {error && (
        <p role="alert" className="my-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {failed && (
        <Button variant="outline" className="my-2" onClick={() => send(failed.body, failed.id)}>
          Retry message
        </Button>
      )}
      {data.chat.closed_at ? (
        <p className="py-4 text-sm text-muted-foreground">This conversation is closed.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 py-3">
            {(customer && !data.messages.length
              ? [chatGreetings[language], ...chatQuestions[language]]
              : chatQuestions[language]
            ).map((q) => (
              <Button
                key={q}
                size="sm"
                variant="outline"
                className="h-auto min-h-8 whitespace-normal text-left"
                disabled={busy}
                onClick={() => send(q)}
              >
                {q}
              </Button>
            ))}
          </div>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send(text);
            }}
          >
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              aria-label="Message fundi"
              placeholder={language === "en" ? "Write a message…" : "Andika ujumbe…"}
              className="min-h-16 max-h-32"
            />
            <Button
              type="submit"
              size="icon"
              className="shrink-0"
              aria-label="Send message"
              title="Send message"
              disabled={busy || !text.trim()}
            >
              {busy ? <Loader2 className="animate-spin" /> : <Send />}
            </Button>
          </form>
        </>
      )}
      {report && (
        <form
          className="mt-4 space-y-2 border-t border-border pt-3"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await reportHumanChat({ data: { id, reason } });
              setReport(false);
              setReason("");
              setCallNotice("Your report was saved for Shona to review.");
            } catch (e) {
              setError(e instanceof Error ? e.message : "Report not saved.");
            }
          }}
        >
          <label className="text-sm">
            What happened?
            <Textarea value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} />
          </label>
          <Button type="submit" disabled={reason.trim().length < 5}>
            Send report
          </Button>
        </form>
      )}
       {customer && !preview && !data.chat.order_id && (
        <Button asChild variant="link" className="mt-3">
          <Link to="/item">
            <ArrowLeft />
            Continue booking
          </Link>
        </Button>
      )}
    </section>
  );
}
