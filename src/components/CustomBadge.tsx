/** The "Custom" label on a demo FusionCharts has no chart type for: real text, and drawn unlike "New" on purpose. */
export function CustomBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`shrink-0 rounded-md border border-dashed border-line-strong px-1.5 text-[10px] font-semibold leading-4 text-muted ${className}`}>
      Custom
    </span>
  );
}
