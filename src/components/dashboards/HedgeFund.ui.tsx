import { memo, useEffect, useState, type ReactNode } from "react";
import { FusionRender } from "@/components/FusionRender";
import { Panel as KitPanel, Segmented } from "@/components/dashboards/kit";
import type { Pack } from "@/lib/catalog";
import type { FusionChartInstance, FusionRenderProps } from "@/lib/fusion";

const PACKS: Pack[] = ["charts", "powercharts", "widgets"];
export const MAP_PACKS: Pack[] = ["maps"];

export type Tone = "up" | "down" | "warn" | null;

// Not the kit's TONE_TEXT: this fund uses up, down and warn tones with its own light-mode colours.
export const TONE_TEXT: Record<Exclude<Tone, null>, string> = {
  up: "text-[#0f7a47] dark:text-[#3dd68c]",
  down: "text-[#bb1f35] dark:text-[#ff5d6c]",
  warn: "text-[#965a00] dark:text-[#f5a623]",
};

export const toneOf = (v: number, eps = 1e-9): Tone => (v > eps ? "up" : v < -eps ? "down" : null);
export const toneClass = (t: Tone) => (t ? TONE_TEXT[t] : "text-ink");

export function sign(v: number, digits = 2, suffix = "%"): string {
  const s = Math.abs(v).toFixed(digits);
  if (Number(s) === 0) return `${s}${suffix}`;
  return `${v > 0 ? "+" : "−"}${s}${suffix}`;
}

export function money(v: number, digits = 1): string {
  const s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (Number(Math.abs(v).toFixed(digits)) === 0) return `$${s}m`;
  return `${v > 0 ? "+" : "−"}$${s}m`;
}

export const MONO_LABEL = "font-mono text-[10.5px] uppercase tracking-[0.14em] text-dim";

interface ChartProps {
  type: string;
  dataSource: object;
  label: string;
  className: string;
  packs?: Pack[];
  map?: string;
  name?: string;
  onChart?: (name: string, chart: FusionChartInstance | null) => void;
  events?: FusionRenderProps["events"];
  px?: number;
}

// Not the kit's LiveChart: Chart takes new data sources as props after the first draw and reports instances by name.
function ChartInner({ type, dataSource, label, className, packs = PACKS, map, name, onChart, events, px }: ChartProps) {
  const [initial] = useState(dataSource);
  const [ready, setReady] = useState(false);
  const [handlers] = useState(() => ({
    ...events,
    renderComplete: (event: { sender: FusionChartInstance }) => {
      setReady(true);
      if (name && onChart) onChart(name, event.sender);
    },
  }));
  useEffect(
    () => () => {
      if (name && onChart) onChart(name, null);
    },
    [name, onChart],
  );
  return (
    <div role="img" aria-label={label} className={className}>
      <FusionRender
        packs={packs}
        map={map ?? null}
        type={type}
        width="100%"
        height={px ?? "100%"}
        dataFormat="json"
        dataSource={ready ? dataSource : initial}
        events={handlers}
      />
    </div>
  );
}

export const Chart = memo(
  ChartInner,
  (a, b) => a.dataSource === b.dataSource && a.type === b.type && a.className === b.className && a.label === b.label,
);

type FrozenProps = Omit<ChartProps, "dataSource"> & { build: () => object };

export const Frozen = memo(
  function Frozen({ build, ...props }: FrozenProps) {
    const [dataSource] = useState(build);
    return <Chart {...props} dataSource={dataSource} />;
  },
  () => true,
);

/**
 * The kit's Panel with this dashboard's prop names. `flush` lets a table or a split body run to the card's edges,
 * under a rule.
 */
export function Panel({
  title,
  meta,
  aside,
  className,
  flush = false,
  children,
}: {
  title: string;
  meta?: string;
  aside?: ReactNode;
  className?: string;
  flush?: boolean;
  children: ReactNode;
}) {
  return (
    <KitPanel title={title} subtitle={meta} aside={aside} className={className} bodyClassName={flush ? "-mx-4 -mb-4 border-t border-line sm:-mx-5 sm:-mb-5" : undefined}>
      {children}
    </KitPanel>
  );
}

/** The kit's Segmented with this dashboard's option shape. */
export function Seg<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return <Segmented label={label} options={options.map((o) => ({ value: o.id, label: o.label }))} value={value} onChange={onChange} />;
}

export function Key({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span
        className="h-0 w-3.5 border-t-2"
        style={{ borderColor: color, borderTopStyle: dashed ? "dashed" : "solid" }}
        aria-hidden="true"
      />
      {label}
    </li>
  );
}

export function Swatch({ color, label }: { color: string; label: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className="size-2.5 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
      {label}
    </li>
  );
}
