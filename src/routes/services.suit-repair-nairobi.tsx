import { createFileRoute } from "@tanstack/react-router";
import { ServicePage } from "./services.zip-repair-nairobi";

export const Route = createFileRoute("/services/suit-repair-nairobi")({
  component: () => (
    <ServicePage
      h1="Suit Repair in Nairobi"
      tagline="Tailored suit repairs, alterations and restoration — collected and returned to you."
      bullets={[
        "Trouser hemming, jacket resizing, lining repair",
        "Button replacement & seam reinforcement",
        "From KES 400 — pickup & delivery included",
        "Discreet handling by vetted Nairobi master tailors",
      ]}
    />
  ),
  head: () => ({
    meta: [
      { title: "Suit Repair Nairobi | Pickup & Delivery — Shona" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "Premium suit repair and alteration in Nairobi. Hemming, resizing, button & seam work. Door-to-door pickup with Shona.",
      },
      { property: "og:title", content: "Suit Repair Nairobi — Shona" },
      { property: "og:description", content: "Door-to-door suit repair in Nairobi CBD." },
    ],
  }),
});
