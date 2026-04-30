// Edge function: send welcome email to new waitlist signups.
// Uses Lovable AI Gateway not needed; this is a simple email sender stub.
// For now, just logs. Wire to your email provider (Resend, etc.) when ready.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { email } = await req.json();
    console.log(`[waitlist-welcome] Welcome email queued for: ${email}`);
    // TODO: integrate Resend/SendGrid here.
    // Subject: "Welcome to Shona"
    // Body: "You're on the waitlist. We'll notify you when we launch."
    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
