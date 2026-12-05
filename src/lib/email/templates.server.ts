// Shona-branded email content for every queued notification template.
// Plain, short English so customers, fundis and riders can read it quickly.
type Data = Record<string, unknown>;
export type RenderedEmail = { subject: string; html: string; text: string };

const BRAND = "#ec842e";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v));

function firstName(d: Data, recipient: string) {
  const n = str(d.name) || str(d.account_name) || recipient.split("@")[0].replace(/[._\d-]+/g, " ");
  const f = n.trim().split(/\s+/)[0] || "there";
  return f.charAt(0).toUpperCase() + f.slice(1);
}
const day = (v: unknown) => {
  const s = str(v);
  if (!s) return "";
  const d = new Date(s);
  return isNaN(+d) ? s : d.toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Nairobi" });
};
const role = (k: unknown) => (k === "delivery" ? "boda boda rider" : "fundi");
const dash = (k: unknown) => (k === "delivery" ? "/rider" : "/fundi");
const ORDER_STATUS: Record<string, [string, string]> = {
  pending: ["Your booking is received", "We have your booking."],
  picked_up: ["Your clothes are picked up", "Our rider has collected your clothes. They are going to your fundi."],
  in_repair: ["Your fundi is working on your clothes", "Your fundi has started the repair."],
  out_for_delivery: ["Your clothes are on the way back", "Our rider is bringing your clothes back to you."],
  delivered: ["Your clothes are delivered", "Your repaired clothes have been delivered. Thank you for using Shona!"],
};
const SUPPORT: Record<string, string> = {
  under_review: "Our team is looking at your request.",
  redo_approved: "We approved a free redo of your repair. We will contact you to arrange it.",
  refund_approved: "We approved a refund for your order. We will contact you with the details.",
  resolved: "Your support request is now closed. Reply to this email if you still need help.",
};

type Content = { subject: string; lines: string[]; cta?: [string, string]; details?: [string, string][] };

function content(template: string, d: Data): Content | null {
  const orderId = str(d.order_id);
  const order = str(d.order_reference) || orderId;
  const orderDetails: [string, string][] = [
    ["Order", order], ["Tailor", str(d.tailor)], ["Pickup", [day(d.pickup_date), str(d.pickup_time)].filter(Boolean).join(", ")],
    ["Return", day(d.delivery_date)], ["Area", str(d.neighborhood)],
  ].filter(([, v]) => v) as [string, string][];
  const orderLink: [string, string] = ["See my order", orderId ? `/orders/${encodeURIComponent(orderId)}` : "/orders"];
  const leg = d.leg === "return" ? "return" : "pickup";
  switch (template) {
    case "welcome":
      return { subject: "Welcome to Shona", lines: ["Your Shona account is ready.", "Take a photo of the clothes you want fixed, and we will pick them up, repair them and bring them back."], cta: ["Start a repair", "/onboarding"] };
    case "booking_confirmed":
      return { subject: `Booking confirmed · ${order}`, lines: ["Thank you! Your repair booking is confirmed.", "We will tell you when a rider is coming for your clothes."], cta: orderLink, details: orderDetails };
    case "order_status": {
      const [subject, line] = ORDER_STATUS[str(d.status)] ?? ["Your order was updated", `Your order status is now ${str(d.status).replace(/_/g, " ")}.`];
      return { subject: `${subject} · ${order}`, lines: [line], cta: orderLink, details: [["Order", order]] };
    }
    case "fundi_response":
      return d.fundi_status === "accepted"
        ? { subject: `Your fundi accepted · ${order}`, lines: ["Good news! Your fundi accepted your repair.", "A rider will come to pick up your clothes."], cta: orderLink, details: orderDetails }
        : { subject: `We are finding you a new fundi · ${order}`, lines: ["Your chosen fundi cannot take this repair.", "The Shona team will contact you to choose another fundi."], cta: orderLink, details: [["Order", order]] };
    case "repair_ready":
      return { subject: `Your repair is done · ${order}`, lines: ["Your fundi has finished your repair.", "We are finding a rider to bring your clothes back."], cta: orderLink, details: [["Order", order]] };
    case "rider_assigned_customer":
      return { subject: `Your rider is on the way · ${order}`, lines: [leg === "pickup" ? `${str(d.rider) || "A Shona rider"} will come to collect your clothes.` : `${str(d.rider) || "A Shona rider"} will bring your repaired clothes back.`, "You can chat with your rider in the Shona app."], cta: ["Open messages", "/messages"], details: [["Order", order]] };
    case "support_received":
      return { subject: `We got your support request · ${order}`, lines: ["Thank you for telling us. Our team will look at your request.", "We will update you here and in the app."], cta: orderLink, details: [["Order", order]] };
    case "support_update":
      return { subject: `Support update · ${order}`, lines: [SUPPORT[str(d.status)] ?? "Your support request was updated."], cta: orderLink, details: [["Order", order]] };
    case "provider_received":
      return { subject: `Shona received your ${role(d.kind)} application`, lines: [`Thank you for applying to work with Shona as a ${role(d.kind)}.`, "Our team is checking your application. We will call or email you soon."], cta: ["Open my dashboard", dash(d.kind)] };
    case "provider_approved":
      return { subject: `You're approved as a Shona ${role(d.kind)}`, lines: ["Your application is approved. Welcome to Shona!", d.kind === "delivery" ? "Open your rider dashboard and turn on availability to get delivery offers." : "Open your fundi dashboard and turn on availability to get repair jobs."], cta: ["Open my dashboard", dash(d.kind)] };
    case "provider_rejected":
      return { subject: `Your Shona ${role(d.kind)} application needs changes`, lines: ["We could not approve your application yet.", str(d.reason) ? `Reason: ${str(d.reason)}` : "", "Open your dashboard to update it and send it again."].filter(Boolean), cta: ["Open my dashboard", dash(d.kind)] };
    case "provider_suspended":
      return { subject: `Your Shona ${role(d.kind)} account is paused`, lines: ["The Shona team has paused your account.", str(d.reason) ? `Reason: ${str(d.reason)}` : "", "Reply to this email if you have questions."].filter(Boolean), cta: ["Open my dashboard", dash(d.kind)] };
    case "fundi_new_job":
      return { subject: `New repair job · ${order}`, lines: ["You have a new repair job on Shona.", "Open your dashboard to accept or decline it."], cta: ["Open my dashboard", "/fundi"], details: orderDetails.filter(([k]) => k !== "Tailor") };
    case "fundi_pickup_collected":
      return { subject: `Garment picked up · ${order}`, lines: [`${str(d.rider) || "A Shona rider"} has collected the customer's clothes and is bringing them to you.`], cta: ["Open my dashboard", "/fundi"], details: [["Order", order]] };
    case "fundi_pickup_completed":
      return { subject: `Garment delivered to you · ${order}`, lines: ["The rider has delivered the clothes to you.", "Confirm garment receipt in your dashboard before starting the repair."], cta: ["Open my dashboard", "/fundi"], details: [["Order", order]] };
    case "fundi_return_collected":
      return { subject: `Repaired garment collected · ${order}`, lines: [`${str(d.rider) || "A Shona rider"} has collected the repaired clothes from you and is taking them to the customer.`], cta: ["Open my dashboard", "/fundi"], details: [["Order", order]] };
    case "fundi_return_completed":
      return { subject: `Delivered to the customer · ${order}`, lines: ["The repaired clothes have reached the customer. Great work!"], cta: ["Open my dashboard", "/fundi"], details: [["Order", order]] };
    case "rider_offer":
      return { subject: `New delivery offer · ${order}`, lines: [`You have a new ${leg} delivery offer${str(d.neighborhood) ? ` in ${str(d.neighborhood)}` : ""}.`, "Open your dashboard quickly. The offer ends in 2 minutes."], cta: ["Open my dashboard", "/rider"], details: [["Order", order]] };
    case "rider_assigned":
      return { subject: `Delivery assigned to you · ${order}`, lines: ["You accepted this delivery. It is now yours.", leg === "pickup" ? "Go to the customer to collect the clothes." : "Go to the fundi to collect the repaired clothes."], cta: ["Open my dashboard", "/rider"], details: [["Order", order], ["Area", str(d.neighborhood)]].filter(([, v]) => v) as [string, string][] };
    case "rider_collected":
      return { subject: `Pickup confirmed · ${order}`, lines: ["Your pickup is recorded.", leg === "pickup" ? "Now take the clothes to the fundi." : "Now take the clothes to the customer."], cta: ["Open my dashboard", "/rider"], details: [["Order", order]] };
    case "rider_completed":
      return { subject: `Delivery completed · ${order}`, lines: ["Your delivery is recorded as complete. Thank you!"], cta: ["Open my dashboard", "/rider"], details: [["Order", order]] };
    default:
      return null;
  }
}

