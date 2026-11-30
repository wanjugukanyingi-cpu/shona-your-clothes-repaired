import { describe, expect, it } from "vitest";
import { renderEmail } from "./email/templates.server";

// Every template name the database triggers can queue must render, or the email would fail.
const QUEUED = ["welcome","booking_confirmed","order_status","fundi_response","repair_ready","rider_assigned_customer","support_received","support_update",
  "provider_received","provider_approved","provider_rejected","provider_suspended","fundi_new_job","fundi_pickup_collected","fundi_pickup_completed",
  "fundi_return_collected","fundi_return_completed","rider_offer","rider_assigned","rider_collected","rider_completed"];

describe("Shona emails", () => {
  it.each(QUEUED)("renders %s", (t) => {
    const e = renderEmail(t, { order_id: "SH-1", kind: "delivery", status: "delivered", leg: "pickup" }, "jane.doe@example.com", "https://app.test");
    expect(e?.subject).toBeTruthy();
    expect(e?.html).toContain("https://app.test");
  });
  it("greets by the account name, falling back to the email name", () => {
    expect(renderEmail("welcome", { account_name: "Patience Kanyingi" }, "x@y.com", "https://a")?.text).toMatch(/^Hi Patience,/);
    expect(renderEmail("welcome", {}, "wanjiru@y.com", "https://a")?.text).toMatch(/^Hi Wanjiru,/);
  });
  it("escapes customer-entered text", () => {
    expect(renderEmail("provider_rejected", { reason: "<b>x</b>" }, "a@b.c", "https://a")?.html).not.toContain("<b>x</b>");
  });
});
