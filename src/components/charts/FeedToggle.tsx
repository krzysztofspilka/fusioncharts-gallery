import { cn } from "@/lib/cn";

/**
 * Pause and Play for a chart that streams data. Its label names what it does next, so it carries no pressed state. In a
 * chart card it sits in the toolbar (`inline`); elsewhere it is drawn over the chart's top-right corner.
 */
export function FeedToggle({ paused, onToggle, inline = false }: { paused: boolean; onToggle: () => void; inline?: boolean }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      data-feed-toggle
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border border-control-line bg-control px-2.5 text-xs font-medium text-ink transition hover:border-muted hover:bg-control-hover pointer-coarse:h-10",
        !inline && "absolute right-2 top-2 z-10",
      )}
    >
      <svg viewBox="0 0 16 16" width={14} height={14} fill="currentColor" aria-hidden="true" focusable="false" className="shrink-0">
        {paused ? (
          <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z" />
        ) : (
          <>
            <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
            <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
          </>
        )}
      </svg>
      {paused ? "Play" : "Pause"}
    </button>
  );
}
