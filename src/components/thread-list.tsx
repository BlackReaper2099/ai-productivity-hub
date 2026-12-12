import { Link, useNavigate } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ensureEmptyThread, threadsStore } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function ThreadList({
  activeId,
  onNavigate,
}: {
  activeId: string | undefined;
  onNavigate?: () => void;
}) {
  const threads = useStore(threadsStore);
  const navigate = useNavigate();
  const sorted = [...threads].sort((a, b) => b.updatedAt - a.updatedAt);

  const newChat = () => {
    onNavigate?.();
    void navigate({ to: "/chat/$threadId", params: { threadId: ensureEmptyThread() } });
  };

  const remove = (id: string) => {
    threadsStore.set((prev) => prev.filter((t) => t.id !== id));
    if (id === activeId) void navigate({ to: "/chat" });
  };

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <Button variant="hero" onClick={newChat}>
        <Plus /> New chat
      </Button>
      <p className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Chat history
      </p>
      <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1">
        {sorted.length === 0 && (
          <li className="px-2 text-sm text-muted-foreground">No conversations yet.</li>
        )}
        {sorted.map((t) => (
          <li
            key={t.id}
            className={cn(
              "group/thread flex items-center rounded-lg",
              t.id === activeId ? "bg-accent text-accent-foreground" : "hover:bg-muted",
            )}
          >
            <Link
              to="/chat/$threadId"
              params={{ threadId: t.id }}
              {...(onNavigate ? { onClick: onNavigate } : {})}
              className="min-w-0 flex-1 truncate px-3 py-2 text-sm"
            >
              {t.title}
            </Link>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Delete ${t.title}`}
              className="opacity-60 hover:opacity-100"
              onClick={() => remove(t.id)}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
