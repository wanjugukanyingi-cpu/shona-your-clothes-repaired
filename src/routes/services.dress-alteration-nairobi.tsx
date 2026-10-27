import { createFileRoute } from "@tanstack/react-router";
import { ServicePage } from "./services.zip-repair-nairobi";

export const Route = createFileRoute("/services/dress-alteration-nairobi")({
  component: () => (
    <ServicePage
      h1="Dress Alteration in Nairobi"
      tagline="Professional dress hemming, taking-in, and resizing — delivered to your door."
      bullets={[
        "Hemming, taking-in, letting-out, strap adjustments",
        "Bridal, formal & everyday dresses",
        "From KES 300 — clear pricing, no surprises",
        "2–3 day turnaround across Nairobi CBD",
      ]}
    />
  ),
  head: () => ({
    meta: [
      { title: "Dress Alteration Nairobi | Tailors Near You — Shona" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "Expert dress alterations in Nairobi — hemming, resizing, bridal. Door-to-door pickup and delivery with vetted tailors. Book with Shona.",
      },
      { property: "og:title", content: "Dress Alteration Nairobi — Shona" },
      { property: "og:description", content: "Door-to-door dress alterations in Nairobi CBD." },
    ],
  }),
});
