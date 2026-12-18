"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import type { FusionChartInstance } from "@/lib/fusion";

interface CanvasBox {
  canvasLeft: number;
  canvasTop: number;
  canvasWidth: number;
  canvasHeight: number;
}

export interface ProbeSeries {
  name: string;
  color: string;
  unit: string;
  min: number;
  max: number;
  values: number[];
  colors?: string[];
}

interface Hover {
  index: number;
  x: number;
  box: CanvasBox;
  width: number;
}

function canvasOf(chart: FusionChartInstance | undefined): CanvasBox | null {
  const config = (chart as unknown as { apiInstance?: { config?: Partial<CanvasBox> } } | undefined)?.apiInstance?.config;
  if (!config) return null;
  const { canvasLeft, canvasTop, canvasWidth, canvasHeight } = config;
  if (canvasLeft === undefined || canvasTop === undefined || !canvasWidth || !canvasHeight) return null;
  return { canvasLeft, canvasTop, canvasWidth, canvasHeight };
}

export function Probe({
  getChart,
  name,
  labels,
  series,
  banded,
  className,
  children,
}: {
  getChart: (name: string) => FusionChartInstance | undefined;
  name: string;
  labels: string[];
  series: ProbeSeries[];
  banded: boolean;
  className: string;
  children: ReactNode;
}) {
  const [hover, setHover] = useState<Hover | null>(null);
  const count = labels.length;

  const track = (event: MouseEvent<HTMLDivElement>) => {
    const box = canvasOf(getChart(name));
    if (!box) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const { canvasLeft: left, canvasTop: top, canvasWidth: w, canvasHeight: h } = box;
    if (px < left - 2 || px > left + w + 2 || py < top || py > top + h) {
      setHover(null);
      return;
    }
    const ratio = Math.min(1, Math.max(0, (px - left) / w));
    const index = banded ? Math.min(count - 1, Math.floor(ratio * count)) : Math.round(ratio * (count - 1));
    const x = banded ? left + ((index + 0.5) * w) / count : left + (index * w) / (count - 1);
    setHover({ index, x, box, width: rect.width });
  };

  const tipLeft = hover ? (hover.x > hover.width - 190 ? hover.x - 182 : hover.x + 12) : 0;

  return (
    <div className={`relative ${className}`} onMouseMove={track} onMouseLeave={() => setHover(null)}>
      {children}
      {hover && hover.index < count && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {banded ? (
            <div
              className="absolute bg-ink/15"
              style={{ left: hover.x - hover.box.canvasWidth / count / 2 - 1, width: hover.box.canvasWidth / count + 2, top: hover.box.canvasTop, height: hover.box.canvasHeight }}
            />
          ) : (
            <div className="absolute w-px bg-ink/45" style={{ left: hover.x, top: hover.box.canvasTop, height: hover.box.canvasHeight }} />
          )}
          {!banded &&
            series.map((s) => {
              const v = s.values[hover.index];
              const y = hover.box.canvasTop + hover.box.canvasHeight * (1 - (Math.min(s.max, Math.max(s.min, v)) - s.min) / (s.max - s.min));
              return (
                <span
                  key={s.name}
                  className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface"
                  style={{ left: hover.x, top: y, backgroundColor: s.color }}
                />
              );
            })}
          <div
            className="absolute min-w-[170px] rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs shadow-sm"
            style={{ left: tipLeft, top: hover.box.canvasTop + 4 }}
          >
            <p className="mb-1 font-mono text-[11px] tabular-nums text-dim">{labels[hover.index]}</p>
            {series.map((s) => (
              <p key={s.name} className="flex items-center gap-2 py-0.5">
                <span className="size-2 rounded-sm" style={{ backgroundColor: s.colors?.[hover.index] ?? s.color }} />
                <span className="text-muted">{s.name}</span>
                <span className="ml-auto pl-3 font-medium tabular-nums text-ink">
                  {s.values[hover.index].toLocaleString("en-US")}
                  {s.unit && <span className="ml-0.5 font-normal text-dim">{s.unit}</span>}
                </span>
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
