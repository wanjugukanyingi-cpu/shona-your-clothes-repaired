import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MobileFrame } from "@/components/MobileFrame";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { setState } from "@/lib/prototype-store";
import { toast } from "sonner";

export const Route = createFileRoute("/waitlist")({
  component: Waitlist,
  head: () => ({ meta: [{ title: "Join the Shona waitlist" }, { name: "description", content: "Shona clothing repair, alterations and local tailor pickups in Nairobi." }, { property: "og:title", content: "Join the Shona waitlist" }, { property: "og:description", content: "Shona clothing repair, alterations and local tailor pickups in Nairobi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

const schema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().min(7, "Enter a valid phone").max(20).regex(/^[+\d\s-]+$/, "Digits only"),
});

function Waitlist() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, phone });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("waitlist").insert({
      email: parsed.data.email,
      phone: parsed.data.phone,
    });
    setLoading(false);
    if (error) {
      toast.error("Something went wrong. Please try again.");
      return;
    }
    setState({ waitlistJoined: true });
    setSuccess(true);
  };

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-8">
        <Link to="/landing" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        {!success ? (
          <>
            <h1 className="text-3xl font-bold tracking-tight">Join the waitlist</h1>
            <p className="mt-2 text-muted-foreground">Be first to fix clothes from your couch.</p>

            <form onSubmit={onSubmit} className="mt-8 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="you@email.com" value={email}
                  onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone number</Label>
                <Input id="phone" type="tel" placeholder="+254 700 000 000" value={phone}
                  onChange={(e) => setPhone(e.target.value)} className="h-12 rounded-xl" required />
              </div>
              <Button type="submit" size="lg" disabled={loading} className="w-full h-14 rounded-2xl text-base mt-4">
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Join Waitlist"}
              </Button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col">
            <div className="flex-1 flex flex-col items-center justify-center text-center animate-fade-in">
              <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                <CheckCircle2 className="h-10 w-10 text-primary" />
              </div>
              <h2 className="text-2xl font-bold">You're on the list!</h2>
              <p className="mt-2 text-muted-foreground max-w-xs">
                We'll notify you when Shona launches in your area.
              </p>
            </div>
            <Button size="lg" className="h-14 rounded-2xl text-base" onClick={() => navigate({ to: "/onboarding" })}>
              Preview App
            </Button>
          </div>
        )}
      </div>
    </MobileFrame>
  );
}
