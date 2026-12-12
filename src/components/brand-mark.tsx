import { cn } from "@/lib/utils";

/** App identity: a faceted velvet gem with a completed-task tick. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn("size-9 shrink-0", className)}
      role="img"
      aria-label="AI Workplace Productivity Assistant"
    >
      <defs>
        <linearGradient id="bm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary-glow)" />
          <stop offset="1" stopColor="var(--chart-3)" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#bm-g)" />
      <path d="M20 6 32 15 20 34 8 15Z" fill="var(--background)" fillOpacity="0.28" />
      <path
        d="M8 15h24M20 6l-5 9 5 19 5-19z"
        stroke="var(--primary-foreground)"
        strokeOpacity="0.35"
        strokeWidth="1"
        fill="none"
      />
      <path
        d="m13.5 20 4.6 4.8 8.6-10"
        stroke="var(--primary-foreground)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
