import { inflateSync } from "node:zlib";
import greek400 from "@fontsource/inter/files/inter-greek-400-normal.woff?inline";
import greek600 from "@fontsource/inter/files/inter-greek-600-normal.woff?inline";
import greek700 from "@fontsource/inter/files/inter-greek-700-normal.woff?inline";
import latin400 from "@fontsource/inter/files/inter-latin-400-normal.woff?inline";
import latin600 from "@fontsource/inter/files/inter-latin-600-normal.woff?inline";
import latin700 from "@fontsource/inter/files/inter-latin-700-normal.woff?inline";
import latinExt400 from "@fontsource/inter/files/inter-latin-ext-400-normal.woff?inline";
import latinExt600 from "@fontsource/inter/files/inter-latin-ext-600-normal.woff?inline";
import latinExt700 from "@fontsource/inter/files/inter-latin-ext-700-normal.woff?inline";

/*
 * SVG text as outlines, for the share pictures. librsvg draws `<text>` with the build machine's fonts, and on macOS it
 * asks the system for them, so nothing written in the SVG can point it at a font file. Each `<text>` becomes a `<path>`
 * of Inter's glyphs instead, read from the @fontsource/inter files the build embeds, so every machine draws the same
 * picture. The SVG is the site's own: elements with quoted attributes, text in `<text>` or in `<tspan>` with its own x
 * and y, and font size, weight and anchor set on the element, an ancestor or a `style`.
 */

/** Each weight's subsets, tried in order for a character: Latin, then extended Latin, then Greek (π). */
const FILES: Record<400 | 600 | 700, string[]> = {
  400: [latin400, latinExt400, greek400],
  600: [latin600, latinExt600, greek600],
  700: [latin700, latinExt700, greek700],
};

type Weight = keyof typeof FILES;

/** The nearest weight the pictures carry, as CSS would choose it from these three. */
function weightOf(value: string | undefined): Weight {
  const w = value === "bold" ? 700 : value === "normal" || !value ? 400 : Number(value) || 400;
  return w <= 500 ? 400 : w < 650 ? 600 : 700;
}

/* ---------------------------------------------------------------- reading a WOFF file */

/** A point of a glyph's outline, in font units with y up. */
interface Pt {
  x: number;
  y: number;
  on: boolean;
}

interface Font {
  unitsPerEm: number;
  glyphOf: (code: number) => number | undefined;
  advance: (glyph: number) => number;
  /** Extra advance after `left` when `right` follows, in font units: kerning from the GPOS table. */
  kern: (left: number, right: number) => number;
  /** The glyph's outline as SVG path commands, each point written by `place` from font units. */
  outline: (glyph: number, place: (x: number, y: number) => string) => string;
}

/** The tables of a WOFF 1 file, each inflated when it was compressed. */
function woffTables(bytes: Buffer): Map<string, DataView> {
  const head = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (head.getUint32(0) !== 0x774f4646) throw new Error("Not a WOFF file");
  const tables = new Map<string, DataView>();
  for (let i = 0; i < head.getUint16(12); i++) {
    const at = 44 + i * 20;
    const tag = String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);
    const [offset, compressed, original] = [head.getUint32(at + 4), head.getUint32(at + 8), head.getUint32(at + 12)];
    const raw = bytes.subarray(offset, offset + compressed);
    const data = compressed < original ? inflateSync(raw) : raw;
    tables.set(tag, new DataView(data.buffer, data.byteOffset, data.byteLength));
  }
  return tables;
}

