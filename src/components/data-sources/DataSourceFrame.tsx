import { useCallback, useMemo, type ReactNode } from "react";
import { ExampleFrame } from "@/components/charts/ExampleFrame";
import { AI_PROMPT, CodePanel, FilesPanel, FooterButton, InstallPanel, type InstallWay } from "@/components/charts/FrameParts";
import { ExternalIcon } from "@/components/Icon";
import { openInCodePen, openInStackBlitz, snippetFiles, sourceInstallSteps, sourcePrompt, type CodeFile, type Framework, type PkgManager, type SnippetSource } from "@/lib/chart-export";
import { useCodeFramework } from "@/lib/code-framework";
import { useCsvSetup } from "@/lib/data-sources/csv-setup";
import { dataSourceCode, DOTNET_INSTALL } from "@/lib/data-sources/sources";
import { examplePrompt } from "@/lib/example-prompt";
import type { ChartMode } from "@/lib/skins";

interface Props {
  slug: string;
  /** The id of the card's place on its page. */
  anchor: string;
  title: string;
  /** What the reader does with the demo. */
  hint: string;
  /** How it works, for the AI prompt of code that runs on a server. */
  steps?: string[];
  /** The address of the sample file, for the card's footer. */
  data?: string;
  children: ReactNode;
}

/** The guide of the server's data engine, for its AI prompt. The address works anywhere, as the prompt leaves the site. */
const DATA_ENGINE = "https://www.fusioncharts.com/dev/fusioncharts-aspnet-visualization/data-engine/data-source-data-engine";

/** A data source's card: the live demo, its code in every framework, and what to install. */
export function DataSourceFrame({ slug, anchor, title, hint, steps = [], data, children }: Props) {
  const { source, server, alone } = dataSourceCode(slug, "light", useCsvSetup());
  return (
    <ExampleFrame
      anchor={anchor}
      title={title}
      hint={hint}
      code={(mode) => (server ? <FilesPanel label="File" tabs={server.map((file) => ({ id: file.name, label: file.name, files: [file] }))} /> : <ChartCode slug={slug} mode={mode} />)}
      install={(mode, way) => (server ? <ServerInstall title={title} hint={hint} steps={steps} files={server} way={way} /> : <ChartInstall slug={slug} mode={mode} way={way} />)}
      actions={source && alone ? (mode) => <OpenElsewhere slug={slug} mode={mode} /> : undefined}
      links={{ data }}
    >
      {children}
    </ExampleFrame>
  );
}

/** The card's chart as `chart-export` takes it. Only asked for on cards that have one. */
function useSource(slug: string, mode: ChartMode): { source: SnippetSource; also?: CodeFile } {
  const csv = useCsvSetup();
  return useMemo(() => {
    const { source, also } = dataSourceCode(slug, mode, csv);
    if (!source) throw new Error(`The data source card "${slug}" draws no chart in the browser`);
    return { source, also };
  }, [slug, mode, csv]);
}

function ChartCode({ slug, mode }: { slug: string; mode: ChartMode }) {
  const { source, also } = useSource(slug, mode);
  const files = useCallback((framework: Framework) => [...snippetFiles(source, framework), ...(also ? [also] : [])], [source, also]);
  return <CodePanel files={files} />;
}

function ChartInstall({ slug, mode, way }: { slug: string; mode: ChartMode; way: InstallWay }) {
  const { source, also } = useSource(slug, mode);
  const steps = useCallback((pm: PkgManager) => sourceInstallSteps(source, pm), [source]);
  const prompt = useCallback(() => [{ name: "prompt.md", code: sourcePrompt(source, also) }], [source, also]);
  return <InstallPanel steps={steps} prompt={prompt} way={way} />;
}

function OpenElsewhere({ slug, mode }: { slug: string; mode: ChartMode }) {
  const { source } = useSource(slug, mode);
  const [framework] = useCodeFramework();
  return (
    <>
      <FooterButton onClick={() => openInCodePen(source)}>
        CodePen <ExternalIcon size={14} />
      </FooterButton>
      <FooterButton onClick={() => openInStackBlitz(source, framework)}>
        StackBlitz <ExternalIcon size={14} />
      </FooterButton>
    </>
  );
}

function ServerInstall({ title, hint, steps, files, way }: { title: string; hint: string; steps: string[]; files: CodeFile[]; way: InstallWay }) {
  const prompt = examplePrompt({ title, goal: hint, steps, install: DOTNET_INSTALL[0].code, files, links: [{ label: "FusionCharts.NET data engine", url: DATA_ENGINE }] });
  const ways = DOTNET_INSTALL.map(({ id, label, code }) => ({ id, label, files: [{ name: "Install the package", code }] }));
  return <FilesPanel label="Package manager" tabs={[...ways, { ...AI_PROMPT, files: [{ name: "prompt.md", code: prompt }] }]} way={way} />;
}
