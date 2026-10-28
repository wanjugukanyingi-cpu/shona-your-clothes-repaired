import { createFileRoute } from "@tanstack/react-router";
import { ProviderWorkspace } from "@/components/ProviderWorkspace";
import { loadProviderWorkspace } from "@/lib/providers.functions";
export const Route = createFileRoute("/_authenticated/fundi")({
  loader: () => loadProviderWorkspace({ data: { kind: "tailor" } }),
  component: () => <ProviderWorkspace kind="tailor" data={Route.useLoaderData()} />,
  head: () => ({
    meta: [
      { title: "Fundi dashboard — Shona" },
      {
        name: "description",
        content: "Manage your fundi application, customer enquiries and garment repairs.",
      },
      { property: "og:title", content: "Fundi dashboard — Shona" },
      { property: "og:description", content: "Your Shona fundi enquiries and bookings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
