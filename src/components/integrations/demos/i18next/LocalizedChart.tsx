import { createInstance } from "i18next";
import { I18nextProvider, initReactI18next, useTranslation } from "react-i18next";
import { Chart } from "../chart/Chart";
import type { ChartTheme } from "../chart/chart-theme";
import { LAST_YEAR, SOLAR } from "../data/solar";
import { Choice } from "../ui/controls";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "de", label: "Deutsch" },
  { value: "hi", label: "हिन्दी" },
  { value: "ar", label: "العربية" },
];

const i18n = createInstance();
void i18n.use(initReactI18next).init({
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
  resources: {
    en: { translation: { title: "Solar electricity in {{year}}", unit: "Gigawatt-hours" } },
    de: { translation: { title: "Solarstrom im Jahr {{year}}", unit: "Gigawattstunden" } },
    hi: { translation: { title: "{{year}} में सौर बिजली", unit: "गीगावाट-घंटे" } },
    ar: { translation: { title: "الكهرباء الشمسية في عام {{year}}", unit: "جيجاواط ساعة" } },
  },
});

export function LocalizedChart() {
  return (
    <I18nextProvider i18n={i18n}>
      <SolarCard />
    </I18nextProvider>
  );
}

/** The browser knows how each language groups its digits. FusionCharts takes the separators as settings. */
function numberFormat(language: string) {
  const parts = new Intl.NumberFormat(`${language}-u-nu-latn`).formatToParts(12345678.9);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  const groups = parts.filter((item) => item.type === "integer").map((item) => item.value.length);
  return { formatNumberScale: "0", thousandSeparator: part("group"), decimalSeparator: part("decimal"), thousandSeparatorPosition: groups.slice(1).reverse().join(",") };
}

function SolarCard() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const country = new Intl.DisplayNames(language, { type: "region" });
  const rtl = i18n.dir() === "rtl";
  const title = t("title", { year: LAST_YEAR });
  const source = ({ paletteColors }: ChartTheme) => {
    const colors = paletteColors.split(",");
    const data = SOLAR.map(({ code, twh }, i) => ({ label: country.of(code), value: twh[twh.length - 1] * 1000, color: colors[i] }));
    return { chart: { ...numberFormat(language), hasRTLText: rtl ? "1" : "0", yAxisName: t("unit"), yAxisMaxValue: "1200000", showValues: "1", rotateValues: "1", placeValuesInside: "0" }, data: rtl ? data.toReversed() : data };
  };

  return (
    <div lang={language} dir={i18n.dir()} className="rounded-xl border border-border bg-card p-5 text-foreground">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <Choice label="Language" options={LANGUAGES} value={language} onChange={(next) => i18n.changeLanguage(next)} />
      </div>
      <Chart type="column2d" source={source} height={360} label={title} />
    </div>
  );
}
