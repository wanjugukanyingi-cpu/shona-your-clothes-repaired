import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useCallback } from "react";
import { MobileFrame } from "@/components/MobileFrame";
import { Button } from "@/components/ui/button";
import { MessageCircle, ArrowLeft } from "lucide-react";
import { listHumanChats } from "@/lib/provider-chat.functions";
import { useProviderUpdates } from "@/hooks/use-provider-updates";
export const Route = createFileRoute("/_authenticated/messages/")({
  loader: () => listHumanChats(),
  component: Messages,
  head: () => ({
    meta: [
      { title: "Messages — Shona" },
      { name: "description", content: "Chat with your Shona fundi or assigned delivery rider." },
      { property: "og:title", content: "Messages — Shona" },
      {
        property: "og:description",
        content: "Your private garment enquiries and delivery conversations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
function Messages() {
  const { chats, userId } = Route.useLoaderData(),
    router = useRouter(),
    refresh = useCallback(() => {
      void router.invalidate();
    }, [router]);
  useProviderUpdates(refresh);
  return (
    <MobileFrame>
      <main className="min-h-dvh px-5 py-8">
        <Button asChild variant="ghost" className="mb-4">
          <Link to="/tailors">
            <ArrowLeft />
            Home
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold">Messages</h1>
        <div className="mt-5 divide-y divide-border">
          {!chats.length && (
            <p className="py-10 text-center text-muted-foreground">No conversations yet.</p>
          )}
          {chats.map((c) => (
            <Link
              key={c.id}
              to="/messages/$chatId"
              params={{ chatId: c.id }}
              className="flex items-center gap-3 py-5"
            >
              <MessageCircle className="text-primary" />
              <div className="min-w-0">
                <p className="break-words font-semibold">
                  {c.customer_id === userId ? c.provider_name : c.customer_name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {c.closed_at
                    ? "Closed"
                    : c.order_id
                      ? `Booking ${c.order_id}`
                      : "Garment enquiry"}
                </p>
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link to="/fundi">Fundi dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/rider">Rider dashboard</Link>
          </Button>
        </div>
      </main>
    </MobileFrame>
  );
}