/** The character map: format 4 or 12 of the Unicode subtable. */
function readCmap(cmap: DataView): Map<number, number> {
  const map = new Map<number, number>();
  const count = cmap.getUint16(2);
  let best = -1;
  for (let i = 0; i < count; i++) {
    const [platform, encoding] = [cmap.getUint16(4 + i * 8), cmap.getUint16(6 + i * 8)];
    const offset = cmap.getUint32(8 + i * 8);
    const format = cmap.getUint16(offset);
    if ((platform === 3 && (encoding === 1 || encoding === 10)) || platform === 0) {
      if (format === 12 || (format === 4 && best < 0)) best = offset;
    }
  }
  if (best < 0) return map;
  if (cmap.getUint16(best) === 12) {
    for (let g = 0; g < cmap.getUint32(best + 12); g++) {
      const at = best + 16 + g * 12;
      const [start, end, glyph] = [cmap.getUint32(at), cmap.getUint32(at + 4), cmap.getUint32(at + 8)];
      for (let c = start; c <= end; c++) map.set(c, glyph + c - start);
    }
    return map;
  }
  const segs = cmap.getUint16(best + 6) / 2;
  const ends = best + 14;
  const starts = ends + segs * 2 + 2;
  const deltas = starts + segs * 2;
  const ranges = deltas + segs * 2;
  for (let s = 0; s < segs; s++) {
    const [start, end, delta, range] = [cmap.getUint16(starts + s * 2), cmap.getUint16(ends + s * 2), cmap.getInt16(deltas + s * 2), cmap.getUint16(ranges + s * 2)];
    for (let c = start; c <= end && c !== 0xffff; c++) {
      let glyph = (c + delta) & 0xffff;
      if (range) {
        const at = ranges + s * 2 + range + (c - start) * 2;
        glyph = cmap.getUint16(at);
        if (glyph) glyph = (glyph + delta) & 0xffff;
      }
      if (glyph) map.set(c, glyph);
    }
  }
  return map;
}

/** Index of a glyph in an OpenType coverage table, or -1. */
function coverageIndex(t: DataView, at: number, glyph: number): number {
  if (t.getUint16(at) === 1) {
    for (let i = 0; i < t.getUint16(at + 2); i++) if (t.getUint16(at + 4 + i * 2) === glyph) return i;
    return -1;
  }
  for (let i = 0; i < t.getUint16(at + 2); i++) {
    const r = at + 4 + i * 6;
    if (glyph >= t.getUint16(r) && glyph <= t.getUint16(r + 2)) return t.getUint16(r + 4) + glyph - t.getUint16(r);
  }
  return -1;
}

/** A glyph's class in an OpenType class definition table, 0 when it has none. */
function classOf(t: DataView, at: number, glyph: number): number {
  if (t.getUint16(at) === 1) {
    const first = t.getUint16(at + 2);
    return glyph >= first && glyph < first + t.getUint16(at + 4) ? t.getUint16(at + 6 + (glyph - first) * 2) : 0;
  }
  for (let i = 0; i < t.getUint16(at + 2); i++) {
    const r = at + 4 + i * 6;
    if (glyph >= t.getUint16(r) && glyph <= t.getUint16(r + 2)) return t.getUint16(r + 4);
  }
  return 0;
}

/** Bytes in a value record of this format, and where its XAdvance sits in it, or -1 when it has none. */
const valueSize = (format: number) => 2 * [...format.toString(2)].filter((b) => b === "1").length;
const xAdvanceAt = (format: number) => (format & 4 ? 2 * [1, 2].filter((bit) => format & bit).length : -1);

