import { createFileRoute } from "@tanstack/react-router";
import { ProviderWorkspace } from "@/components/ProviderWorkspace";
import { loadProviderWorkspace } from "@/lib/providers.functions";
export const Route = createFileRoute("/_authenticated/rider")({
  loader: () => loadProviderWorkspace({ data: { kind: "delivery" } }),
  component: () => <ProviderWorkspace kind="delivery" data={Route.useLoaderData()} />,
  head: () => ({
    meta: [
      { title: "Boda boda dashboard — Shona" },
      {
        name: "description",
        content: "Apply to deliver garments and manage Shona delivery offers.",
      },
      { property: "og:title", content: "Boda boda dashboard — Shona" },
      { property: "og:description", content: "Your garment pickup and return delivery workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
