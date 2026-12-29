import { useState } from "react";
import { LiveChart, usePusher } from "@/components/dashboards/kit";
import { useChartTheme } from "@/components/charts/ChartTheme";
import type { Pack } from "@/lib/catalog";
import { MAP_BANDS, MAP_CAPTION, MAP_RANGE, MAP_REGIONS } from "@/lib/data-sources/samples";
import { novaTokens, type ChartMode } from "@/lib/skins";
import { WORLD, worldSource } from "./map-source";
import { CHART_BOX, DemoCard, RangeField, SampleNote } from "./parts";

const PACKS: Pack[] = ["maps"];

type Values = Record<string, number>;

/** The palette colors of the four bands, from the lowest values to the highest. */
const BAND_HUES = [2, 7, 4, 0];

/** The map's data source: a color for each band of the scale, then one value per region, by its id. */
function mapSource(values: Values, mode: ChartMode) {
  const { palette } = novaTokens(mode);
  const colorrange = {
    gradient: "0",
    color: MAP_BANDS.map((band, i) => ({ minvalue: String(band.min), maxvalue: String(band.max), code: palette[BAND_HUES[i]], label: band.label })),
  };
  return worldSource(
    mode,
    MAP_CAPTION,
    colorrange,
    MAP_REGIONS.map((region) => ({ id: region.id, value: values[region.id] })),
  );
}

/**
 * The "Map data" page's demo: the world map, with a slider for each region. A slider changes one value in the list
 * the map reads, which names its region by id, and the map redraws.
 */
export function MapDemo() {
  const { mode } = useChartTheme();
  const [values, setValues] = useState<Values>(() => Object.fromEntries(MAP_REGIONS.map((region) => [region.id, region.value])));
  const pusher = usePusher();

  function setValue(id: string, value: number) {
    const next = { ...values, [id]: value };
    setValues(next);
    pusher.push(`${mode}:${MAP_REGIONS.map((region) => next[region.id]).join(",")}`, () => mapSource(next, mode), true);
  }

  return (
    <DemoCard>
      <div className="@container">
        <div className="grid @3xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
          <fieldset className="min-w-0 border-b border-line p-4 @3xl:border-b-0 @3xl:border-r">
            <legend className="float-left mb-3 w-full text-sm font-medium text-ink">Value of each region, by id</legend>
            <div className="clear-both grid gap-x-6 gap-y-2 @md:grid-cols-2 @3xl:grid-cols-1">
              {MAP_REGIONS.map((region) => (
                <RangeField
                  key={region.id}
                  label={region.name}
                  hint={region.id}
                  value={values[region.id]}
                  min={MAP_RANGE.min}
                  max={MAP_RANGE.max}
                  step={MAP_RANGE.step}
                  onChange={(value) => setValue(region.id, value)}
                />
              ))}
            </div>
          </fieldset>
          <div className="min-w-0 p-3">
            <LiveChart packs={PACKS} map={WORLD} type={`maps/${WORLD}`} label="World map colored by the value of each region" className={CHART_BOX} build={() => mapSource(values, mode)} onReady={pusher.attach} version={mode} />
            <div className="px-1 pt-2">
              <SampleNote />
            </div>
          </div>
        </div>
      </div>
    </DemoCard>
  );
}
