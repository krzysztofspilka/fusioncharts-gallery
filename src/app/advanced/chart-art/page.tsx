import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("chart-art");

export default function Page() {
  return (
    <LabPage slug="chart-art">
      <Build />
    </LabPage>
  );
}
