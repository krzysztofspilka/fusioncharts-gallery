"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import type { FusionChartInstance } from "@/lib/fusion";
import type { Sample } from "@/components/dashboards/NuclearPlant.sim";
import type { TrendSpec } from "@/components/dashboards/NuclearPlant.charts";

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Hover {
  index: number;
  x: number;
  box: Box;
  width: number;
}

function canvasOf(chart: FusionChartInstance | undefined): Box | null {
  const config = (chart as unknown as { apiInstance?: { config?: Record<string, number | undefined> } } | undefined)?.apiInstance?.config;
  if (!config) return null;
  const { canvasLeft, canvasTop, canvasWidth, canvasHeight } = config;
  if (canvasLeft === undefined || canvasTop === undefined || !canvasWidth || !canvasHeight) return null;
  return { left: canvasLeft, top: canvasTop, width: canvasWidth, height: canvasHeight };
}

export function Crossline({
  getChart,
  spec,
  history,
  className,
  children,
}: {
  getChart: () => FusionChartInstance | undefined;
  spec: TrendSpec;
  history: Sample[];
  className: string;
  children: ReactNode;
}) {
  const [hover, setHover] = useState<Hover | null>(null);
  const count = history.length;

  const track = (event: MouseEvent<HTMLDivElement>) => {
    const box = canvasOf(getChart());
    if (!box || count < 2) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    if (px < box.left - 2 || px > box.left + box.width + 2 || py < box.top || py > box.top + box.height) {
      setHover(null);
      return;
    }
    const ratio = Math.min(1, Math.max(0, (px - box.left) / box.width));
    const index = Math.round(ratio * (count - 1));
    setHover({ index, x: box.left + (index * box.width) / (count - 1), box, width: rect.width });
  };

  const sample = hover ? history[Math.min(hover.index, count - 1)] : null;
  const tipLeft = hover ? (hover.x > hover.width - 200 ? hover.x - 192 : hover.x + 12) : 0;

  return (
    <div className={`relative ${className}`} onMouseMove={track} onMouseLeave={() => setHover(null)}>
      {children}
      {hover && sample && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute w-px bg-ink/70" style={{ left: hover.x, top: hover.box.top, height: hover.box.height }} />
          {spec.series.map((s) => {
            const axis = s.axis === "S" && spec.s ? spec.s : spec.p;
            const v = Math.min(axis.max, Math.max(axis.min, s.pick(sample)));
            const y = hover.box.top + hover.box.height * (1 - (v - axis.min) / (axis.max - axis.min));
            return (
              <span
                key={s.name}
                className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface"
                style={{ left: hover.x, top: y, backgroundColor: s.color }}
              />
            );
          })}
          <div
            className="absolute min-w-[180px] rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs shadow-sm"
            style={{ left: tipLeft, top: hover.box.top + 4 }}
          >
            <p className="mb-1 font-mono text-[11px] tabular-nums text-dim">{sample.label}</p>
            {spec.series.map((s) => (
              <p key={s.name} className="flex items-center gap-2 py-0.5">
                <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                <span className="text-muted">{s.name}</span>
                <span className="ml-auto pl-3 font-medium tabular-nums text-ink">
                  {s.pick(sample).toFixed(s.digits)}
                  <span className="ml-0.5 font-normal text-dim">{s.unit}</span>
                </span>
              </p>
            ))}
            {sample.marker && <p className="mt-1 border-t border-line pt-1 text-[11px] text-muted">{sample.marker}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
