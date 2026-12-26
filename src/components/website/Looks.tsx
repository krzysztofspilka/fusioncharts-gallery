import { MoonIcon, SunIcon } from "@/components/Icon";
import type { ChartMode } from "@/lib/skins";

/** Swatches to color a chart with, and the switch between its light and dark theme. `T` is whatever the chart takes as colors. */
export function Looks<T>({ looks, colors, mode, onColors, onMode }: {
  looks: readonly { name: string; swatch: readonly string[]; colors: T }[];
  colors: T;
  mode: ChartMode;
  onColors: (colors: T) => void;
  onMode: (mode: ChartMode) => void;
}) {
  return (
    <div className="web-bench-looks">
      {looks.map((look) => (
        <button key={look.name} type="button" className="web-bench-swatch" aria-label={`${look.name} colors`} title={look.name} aria-pressed={colors === look.colors} onClick={() => onColors(look.colors)}>
          {look.swatch.map((color) => (
            <i key={color} style={{ background: color }} />
          ))}
        </button>
      ))}
      <button type="button" className="web-round" aria-label={mode === "dark" ? "Use the light theme" : "Use the dark theme"} onClick={() => onMode(mode === "dark" ? "light" : "dark")}>
        {mode === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
      </button>
    </div>
  );
}
