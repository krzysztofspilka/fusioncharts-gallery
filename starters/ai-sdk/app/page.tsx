import { MAX_QUESTION } from "@/lib/chart-spec";
import { AskForChart } from "./ask-for-chart";

export default function Page() {
  return (
    <main>
      <h1>Ask for a chart</h1>
      <p>Ask about solar electricity by country. The model picks the chart, and the figures come from the data.</p>
      <AskForChart maxLength={MAX_QUESTION} />
      <p>Source: Ember, checked against IRENA</p>
    </main>
  );
}
