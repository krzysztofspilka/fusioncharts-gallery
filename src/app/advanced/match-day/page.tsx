import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("match-day");

export default function Page() {
  return (
    <LabPage slug="match-day">
      <Build />
    </LabPage>
  );
}
