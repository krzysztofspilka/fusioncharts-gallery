/**
 * The areas of FusionCharts map definitions, read from the CDN without running them: each area's id and name. Shared
 * by the scripts that build the Map explorer's data.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const CDN = "https://cdn.fusioncharts.com/fusioncharts/4.3.0/maps";

const decode = (s) => JSON.parse(`"${s}"`);

/** The areas of a map file, as [id, name]. Most files write `label`, a few `labels[].text`. */
function areasOf(source) {
  const starts = [...source.matchAll(/(?:"((?:[^"\\]|\\.)+)"|([A-Za-z0-9_$.-]+))\s*:\s*\{\s*(?:"?options"?\s*:\s*\{[^{}]*\}\s*,\s*)?"?outlines"?\s*:/g)];
  return starts.map((m, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].index : source.length;
    const body = source.slice(m.index, end);
    const label = body.match(/[,{]\s*"?label"?\s*:\s*"((?:[^"\\]|\\.)*)"/) ?? body.match(/[,{]\s*"?text"?\s*:\s*"((?:[^"\\]|\\.)*)"/);
    const id = m[1] !== undefined ? decode(m[1]) : m[2];
    return [id, label ? decode(label[1]).trim() : id];
  });
}

async function fetchAreas(alias) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${CDN}/fusioncharts.${alias}.js`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`${alias}: HTTP ${res.status}`);
      return areasOf(await res.text());
    } catch (error) {
      if (attempt >= 3) throw error;
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
}

/** The areas of every map in `aliases`, by alias. With `cache`, a JSON file, what was read before is reused and kept. */
export async function loadAreas(aliases, cache) {
  const cached = cache && existsSync(cache) ? JSON.parse(readFileSync(cache, "utf8")) : {};
  const todo = aliases.filter((a) => !cached[a]?.length);
  let done = 0;
  const worker = async () => {
    while (todo.length) {
      const alias = todo.shift();
      cached[alias] = await fetchAreas(alias);
      if (++done % 100 === 0) process.stderr.write(`  read ${done} maps\n`);
    }
  };
  await Promise.all(Array.from({ length: 12 }, worker));
  if (cache) writeFileSync(cache, JSON.stringify(cached));
  return cached;
}