export function renderEmail(template: string, data: Data, recipient: string, appUrl: string): RenderedEmail | null {
  const c = content(template, data);
  if (!c) return null;
  const hi = `Hi ${firstName(data, recipient)},`;
  const link = c.cta ? `${appUrl}${c.cta[1]}` : "";
  const rows = (c.details ?? []).map(([k, v]) => `<tr><td style="padding:6px 0;color:#6b7280;font-size:14px;width:90px">${esc(k)}</td><td style="padding:6px 0;font-size:14px;font-weight:bold;color:#1f2937">${esc(v)}</td></tr>`).join("");
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#1f2937">
<div style="max-width:520px;margin:0 auto;padding:28px 24px">
<div style="font-size:26px;font-weight:bold;letter-spacing:1px;color:${BRAND};margin-bottom:24px">SHONA</div>
<p style="font-size:16px;margin:0 0 14px">${esc(hi)}</p>
${c.lines.map((p) => `<p style="font-size:15px;line-height:1.55;margin:0 0 12px">${esc(p)}</p>`).join("")}
${rows ? `<table style="width:100%;border-top:1px solid #f1e3d6;border-bottom:1px solid #f1e3d6;margin:18px 0;border-collapse:collapse">${rows}</table>` : ""}
${c.cta ? `<p style="margin:26px 0"><a href="${esc(link)}" style="background:${BRAND};color:#ffffff;padding:13px 22px;border-radius:12px;text-decoration:none;font-weight:bold;display:inline-block">${esc(c.cta[0])}</a></p>` : ""}
<p style="font-size:13px;color:#6b7280;margin-top:28px">Shona · Clothes repairs, picked up and delivered.<br>Questions? Just reply to this email.</p>
</div></body></html>`;
  const details = (c.details ?? []).map(([k, v]) => `${k}: ${v}`).join("\n");
  const text = [hi, "", ...c.lines, details ? `\n${details}` : "", link ? `\n${c.cta![0]}: ${link}` : "", "\nShona"].join("\n");
  return { subject: c.subject, html, text };
}
