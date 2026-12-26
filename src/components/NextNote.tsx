import { NEXT_DYNAMIC } from "@/lib/react-snippet";
import { cn } from "@/lib/cn";

export function NextNote({ className }: { className?: string }) {
  return (
    <p data-testid="next-note" className={cn("text-note leading-5 text-muted", className)}>
      In Next.js, load the chart with <code className="break-all font-mono text-ink">{NEXT_DYNAMIC}</code>
    </p>
  );
}
