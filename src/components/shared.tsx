import { Link } from "@tanstack/react-router";
import { AlertTriangle, Check, Copy, KeyRound, ShieldAlert } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { Level } from "@/lib/data";
import { cn } from "@/lib/utils";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8", className)}>
      {children}
      <Disclaimer />
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-glow">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold text-gradient sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">{description}</p>
      </div>
      {actions}
    </div>
  );
}

export function Disclaimer({ compact }: { compact?: boolean }) {
  if (compact)
    return (
      <p className="text-center text-xs text-muted-foreground">
        AI answers can be wrong. Verify important facts and avoid sharing confidential data.
      </p>
    );
  return (
    <aside className="flex gap-3 rounded-xl border border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary-glow" />
      <p>
        <span className="font-semibold text-foreground">Responsible AI notice.</span> AI-generated content can be
        inaccurate, incomplete or out of date. Verify facts, figures and recommendations before relying on them, and
        apply your own professional judgement. Your tasks, chats and API key are stored only in this browser, but
        whatever you type is sent to the AI provider you selected — do not enter confidential, personal or regulated
        information.
      </p>
    </aside>
  );
}

export function SetupNotice() {
  return (
    <div className="velvet-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary-glow">
        <KeyRound className="size-5" />
      </div>
      <div className="flex-1">
        <h2 className="text-base font-semibold">AI is not set up yet</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          This tool only shows real AI output, so nothing will be generated until you add your own API key from
          OpenAI, Google Gemini or OpenRouter. It takes about a minute.
        </p>
      </div>
      <Button asChild variant="hero">
        <Link to="/settings">Add API key</Link>
      </Button>
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm">
      <AlertTriangle className="size-4 shrink-0 text-destructive" />
      <p className="min-w-0 flex-1 break-words">{message}</p>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
    return true;
  } catch {
    toast.error("Couldn't copy — select the text and copy it manually.");
    return false;
  }
}

export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className={className}
      disabled={!text.trim()}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }
      }}
    >
      {done ? <Check /> : <Copy />}
      {label}
    </Button>
  );
}

const LEVEL_STYLES: Record<Level, string> = {
  high: "border-primary/50 bg-primary/20 text-primary-foreground",
  medium: "border-warning/40 bg-warning/10 text-warning",
  low: "border-border bg-muted text-muted-foreground",
};

export function LevelBadge({ level, prefix }: { level: Level; prefix?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize", LEVEL_STYLES[level])}>
      {prefix ? `${prefix}: ` : ""}
      {level}
    </span>
  );
}
