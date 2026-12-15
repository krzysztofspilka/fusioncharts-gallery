import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("election-night");

export default function Page() {
  return (
    <LabPage slug="election-night">
      <Build />
    </LabPage>
  );
}
