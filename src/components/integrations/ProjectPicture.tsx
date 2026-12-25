import { useChartTheme } from "@/components/charts/ChartTheme";
import { withBase } from "@/lib/base-path";

/** The picture of an example project, light or dark as the card's theme menu says. */
export function ProjectPicture({ slug, line }: { slug: string; line: string }) {
  const { mode } = useChartTheme();
  return <img src={withBase(`/integrations/${slug}-${mode}.webp`)} alt={`The example project: ${line}`} width="1100" height="640" decoding="async" className="block h-auto w-full" />;
}
