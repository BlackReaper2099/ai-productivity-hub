import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { latestThreadId } from "@/lib/data";

export const Route = createFileRoute("/chat/")({
  component: ChatIndex,
});

// Opens the most recent conversation (or a fresh one) at its own address.
function ChatIndex() {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: "/chat/$threadId", params: { threadId: latestThreadId() }, replace: true });
  }, [navigate]);
  return null;
}
