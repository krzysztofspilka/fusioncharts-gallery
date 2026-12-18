import { Snippet } from "@/components/Snippet";
import { Section } from "./Section";

const SCRIPT = `<script defer src="/vendor/fusionlens/0.1.0/auto.js"></script>`;

const ROWS = `import FusionCharts from 'fusioncharts';
import { FusionLens } from '@fusioncharts/lens';

const lens = FusionLens.init(FusionCharts, { attach: 'manual' });
const view = lens.explore(document.querySelector('#weekly'), [
  { date: '2026-03-02', tickets: 35 },
  { date: '2026-03-09', tickets: 42 },
]);`;

const WAYS = [
  {
    title: "A page with charts",
    text: "Serve the bundle with your app and add one script. Lens finds the supported charts on the page, including ones drawn later.",
    label: "index.html",
    code: SCRIPT,
  },
  {
    title: "Rows of data",
    text: "Pass your FusionCharts and the rows. Lens draws a chart of them with its toolbar on top.",
    label: "weekly.js",
    code: ROWS,
  },
];

export function LensInstall() {
  return (
    <Section id="install" title="Install" lead="Two ways in. Both use the FusionCharts your app already loads.">
      <div className="grid gap-4 lg:grid-cols-2">
        {WAYS.map((way) => (
          <div key={way.title} className="flex min-w-0 flex-col gap-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">{way.title}</h3>
              <p className="mt-1 text-pretty text-sm leading-6 text-muted">{way.text}</p>
            </div>
            <Snippet label={way.label} code={way.code} compact />
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs leading-5 text-dim">Lens reads the page, so in Next.js call it from an effect, after the page has mounted.</p>
    </Section>
  );
}