/** Pair kerning: the XAdvance of the first glyph from the pair adjustment lookups of the `kern` feature. */
function readKerning(gpos: DataView | undefined): (left: number, right: number) => number {
  if (!gpos) return () => 0;
  const features = gpos.getUint16(6);
  const lookups = gpos.getUint16(8);
  const indices = new Set<number>();
  for (let i = 0; i < gpos.getUint16(features); i++) {
    const r = features + 2 + i * 6;
    if (String.fromCharCode(gpos.getUint8(r), gpos.getUint8(r + 1), gpos.getUint8(r + 2), gpos.getUint8(r + 3)) !== "kern") continue;
    const feature = features + gpos.getUint16(r + 4);
    for (let k = 0; k < gpos.getUint16(feature + 2); k++) indices.add(gpos.getUint16(feature + 4 + k * 2));
  }
  const subtables: number[][] = [...indices]
    .sort((a, b) => a - b)
    .map((index) => {
      const lookup = lookups + gpos.getUint16(lookups + 2 + index * 2);
      const list: number[] = [];
      for (let s = 0; s < gpos.getUint16(lookup + 4); s++) {
        let sub = lookup + gpos.getUint16(lookup + 6 + s * 2);
        let type = gpos.getUint16(lookup);
        if (type === 9) {
          type = gpos.getUint16(sub + 2);
          sub += gpos.getUint32(sub + 4);
        }
        if (type === 2) list.push(sub);
      }
      return list;
    });
  const cache = new Map<number, number>();
  return (left, right) => {
    const key = left * 65536 + right;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    let total = 0;
    for (const list of subtables) {
      for (const sub of list) {
        const cov = coverageIndex(gpos, sub + gpos.getUint16(sub + 2), left);
        if (cov < 0) continue;
        const [f1, f2] = [gpos.getUint16(sub + 4), gpos.getUint16(sub + 6)];
        const [size1, size2, adv] = [valueSize(f1), valueSize(f2), xAdvanceAt(f1)];
        if (gpos.getUint16(sub) === 1) {
          const set = sub + gpos.getUint16(sub + 10 + cov * 2);
          const record = 2 + size1 + size2;
          let found = false;
          for (let p = 0; p < gpos.getUint16(set); p++) {
            const r = set + 2 + p * record;
            if (gpos.getUint16(r) !== right) continue;
            if (adv >= 0) total += gpos.getInt16(r + 2 + adv);
            found = true;
            break;
          }
          if (found) break;
        } else {
          const c1 = classOf(gpos, sub + gpos.getUint16(sub + 8), left);
          const c2 = classOf(gpos, sub + gpos.getUint16(sub + 10), right);
          const r = sub + 16 + (c1 * gpos.getUint16(sub + 14) + c2) * (size1 + size2);
          if (adv >= 0) total += gpos.getInt16(r + adv);
          break;
        }
      }
    }
    cache.set(key, total);
    return total;
  };
}

/** One contour of on- and off-curve points as SVG commands: quadratic curves, with the implied on-curve midpoints. */
function contourPath(points: Pt[], place: (x: number, y: number) => string): string {
  const n = points.length;
  if (!n) return "";
  const first = points.findIndex((p) => p.on);
  // Start on an on-curve point, or between the last and first points when every point is off the curve, and end there.
  const start: Pt = first >= 0 ? points[first] : { x: (points[n - 1].x + points[0].x) / 2, y: (points[n - 1].y + points[0].y) / 2, on: true };
  const path = first >= 0 ? [...points.slice(first + 1), ...points.slice(0, first + 1)] : [...points, start];
  let d = `M${place(start.x, start.y)}`;
  let control: Pt | null = null;
  for (const p of path) {
    if (p.on) {
      d += control ? `Q${place(control.x, control.y)} ${place(p.x, p.y)}` : `L${place(p.x, p.y)}`;
      control = null;
    } else {
      if (control) d += `Q${place(control.x, control.y)} ${place((control.x + p.x) / 2, (control.y + p.y) / 2)}`;
      control = p;
    }
  }
  return `${d}Z`;
}

