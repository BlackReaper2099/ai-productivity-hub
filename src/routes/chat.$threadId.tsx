import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const ChatWindow = lazy(() => import("@/components/chat-window"));

export const Route = createFileRoute("/chat/$threadId")({
  component: ThreadPage,
});

function ThreadPage() {
  const { threadId } = Route.useParams();
  return (
    <ClientOnly fallback={null}>
      <Suspense fallback={null}>
        <ChatWindow key={threadId} threadId={threadId} />
      </Suspense>
    </ClientOnly>
  );
}
