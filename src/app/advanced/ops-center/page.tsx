import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("ops-center");

export default function Page() {
  return (
    <LabPage slug="ops-center">
      <Build />
    </LabPage>
  );
}
