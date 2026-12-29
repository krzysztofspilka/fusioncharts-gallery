/**
 * The areas of FusionCharts map definitions, read from the CDN without running them: each area's id, name and size as
 * drawn. Shared
 * by the scripts that build the Map explorer's data.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const CDN = "https://cdn.fusioncharts.com/fusioncharts/4.3.0/maps";

const decode = (s) => JSON.parse(`"${s}"`);

/** The areas of a map file, as [id, name, size, down]. Most files write `label`, a few `labels[].text`. */
function areasOf(source) {
  const starts = [...source.matchAll(/(?:"((?:[^"\\]|\\.)+)"|([A-Za-z0-9_$.-]+))\s*:\s*\{\s*(?:"?options"?\s*:\s*\{[^{}]*\}\s*,\s*)?"?outlines"?\s*:/g)];
  return starts.map((m, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].index : source.length;
    const body = source.slice(m.index, end);
    const label = body.match(/[,{]\s*"?label"?\s*:\s*"((?:[^"\\]|\\.)*)"/) ?? body.match(/[,{]\s*"?text"?\s*:\s*"((?:[^"\\]|\\.)*)"/);
    const id = m[1] !== undefined ? decode(m[1]) : m[2];
    const { size, down } = measure(body);
    return [id, label ? decode(label[1]).trim() : id, Math.round(size), Math.round(down)];
  });
}

/** The size of a drawn area, in the square units of its map, and how far down the map it lies. */
function measure(body) {
  const outlines = body.match(/outlines"?\s*:\s*\[([\s\S]*?)\]\s*\]/)?.[1] ?? "";
  let size = 0;
  let down = 0;
  for (const ring of outlines.split("[")) {
    // Letters are the drawing's commands. A number may be written as 5e3.
    const flat = ring.replace(/[^\d.,\-A-Za-z]/g, "").split(",").filter((t) => t !== "" && Number.isFinite(Number(t))).map(Number);
    const points = Array.from({ length: Math.floor(flat.length / 2) }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
    if (points.length < 3) continue;
    const twice = points.reduce((sum, [x1, y1], i) => { const [x2, y2] = points[(i + 1) % points.length]; return sum + x1 * y2 - x2 * y1; }, 0);
    const part = Math.abs(twice / 2);
    size += part;
    down += (part * points.reduce((sum, [, y]) => sum + y, 0)) / points.length;
  }
  return { size, down: size ? down / size : 0 };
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