function readFont(dataUrl: string): Font {
  const t = woffTables(Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64"));
  const need = (tag: string) => {
    const table = t.get(tag);
    if (!table) throw new Error(`The font has no ${tag} table`);
    return table;
  };
  const [head, maxp, hhea, hmtx, loca, glyf] = ["head", "maxp", "hhea", "hmtx", "loca", "glyf"].map(need);
  const glyphs = maxp.getUint16(4);
  const longLoca = head.getInt16(50) === 1;
  const metrics = hhea.getUint16(34);
  const locaAt = (g: number) => (longLoca ? loca.getUint32(g * 4) : loca.getUint16(g * 2) * 2);
  const cmap = readCmap(need("cmap"));

  /** A glyph's contours as points, composite glyphs resolved, in font units. */
  const points = (g: number, depth = 0): Pt[][] => {
    if (g >= glyphs || depth > 8) return [];
    const at = locaAt(g);
    if (locaAt(g + 1) === at) return [];
    const contours = glyf.getInt16(at);
    if (contours < 0) {
      const out: Pt[][] = [];
      let p = at + 10;
      for (;;) {
        const flags = glyf.getUint16(p);
        const part = glyf.getUint16(p + 2);
        p += 4;
        let dx = 0;
        let dy = 0;
        if (flags & 1) {
          [dx, dy] = flags & 2 ? [glyf.getInt16(p), glyf.getInt16(p + 2)] : [0, 0];
          p += 4;
        } else {
          [dx, dy] = flags & 2 ? [glyf.getInt8(p), glyf.getInt8(p + 1)] : [0, 0];
          p += 2;
        }
        let [a, b, c, d] = [1, 0, 0, 1];
        const f2dot14 = (o: number) => glyf.getInt16(o) / 16384;
        if (flags & 8) {
          a = d = f2dot14(p);
          p += 2;
        } else if (flags & 0x40) {
          [a, d] = [f2dot14(p), f2dot14(p + 2)];
          p += 4;
        } else if (flags & 0x80) {
          [a, b, c, d] = [f2dot14(p), f2dot14(p + 2), f2dot14(p + 4), f2dot14(p + 6)];
          p += 8;
        }
        for (const contour of points(part, depth + 1)) out.push(contour.map((q) => ({ x: a * q.x + c * q.y + dx, y: b * q.x + d * q.y + dy, on: q.on })));
        if (!(flags & 0x20)) break;
      }
      return out;
    }
    const ends = Array.from({ length: contours }, (_, i) => glyf.getUint16(at + 10 + i * 2));
    const count = contours ? ends[contours - 1] + 1 : 0;
    let p = at + 10 + contours * 2;
    p += 2 + glyf.getUint16(p);
    const flags: number[] = [];
    while (flags.length < count) {
      const f = glyf.getUint8(p++);
      flags.push(f);
      if (f & 8) for (let r = glyf.getUint8(p++); r > 0; r--) flags.push(f);
    }
    const coords = (short: number, same: number) => {
      const out: number[] = [];
      let v = 0;
      for (const f of flags) {
        if (f & short) v += f & same ? glyf.getUint8(p++) : -glyf.getUint8(p++);
        else if (!(f & same)) {
          v += glyf.getInt16(p);
          p += 2;
        }
        out.push(v);
      }
      return out;
    };
    const xs = coords(2, 16);
    const ys = coords(4, 32);
    return ends.map((end, i) => {
      const first = i ? ends[i - 1] + 1 : 0;
      return flags.slice(first, end + 1).map((f, k) => ({ x: xs[first + k], y: ys[first + k], on: Boolean(f & 1) }));
    });
  };

  return {
    unitsPerEm: head.getUint16(18),
    glyphOf: (code) => cmap.get(code),
    advance: (g) => hmtx.getUint16(Math.min(g, metrics - 1) * 4),
    kern: readKerning(t.get("GPOS")),
    outline: (g, place) => points(g).map((c) => contourPath(c, place)).join(""),
  };
}

const fonts = new Map<Weight, Font[]>();
const fontsOf = (weight: Weight): Font[] => {
  let list = fonts.get(weight);
  if (!list) {
    list = FILES[weight].map(readFont);
    fonts.set(weight, list);
  }
  return list;
};

/* ---------------------------------------------------------------- laying out a line */

const num = (v: number) => String(Math.round(v * 100) / 100);

/** One line of text as a path: its outline from the baseline at (x, y), placed by its anchor. */
function linePath(text: string, x: number, y: number, size: number, weight: Weight, anchor: string): string {
  const list = fontsOf(weight);
  const placed: { font: Font; glyph: number; pen: number }[] = [];
  let pen = 0;
  let prev: { font: Font; glyph: number } | null = null;
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    const font = list.find((f) => f.glyphOf(code) !== undefined) ?? list[0];
    const glyph = font.glyphOf(code) ?? 0;
    const k = size / font.unitsPerEm;
    if (prev && prev.font === font) pen += font.kern(prev.glyph, glyph) * k;
    placed.push({ font, glyph, pen });
    pen += font.advance(glyph) * k;
    prev = { font, glyph };
  }
  const left = anchor === "middle" ? x - pen / 2 : anchor === "end" ? x - pen : x;
  return placed
    .map(({ font, glyph, pen: at }) => {
      const k = size / font.unitsPerEm;
      return font.outline(glyph, (gx, gy) => `${num(left + at + gx * k)} ${num(y - gy * k)}`);
    })
    .join("");
}

