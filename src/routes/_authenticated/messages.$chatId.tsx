import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileFrame } from "@/components/MobileFrame";
import { ProviderChat } from "@/components/ProviderChat";
import { ArrowLeft } from "lucide-react";
export const Route = createFileRoute("/_authenticated/messages/$chatId")({
  component: () => {
    const { chatId } = Route.useParams();
    return (
      <MobileFrame>
        <main className="min-h-dvh px-5 py-6">
          <Link
            to="/messages"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground"
          >
            <ArrowLeft className="size-4" />
            Messages
          </Link>
          <h1 className="mt-4 text-xl font-semibold">Shona chat</h1>
          <ProviderChat id={chatId} />
        </main>
      </MobileFrame>
    );
  },
  head: () => ({
    meta: [
      { title: "Private provider chat — Shona" },
      {
        name: "description",
        content: "Discuss your garment repair or delivery with your Shona provider.",
      },
      { property: "og:title", content: "Private provider chat — Shona" },
      { property: "og:description", content: "Your private Shona conversation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
