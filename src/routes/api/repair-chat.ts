import { createFileRoute } from "@tanstack/react-router";
import { handleRepairChat } from "@/lib/repair-chat.server";
export const Route = createFileRoute("/api/repair-chat")({
  server: { handlers: { POST: ({ request }) => handleRepairChat(request) } },
});
