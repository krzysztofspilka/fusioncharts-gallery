import { cn } from "@/lib/cn";

/** Points written as "Name: what it is", with the name in bold. */
export function PointList({ points, className }: { points: readonly string[]; className?: string }) {
  return (
    <ul className={cn("list-disc space-y-1.5 pl-5 text-base leading-7 text-muted marker:text-brand", className)}>
      {points.map((point) => {
        const [, label, text] = point.match(/^([^:]+: )(.*)$/) ?? [point, "", point];
        return (
          <li key={point}>
            {label && <strong className="font-semibold text-ink">{label}</strong>}
            {text}
          </li>
        );
      })}
    </ul>
  );
}
