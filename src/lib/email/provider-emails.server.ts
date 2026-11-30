// Sends fundi/rider notification emails from Shona's Gmail via the connector gateway.
// Server-only. Each (application, event) is logged once so retries never duplicate.
const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const SENDER = "Shona <shonahello6@gmail.com>";
const APP_URL = "https://id-preview--7b14b87d-468b-4925-ba09-28ba17bf824a.lovable.app";

type Kind = "tailor" | "delivery";
export type ProviderEmailEvent = "received" | "approve" | "reject" | "suspend";

const b64 = (s: string) => btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(""));
const header = (v: string) => (/^[\x00-\x7F]*$/.test(v) ? v : `=?UTF-8?B?${b64(v)}?=`);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function providerEmailContent(kind: Kind, event: ProviderEmailEvent, name: string, reason?: string | null) {
  const role = kind === "tailor" ? "fundi" : "boda boda rider";
  const path = kind === "tailor" ? "/fundi" : "/rider";
  const first = name.trim().split(/\s+/)[0] || "there";
  const c = {
    received: { subject: `Shona received your ${role} application`, body: [`Thank you for applying to work with Shona as a ${role}.`, "Our team is reviewing your application. We will call you or email you soon."] },
    approve: { subject: `You're approved as a Shona ${role}`, body: [`Your application is approved. Welcome to Shona!`, kind === "tailor" ? "Open your fundi dashboard, turn on availability and start receiving repair jobs." : "Open your rider dashboard, turn on availability and start receiving delivery offers."] },
    reject: { subject: `Your Shona ${role} application needs changes`, body: ["We could not approve your application yet.", reason ? `Reason: ${reason}` : "", "Open your dashboard to update and resend it."].filter(Boolean) },
    suspend: { subject: `Your Shona ${role} account is paused`, body: ["Your account has been paused by the Shona team.", reason ? `Reason: ${reason}` : "", "Reply to this email if you have questions."].filter(Boolean) },
  }[event];
  const link = `${APP_URL}${path}`;
  const html = `<!doctype html><html><body style="margin:0;background:#ffffff;font-family:Arial,sans-serif;color:#1f2937">
<div style="max-width:520px;margin:0 auto;padding:28px 24px">
<div style="font-size:24px;font-weight:bold;color:#0f5132;margin-bottom:20px">Shona</div>
<p style="font-size:16px">Hi ${esc(first)},</p>
${c.body.map((p) => `<p style="font-size:15px;line-height:1.5">${esc(p)}</p>`).join("")}
<p style="margin:24px 0"><a href="${link}" style="background:#0f5132;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Open my dashboard</a></p>
<p style="font-size:13px;color:#6b7280">Shona · Garment repairs, picked up and delivered.</p>
</div></body></html>`;
  const text = `Hi ${first},\n\n${c.body.join("\n\n")}\n\nOpen your dashboard: ${link}\n\nShona`;
  return { subject: c.subject, html, text };
}

export async function sendProviderEmail(opts: { applicationId: string; eventKey: string; event: ProviderEmailEvent; kind: Kind; to: string; name: string; reason?: string | null }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error: claimError } = await supabaseAdmin.from("provider_email_log")
    .insert({ application_id: opts.applicationId, event: opts.eventKey, recipient: opts.to });
  if (claimError) { if (claimError.code !== "23505") console.error("provider email log failed", claimError); return; }
  const finish = (status: string, error?: string) => supabaseAdmin.from("provider_email_log")
    .update({ status, error: error ?? null, updated_at: new Date().toISOString() })
    .eq("application_id", opts.applicationId).eq("event", opts.eventKey);
  try {
    const lovableKey = process.env.LOVABLE_API_KEY, gmailKey = process.env.GOOGLE_MAIL_API_KEY;
    if (!lovableKey || !gmailKey) throw new Error("Gmail connection is not configured.");
    const { subject, html, text } = providerEmailContent(opts.kind, opts.event, opts.name, opts.reason);
    const boundary = `shona-${crypto.randomUUID()}`;
    const raw = [`From: ${SENDER}`, `To: ${opts.to}`, `Subject: ${header(subject)}`, "MIME-Version: 1.0",
      `Content-Type: multipart/alternative; boundary="${boundary}"`, "",
      `--${boundary}`, 'Content-Type: text/plain; charset="UTF-8"', "", text,
      `--${boundary}`, 'Content-Type: text/html; charset="UTF-8"', "", html, `--${boundary}--`].join("\r\n");
    const res = await fetch(`${GATEWAY_URL}/users/me/messages/send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": gmailKey, "Content-Type": "application/json" },
      body: JSON.stringify({ raw: b64(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") }),
    });
    if (!res.ok) throw new Error(`Gmail send failed [${res.status}]: ${await res.text()}`);
    await finish("sent");
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("provider email failed", msg);
    await finish("failed", msg.slice(0, 1000));
  }
}
