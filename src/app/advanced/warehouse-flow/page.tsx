import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("warehouse-flow");

export default function Page() {
  return (
    <LabPage slug="warehouse-flow">
      <Build />
    </LabPage>
  );
}
