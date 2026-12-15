import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("rank-race");

export default function Page() {
  return (
    <LabPage slug="rank-race">
      <Build />
    </LabPage>
  );
}
