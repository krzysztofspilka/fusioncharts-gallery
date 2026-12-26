/**
 * Looks up a chart type's settings, as the docs' reference has them, for whoever writes the docs.
 *
 *   node scripts/docs/settings.mjs                      every chart type
 *   node scripts/docs/settings.mjs column2d             its parts, and how many settings each has
 *   node scripts/docs/settings.mjs column2d tooltip     every setting with "tooltip" in its name or text
 */
import { readFileSync } from "node:fs";

const { groups, entries, charts } = JSON.parse(readFileSync(new URL("../../src/lib/docs/reference/settings.json", import.meta.url), "utf8"));
const [type, ...words] = process.argv.slice(2).map((word) => word.toLowerCase());
if (!type) console.log(Object.keys(charts).join(" "));
else if (!charts[type]) console.log(`No chart type "${type}". Run it without arguments for the list.`);
else
  for (const [group, ids] of charts[type]) {
    const [label, object] = groups[group];
    if (!words.length) console.log(`${object}  ${label} (${ids.length})`);
    for (const id of words.length ? ids : []) {
      const [name, text, kind, range, fallback] = entries[id];
      if (words.every((word) => `${name} ${text}`.toLowerCase().includes(word))) console.log(`${object}  ${name}  [${[kind, range, fallback && `default ${fallback}`].filter(Boolean).join("; ")}]  ${text}`);
    }
  }
