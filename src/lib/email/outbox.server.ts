// Sends queued Shona emails through the connected Shona Gmail (shonahello6@gmail.com).
// Rows are queued by database triggers on real events; each event key is unique, so
// an event can never be emailed twice. Failures are recorded and retried up to 5 times.
import { renderEmail } from "./templates.server";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const SENDER = "Shona <shonahello6@gmail.com>";
const FALLBACK_APP_URL = "https://id-preview--7b14b87d-468b-4925-ba09-28ba17bf824a.lovable.app";

const b64 = (s: string) => btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(""));
const header = (v: string) => (/^[\x00-\x7F]*$/.test(v) ? v : `=?UTF-8?B?${b64(v)}?=`);

async function appUrl() {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const origin = new URL(getRequest().url).origin;
    if (/^https:\/\//.test(origin) && !origin.includes("localhost")) return origin;
  } catch { /* outside a request */ }
  return FALLBACK_APP_URL;
}

export async function sendGmail(to: string, subject: string, html: string, text: string) {
  const lovableKey = process.env.LOVABLE_API_KEY, gmailKey = process.env.GOOGLE_MAIL_API_KEY;
  if (!lovableKey || !gmailKey) throw new Error("Gmail connection is not configured.");
  const boundary = `shona-${crypto.randomUUID()}`;
  const raw = [`From: ${SENDER}`, `To: ${to}`, `Reply-To: ${SENDER}`, `Subject: ${header(subject)}`, "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`, "",
    `--${boundary}`, 'Content-Type: text/plain; charset="UTF-8"', "", text,
    `--${boundary}`, 'Content-Type: text/html; charset="UTF-8"', "", html, `--${boundary}--`].join("\r\n");
  const res = await fetch(`${GATEWAY_URL}/users/me/messages/send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": gmailKey, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: b64(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`Gmail send failed [${res.status}]: ${body}`);
  return (JSON.parse(body) as { id?: string }).id ?? null;
}

/** Sends pending queued emails. Never throws: email problems must not break the user's action. */
export async function drainEmailOutbox(limit = 10) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin.rpc("shona_claim_emails", { p_limit: limit });
    if (error) { console.error("email outbox claim failed", error); return; }
    if (!rows?.length) return;
    const base = await appUrl();
    for (const row of rows) {
      try {
        const email = renderEmail(row.template, (row.data ?? {}) as Record<string, unknown>, row.recipient, base);
        if (!email) throw new Error(`Unknown email template: ${row.template}`);
        const id = await sendGmail(row.recipient, email.subject, email.html, email.text);
        await supabaseAdmin.from("email_outbox").update({ status: "sent", error: null, provider_message_id: id, sent_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", row.id);
        console.log("email sent", row.template, row.event_key);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        console.error("email send failed", row.template, row.event_key, msg);
        await supabaseAdmin.from("email_outbox").update({ status: "failed", error: msg.slice(0, 1000), updated_at: new Date().toISOString() }).eq("id", row.id);
      }
    }
  } catch (e) {
    console.error("email outbox drain failed", e);
  }
}
