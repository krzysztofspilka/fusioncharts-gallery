import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("nuclear-plant");

export default function Page() {
  return (
    <LabPage slug="nuclear-plant">
      <Build />
    </LabPage>
  );
}
