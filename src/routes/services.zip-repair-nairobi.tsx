import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

export const Route = createFileRoute("/services/zip-repair-nairobi")({
  component: () => (
    <ServicePage
      h1="Zip Repair in Nairobi"
      tagline="Fast, affordable zipper repair and replacement — picked up and delivered across Nairobi CBD."
      bullets={[
        "Replace broken zippers on jeans, jackets, dresses & bags",
        "Fix stuck or split zippers without damaging your garment",
        "From KES 450 — pickup and delivery included",
        "2–3 day turnaround with vetted Nairobi tailors",
      ]}
    />
  ),
  head: () => ({
    meta: [
      { title: "Zip Repair Nairobi | Pickup & Delivery — Shona" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "Affordable zipper repair and replacement in Nairobi. Door-to-door pickup, vetted tailors, 2–3 day turnaround. Book online with Shona.",
      },
      { property: "og:title", content: "Zip Repair Nairobi — Shona" },
      { property: "og:description", content: "Door-to-door zipper repair in Nairobi CBD." },
    ],
  }),
});

export function ServicePage({
  h1,
  tagline,
  bullets,
}: {
  h1: string;
  tagline: string;
  bullets: string[];
}) {
  return (
    <main className="min-h-[100dvh] bg-background">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <Link to="/landing" className="text-sm text-muted-foreground">← Shona</Link>
        <h1 className="mt-6 text-4xl font-bold tracking-tight">{h1}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{tagline}</p>

        <ul className="mt-8 space-y-3">
          {bullets.map((b) => (
            <li key={b} className="flex items-start gap-3">
              <Check className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <span>{b}</span>
            </li>
          ))}
        </ul>

        <div className="mt-10">
          <Link to="/waitlist">
            <Button size="lg" className="rounded-2xl h-14 text-base px-8">
              Book a pickup
            </Button>
          </Link>
        </div>

        <section className="mt-12 border-t border-border pt-8">
          <h2 className="text-xl font-semibold">How it works</h2>
          <ol className="mt-4 space-y-2 text-sm text-muted-foreground list-decimal pl-5">
            <li>Choose a tailor near you in Nairobi CBD.</li>
            <li>Upload a photo of your item and describe the issue.</li>
            <li>Schedule pickup — we collect, repair, and deliver back.</li>
          </ol>
        </section>
      </div>
    </main>
  );
}
