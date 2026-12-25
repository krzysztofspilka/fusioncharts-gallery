import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Chart } from "../chart/Chart";
import type { ChartTheme } from "../chart/chart-theme";
import { countryHistory } from "../data/sources";
import { LAST_YEAR, SOLAR, YEARS, solarIn } from "../data/solar";
import { Action } from "../ui/controls";

const TILES = SOLAR.slice(0, 6);

export function MotionTiles() {
  const [open, setOpen] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const close = () => {
    setOpen(null);
    opener.current?.focus();
  };

  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}>
      <div className="relative">
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {TILES.map(({ name, twh }) => (
            <li key={name}>
              <motion.button
                layoutId={name}
                type="button"
                onClick={(event) => {
                  opener.current = event.currentTarget;
                  setOpen(name);
                }}
                className="block w-full cursor-pointer rounded-xl border border-border bg-card p-4 text-left text-foreground hover:bg-secondary"
              >
                <span className="flex flex-wrap justify-between gap-x-2 text-sm">
                  <span className="font-medium">{name}</span>
                  <span className="text-muted-foreground tabular-nums">{twh[twh.length - 1]} TWh</span>
                </span>
                <Trend country={name} />
              </motion.button>
            </li>
          ))}
        </ul>
        <AnimatePresence>{open && <FullView key={open} country={open} onClose={close} />}</AnimatePresence>
      </div>
    </MotionConfig>
  );
}

/** A small line without axes. */
function Trend({ country }: { country: string }) {
  const line = (theme: ChartTheme) => {
    const { chart, data } = countryHistory(country)(theme);
    return { chart: { ...chart, bgAlpha: "0", canvasBgAlpha: "0", showLabels: "0", showYAxisValues: "0", divLineAlpha: "0", showToolTip: "0", drawAnchors: "0", lineThickness: "3" }, data };
  };
  return <Chart type="spline" source={line} height={120} label={`${country}, ${YEARS[0]} to ${LAST_YEAR}`} />;
}

function FullView({ country, onClose }: { country: string; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const [settled, setSettled] = useState(false);
  useEffect(() => panel.current?.focus(), []);

  return (
    <motion.div
      ref={panel}
      layoutId={country}
      onLayoutAnimationComplete={() => setSettled(true)}
      role="dialog"
      aria-label={`${country} in detail`}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        onClose();
      }}
      className="absolute inset-0 z-10 flex flex-col gap-3 rounded-xl border border-border bg-card p-5 text-foreground outline-none"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold">{country}</h3>
          <p className="text-sm text-muted-foreground">
            From {solarIn(country).twh[0]} to {solarIn(country).twh.at(-1)} TWh of solar electricity
          </p>
        </div>
        <Action onClick={onClose}>Close</Action>
      </div>
      {settled && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-0 flex-1">
          <Chart type="area2d" source={countryHistory(country)} height="100%" label={`Solar electricity in ${country} by year`} />
        </motion.div>
      )}
    </motion.div>
  );
}
