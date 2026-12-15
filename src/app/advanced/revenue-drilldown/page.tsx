import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("revenue-drilldown");

export default function Page() {
  return (
    <LabPage slug="revenue-drilldown">
      <Build />
    </LabPage>
  );
}
