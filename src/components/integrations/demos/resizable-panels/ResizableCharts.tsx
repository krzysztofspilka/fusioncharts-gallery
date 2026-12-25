import { Group, Panel, Separator } from "react-resizable-panels";
import { Chart } from "../chart/Chart";
import { compareCountries, countryHistory, countryShares } from "../data/sources";
import { LAST_YEAR } from "../data/solar";

const PANEL = "h-full rounded-xl border border-border bg-card p-3";
const HANDLE = "group grid place-items-center outline-none";
const GRIP = "rounded-full bg-border group-hover:bg-primary group-focus-visible:bg-primary";

export function ResizableCharts() {
  return (
    <div className="h-[36rem] text-foreground">
      <Group orientation="vertical">
        <Panel defaultSize="52%" minSize="30%">
          <div className={PANEL}>
            <Chart type="bar2d" source={compareCountries(LAST_YEAR)} height="100%" label={`Solar electricity by country in ${LAST_YEAR}`} />
          </div>
        </Panel>
        <Separator aria-label="Resize the upper and lower charts" className={`${HANDLE} h-4`}>
          <span className={`${GRIP} h-1 w-12`} />
        </Separator>
        <Panel minSize="30%">
          <Group>
            <Panel defaultSize="40%" minSize="25%">
              <div className={PANEL}>
                <Chart type="doughnut2d" source={countryShares(LAST_YEAR)} height="100%" label={`Each country's share in ${LAST_YEAR}`} />
              </div>
            </Panel>
            <Separator aria-label="Resize the left and right charts" className={`${HANDLE} w-4`}>
              <span className={`${GRIP} h-12 w-1`} />
            </Separator>
            <Panel minSize="35%">
              <div className={PANEL}>
                <Chart type="area2d" source={countryHistory("Spain")} height="100%" label="Solar electricity in Spain by year" />
              </div>
            </Panel>
          </Group>
        </Panel>
      </Group>
    </div>
  );
}
