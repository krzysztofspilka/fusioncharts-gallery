import { useMemo, type ReactNode } from "react";
import { ExampleFrame, type ExampleLinks } from "@/components/charts/ExampleFrame";
import { AI_PROMPT, FilesPanel } from "@/components/charts/FrameParts";
import type { CodeFile } from "@/lib/chart-export";
import { examplePrompt } from "@/lib/example-prompt";
import { installWith, runnersFor } from "@/lib/integrations/install";
import { DOCS_URL } from "@/lib/site";

interface Props {
  title: string;
  /** What the reader does with the demo. */
  hint: string;
  /** What the integration does, for the AI prompt. */
  goal: string;
  steps: string[];
  /** The install commands, written for npm. */
  install: string;
  files: CodeFile[];
  /** The files that the integration's own build on. */
  shared: CodeFile[];
  /** Data the example loads that is in none of its files, for the AI prompt. */
  data: CodeFile[];
  /** Leaves room around a live demo, which has cards of its own. */
  inset: boolean;
  links: ExampleLinks;
  children: ReactNode;
}

const DOCS = { label: "FusionCharts", url: DOCS_URL };

/** An integration page's card: its demo, its files with a tab for each, and what to install. */
export function IntegrationFrame({ title, hint, goal, steps, install, files, shared, data, inset, links, children }: Props) {
  const code = useMemo(
    () => [...files.map((file) => ({ id: file.name, label: file.name.split("/").pop()!, files: [file] })), ...(shared.length > 0 ? [{ id: "shared", label: "Shared files", files: shared }] : [])],
    [files, shared],
  );
  const ways = useMemo(() => {
    const name = install.includes("\n") ? "Run these commands in order" : "Install the packages";
    const references = [...(links.docs ? [{ label: links.docsOf ?? "Docs", url: links.docs }] : []), DOCS];
    const prompt = examplePrompt({ title, goal, steps, install, files: [...files, ...shared], data, links: references });
    return [
      ...runnersFor(install).map((runner) => ({ id: runner, label: runner, files: [{ name, code: installWith(runner, install) }] })),
      { ...AI_PROMPT, files: [{ name: "prompt.md", code: prompt }] },
    ];
  }, [title, goal, steps, install, files, shared, data, links]);

  return (
    <ExampleFrame title={title} hint={hint} inset={inset} code={() => <FilesPanel label="File" tabs={code} />} install={(_mode, way) => <FilesPanel label="Package manager" tabs={ways} way={way} />} links={links}>
      {children}
    </ExampleFrame>
  );
}
