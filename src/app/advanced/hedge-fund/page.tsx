import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("hedge-fund");

export default function Page() {
  return (
    <LabPage slug="hedge-fund">
      <Build />
    </LabPage>
  );
}
