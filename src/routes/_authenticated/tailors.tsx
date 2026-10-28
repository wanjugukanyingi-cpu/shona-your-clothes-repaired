import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { MobileFrame } from "@/components/MobileFrame";
import { Button } from "@/components/ui/button";
import { MapPin, Navigation, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/tailors")({
  component: Tailors,
  head: () => ({ meta: [{ title: "Tailors Available For Your Pickup — Shona" }, { name: "description", content: "Manage your Shona garment repair request." }, { property: "og:title", content: "Tailors Available For Your Pickup — Shona" }, { property: "og:description", content: "Manage your Shona garment repair request." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});

function Tailors() {
  const navigate = useNavigate();

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <MobileFrame>
      <div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Tailors Available For Your Pickup</h1>
          <div className="flex flex-col items-end gap-1 shrink-0 ml-3">
            <Link
              to="/orders"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary"
            >
              <Package className="h-4 w-4" /> Orders
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Sign out
            </button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3"><Button asChild variant="outline" size="sm"><Link to="/messages">Messages</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/fundi">Join as fundi</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/rider">Join as rider</Link></Button></div>
        <p className="mt-2 text-sm text-muted-foreground">A small, curated network of verified tailors near you.</p>

        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => navigate({ to: "/map-view", search: { nearest: undefined } })}
            aria-label="Find verified tailors near you"
            className="group flex h-40 w-40 items-center justify-center rounded-full bg-primary/10 transition-transform active:scale-95 hover:bg-primary/15"
            style={{ boxShadow: "var(--shadow-soft)" }}
          >
            <MapPin className="h-20 w-20 text-primary" strokeWidth={1.75} />
          </button>
          <p className="text-base font-medium text-foreground">Find verified tailors near you</p>
        </div>

        <Button
          onClick={() => navigate({ to: "/map-view", search: { nearest: 1 } })}
          className="h-14 w-full rounded-2xl text-base font-semibold"
        >
          <Navigation className="h-5 w-5" />
          Match me with the nearest tailor
        </Button>
      </div>
    </MobileFrame>
  );
}