/* ---------------------------------------------------------------- rewriting the SVG */

interface TextStyle {
  size: number;
  weight: string | undefined;
  anchor: string;
}

const attrsOf = (source: string): Map<string, string> => {
  const map = new Map<string, string>();
  for (const m of source.matchAll(/([^\s=/]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) map.set(m[1], m[2] ?? m[3] ?? "");
  return map;
};

/** The text properties an element sets, by attribute or in its `style`, over the ones it inherits. */
function styleOf(attrs: Map<string, string>, parent: TextStyle): TextStyle {
  const css = new Map<string, string>();
  for (const part of (attrs.get("style") ?? "").split(";")) {
    const at = part.indexOf(":");
    if (at > 0) css.set(part.slice(0, at).trim(), part.slice(at + 1).trim());
  }
  const pick = (name: string) => css.get(name) ?? attrs.get(name);
  const size = parseFloat(pick("font-size") ?? "");
  return { size: Number.isFinite(size) ? size : parent.size, weight: pick("font-weight") ?? parent.weight, anchor: pick("text-anchor") ?? parent.anchor };
}

const decode = (text: string) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

/** SVG's default white space handling: new lines and runs of spaces become one space, trimmed at both ends. */
const collapse = (text: string) => text.replace(/\s+/g, " ").trim();

/** Attributes that only shape text: dropped from the path that replaces it. */
const TEXT_ONLY = new Set(["x", "y", "font-size", "font-weight", "font-family", "text-anchor"]);

const TOKEN = /<!--[\s\S]*?-->|<(\/?)([A-Za-z][\w:.-]*)((?:\s+[^\s=>/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|[^<]+/g;

/** The SVG with every `<text>` drawn as a `<path>` of Inter outlines. */
export function outlineText(svg: string): string {
  const stack: TextStyle[] = [{ size: 16, weight: undefined, anchor: "start" }];
  const out: string[] = [];
  let text: { attrs: Map<string, string>; style: TextStyle; lines: { x: number; y: number; style: TextStyle; text: string }[] } | null = null;
  let span: { x: number; y: number; style: TextStyle; text: string } | null = null;
  for (const m of svg.matchAll(TOKEN)) {
    const [token, closing, tag, rawAttrs = "", selfClosing] = m;
    if (!tag) {
      if (span) span.text += token;
      else if (text && token.trim()) text.lines.push({ x: Number(text.attrs.get("x") ?? 0), y: Number(text.attrs.get("y") ?? 0), style: text.style, text: token });
      else if (!text) out.push(token);
      continue;
    }
    if (text) {
      if (tag === "tspan" && !closing) {
        const attrs = attrsOf(rawAttrs);
        span = { x: Number(attrs.get("x") ?? text.attrs.get("x") ?? 0), y: Number(attrs.get("y") ?? text.attrs.get("y") ?? 0), style: styleOf(attrs, text.style), text: "" };
        if (selfClosing) span = null;
      } else if (tag === "tspan") {
        if (span) text.lines.push(span);
        span = null;
      } else if (tag === "text" && closing) {
        const d = text.lines.map((l) => linePath(collapse(decode(l.text)), l.x, l.y, l.style.size, weightOf(l.style.weight), l.style.anchor)).join("");
        const kept = [...text.attrs].filter(([name]) => !TEXT_ONLY.has(name)).map(([name, value]) => ` ${name}="${value.replace(/"/g, "&quot;")}"`);
        if (d) out.push(`<path${kept.join("")} d="${d}"/>`);
        text = null;
        stack.pop();
      }
      continue;
    }
    if (closing) {
      stack.pop();
      out.push(token);
      continue;
    }
    const attrs = attrsOf(rawAttrs);
    const style = styleOf(attrs, stack[stack.length - 1]);
    if (tag === "text" && !selfClosing) {
      text = { attrs, style, lines: [] };
      stack.push(style);
      continue;
    }
    if (!selfClosing) stack.push(style);
    out.push(token);
  }
  return out.join("");
}
