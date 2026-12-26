import type { CodeFile } from "@/lib/chart-export";
import { rulesSection, taskSection } from "@/lib/ai-prompt";

/** The AI prompt of an example that is more than one chart's settings: what it does, how, its data and its files. */
export interface ExamplePrompt {
  title: string;
  /** What to build, in a sentence or two. */
  goal: string;
  steps: readonly string[];
  /** The command that installs what the example needs. */
  install: string;
  files: readonly CodeFile[];
  /** Data files that only the prompt shows, such as the ones a live demo loads from this site. */
  data?: readonly CodeFile[];
  links: readonly { label: string; url: string }[];
}

/** The files that hold an example's numbers. They come before the code, and a prompt shortened for a link keeps them. */
const HOLDS_DATA = /(^|\/)solar\.(ts|js|csv|json)$|\.csv$/;

const block = (file: CodeFile) => ["", `### ${file.name}`, "", ["```" + (file.name.match(/\.(\w+)$/)?.[1] ?? ""), file.code, "```"].join("\n")];

export function examplePrompt({ title, goal, steps, install, files, data = [], links }: ExamplePrompt): string {
  const numbers = [...files.filter((file) => HOLDS_DATA.test(file.name)), ...data];
  return [
    [`# Build "${title}"`],
    taskSection(
      "Build this example now. Everything you need is in this message, so start right away. Don't ask me for data.",
      "If you can see my project, add the example to it. If not, give me every file in full, ready to copy.",
      `${numbers.length > 0 ? "Use the data below exactly as it is. " : ""}Once it works, tell me in one sentence which file to change to use my own data.`,
    ),
    ["## What to build", "", goal],
    ["## Setup", "", "- Use the latest version of each package.", "", "```bash", install, "```"],
    ["## How it works", "", ...steps.map((step) => `- ${step}`)],
    numbers.length > 0 ? ["## Data", ...numbers.flatMap(block)] : [],
    ["## Code", ...files.filter((file) => !numbers.includes(file)).flatMap(block)],
    links.length > 0 ? ["## References", "", ...links.map((link) => `- ${link.label}: ${link.url}`)] : [],
    rulesSection(),
  ]
    .filter((section) => section.length > 0)
    .map((section) => section.join("\n"))
    .join("\n\n");
}
