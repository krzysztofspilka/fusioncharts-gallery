import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("retirement-odds");

export default function Page() {
  return (
    <LabPage slug="retirement-odds">
      <Build />
    </LabPage>
  );
}
