/**
 * An integration's install commands for each package manager. The catalog writes them for npm, and the others follow from
 * how each one names the same command.
 */
const RUNNERS = {
  npm: { add: "npm install", run: "npx", create: "npm create" },
  pnpm: { add: "pnpm add", run: "pnpm dlx", create: "pnpm create" },
  yarn: { add: "yarn add", run: "yarn dlx", create: "yarn create" },
} as const;

type Runner = keyof typeof RUNNERS;
export const RUNNER_NAMES = Object.keys(RUNNERS) as Runner[];
const isRunner = (name: string): name is Runner => name in RUNNERS;

/** Commands of a package the project has installed already, which the others run by name. */
const INSTALLED = ["astro", "expo"];

/** The managers to offer. A project with no npm package has commands of its own language, which are the same for everyone. */
export const runnersFor = (install: string): string[] => (/\bnp[mx] /.test(install) ? RUNNER_NAMES : ["Terminal"]);

export function installWith(runner: string, install: string): string {
  if (runner === "npm" || !isRunner(runner)) return install;
  const { add, run, create } = RUNNERS[runner];
  return install
    .split("\n")
    .map((line) => {
      const [, tool = "", rest = ""] = line.match(/^npx (\S+)(.*)$/) ?? [];
      if (INSTALLED.includes(tool)) return `${runner} ${tool}${rest}`;
      if (tool) return `${run} ${tool}${rest}`;
      // npm needs `--` before the template's own options. The others pass them on, and yarn takes no version here.
      const made = line.match(/^npm (?:create|init) (\S+)(.*)$/);
      if (made) return `${create} ${runner === "yarn" ? made[1].replace(/@latest$/, "") : made[1]}${made[2].replace(" -- ", " ")}`;
      return line.replace(/^npm install/, add);
    })
    .join("\n");
}
