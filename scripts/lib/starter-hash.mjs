import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

/** What installs, builds and seeds leave in a project's folder. None of it is a source. */
export const LEFTOVERS = /(^|\/)(node_modules|dist|build|generated|storybook-static|test-results|playwright-report|__pycache__|target|obj|published|bin\/(Debug|Release)|log|tmp|\.(angular|astro|dart_tool|expo|next|nuxt|output|react-router|svelte-kit|tanstack|venv|DS_Store)|[^/]+\.db(-\w+)?|next-env\.d\.ts|expo-env\.d\.ts|[^/]+\.sqlite3(-\w+)?)(\/|$)/;

/** A short hash of every source file in a folder: names and contents, in a fixed order. A project's README doesn't count. */
export function starterHash(folder) {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .filter((name) => name !== "README.md" && !LEFTOVERS.test(name))
    .sort();
  const hash = createHash("sha256");
  for (const name of files) hash.update(`${name}\0`).update(readFileSync(join(folder, name))).update("\0");
  return hash.digest("hex").slice(0, 16);
}
