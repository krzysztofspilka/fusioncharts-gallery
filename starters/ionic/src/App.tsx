import { IonApp, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonHeader, IonPage, IonRange, IonTitle, IonToolbar } from "@ionic/react";
import { useEffect, useState } from "react";
import { chartTheme, watchTheme } from "./chart-theme";
import { FusionChart } from "./FusionChart";
import { LAST_YEAR, SOLAR, YEARS } from "./solar";

/** Where one color of the dial ends and the next begins, in terawatt-hours. */
const STEPS = [0, 400, 800, 1200, 1600, 2000];

export function App() {
  const [year, setYear] = useState(LAST_YEAR);
  const [theme, setTheme] = useState(() => chartTheme(document.body));
  useEffect(() => watchTheme(document.body, () => setTheme(chartTheme(document.body))), []);

  const total = Math.round(SOLAR.reduce((sum, { twh }) => sum + twh[YEARS.indexOf(year)], 0));
  const colors = theme.paletteColors.split(",");
  const source = {
    chart: {
      ...theme,
      lowerLimit: STEPS[0],
      upperLimit: STEPS.at(-1),
      majorTMNumber: STEPS.length,
      majorTMHeight: "4",
      tickValueDistance: "2",
      formatNumberScale: "1",
      baseFontSize: "12",
      showValue: "0",
      gaugeInnerRadius: "62%",
      gaugeFillMix: "{light-0}",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartTopMargin: "0",
    },
    colorRange: { color: STEPS.slice(1).map((maxValue, i) => ({ minValue: STEPS[i], maxValue, code: [colors[2], colors[1], colors[6], colors[3], colors[7]][i] })) },
    dials: { dial: [{ value: total, bgColor: theme.valueFontColor, borderAlpha: "0", baseWidth: "8" }] },
  };
  return (
    <IonApp>
      <IonPage>
        <IonHeader>
          <IonToolbar>
            <IonTitle>Solar electricity</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent>
          <div className="solar">
            <IonCard>
              <IonCardHeader>
                <IonCardSubtitle>Eight countries together in {year}</IonCardSubtitle>
                <IonCardTitle>{total.toLocaleString("en-US")} TWh</IonCardTitle>
              </IonCardHeader>
              <IonCardContent>
                <FusionChart type="angulargauge" width="100%" height="240" dataFormat="json" dataSource={source} />
                <IonRange aria-label="Year" min={YEARS[0]} max={LAST_YEAR} value={year} snaps ticks={false} pin onIonInput={({ detail }) => setYear(Number(detail.value))}>
                  <span slot="start">{YEARS[0]}</span>
                  <span slot="end">{LAST_YEAR}</span>
                </IonRange>
              </IonCardContent>
            </IonCard>
          </div>
        </IonContent>
      </IonPage>
    </IonApp>
  );
}
