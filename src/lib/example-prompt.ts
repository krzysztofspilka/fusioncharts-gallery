import type { CodeFile } from "@/lib/chart-export";
import { taskAndRules } from "@/lib/ai-prompt";

/** The AI prompt of an example that is more than one chart's settings: what it does, how, and its files. */
export interface ExamplePrompt {
  title: string;
  /** What to build, in a sentence or two. */
  goal: string;
  steps: readonly string[];
  /** The command that installs what the example needs. */
  install: string;
  files: readonly CodeFile[];
  links: readonly { label: string; url: string }[];
}

const fence = (file: CodeFile) => ["```" + (file.name.match(/\.(\w+)$/)?.[1] ?? ""), file.code, "```"].join("\n");

export function examplePrompt({ title, goal, steps, install, files, links }: ExamplePrompt): string {
  return [
    [`# Build "${title}"`, "", "Paste this into your AI coding assistant to rebuild this example in your own app."],
    ["## What to build", "", goal],
    ["## Setup", "", "- Use the latest version of each package.", "", "```bash", install, "```"],
    ["## How it works", "", ...steps.map((step) => `- ${step}`)],
    ["## Code", ...files.flatMap((file) => ["", `### ${file.name}`, "", fence(file)])],
    ["## References", "", ...links.map((link) => `- ${link.label}: ${link.url}`)],
    taskAndRules("Rebuild this example in [my app]. Then adapt it to [my data]."),
  ]
    .map((section) => section.join("\n"))
    .join("\n\n");
}
