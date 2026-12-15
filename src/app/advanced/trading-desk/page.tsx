import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("trading-desk");

export default function Page() {
  return (
    <LabPage slug="trading-desk">
      <Build />
    </LabPage>
  );
}
