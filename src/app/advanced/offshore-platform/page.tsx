import { LabPage, labMetadata } from "@/components/lab/LabPage";
import { Build } from "./build";

export const metadata = labMetadata("offshore-platform");

export default function Page() {
  return (
    <LabPage slug="offshore-platform">
      <Build />
    </LabPage>
  );
}
