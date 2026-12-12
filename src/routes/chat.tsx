import { createFileRoute, Outlet, useParams } from "@tanstack/react-router";
import { History } from "lucide-react";
import { useState } from "react";

import { ThreadList } from "@/components/thread-list";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { threadsStore } from "@/lib/data";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "AI Chatbot — AI Workplace Productivity Assistant" },
      {
        name: "description",
        content:
          "A workplace assistant for emails, reports, brainstorming, research and problem-solving, with saved conversations.",
      },
      { property: "og:title", content: "AI Chatbot — AI Workplace Productivity Assistant" },
      {
        property: "og:description",
        content:
          "A workplace assistant for emails, reports, brainstorming, research and problem-solving, with saved conversations.",
      },
    ],
  }),
  component: ChatLayout,
});

function ChatLayout() {
  const { threadId } = useParams({ strict: false });
  const threads = useStore(threadsStore);
  const [open, setOpen] = useState(false);
  const title = threads.find((t) => t.id === threadId)?.title ?? "Chatbot";

  return (
    <div className="flex h-full min-h-0">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-sidebar/60 lg:block">
        <ThreadList activeId={threadId} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-border px-4 py-2 lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button size="sm" variant="outline">
                <History /> History
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetHeader className="p-3 pb-0">
                <SheetTitle>Conversations</SheetTitle>
              </SheetHeader>
              <ThreadList activeId={threadId} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="min-w-0 truncate text-sm text-muted-foreground">{title}</span>
        </div>
        <div className="min-h-0 flex-1">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
