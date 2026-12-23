import type { ChartConfig } from "@/lib/builders";
import { attr, onCard } from "@/lib/thumbs/radial";
import { list, num, str, type Raw } from "@/lib/thumbs/read";
import { isTextColour } from "@/lib/thumbs/svg";

/**
 * Thumbnails for custom drawings (annotation shapes on a hidden chart): the shapes and their text, scaled into the
 * card. Pale fills and white borders follow the site theme, and long outlines are thinned, so a globe stays a few KB.
 */
const VIEW_W = 160;
const VIEW_H = 90;

const channels = (color: string): number[] | null => {
  const hex = color.replace("#", "");
  return /^[0-9a-f]{6}$/i.test(hex) ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) : null;
};

const lightness = (color: string) => {
  const ch = channels(color);
  return ch ? (0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]) / 255 : null;
};

const neutral = (color: string) => {
  const ch = channels(color);
  return ch ? Math.max(...ch) - Math.min(...ch) < 16 : false;
};

/**
 * A fill as the card shows it, with its opacity. Light-theme fills that stand for the background (white, pale greys)
 * take the card's own colours in either theme; greyish mid-light fills (a globe's land, the figures a pictogram does
 * not count) take its strong border colour; pale tints (an empty battery, an ocean, a quiet cell) keep their hue at
 * low opacity, so they stay tints on a dark card; and the site's own ink follows its text colour.
 */
function paintAttrs(color: string, alpha: unknown): string {
  let opacity = alpha === undefined || alpha === "" ? 1 : num(alpha) / 100;
  let fill = color;
  const light = lightness(color);
  const ch = channels(color);
  if (light === null || !ch) return ` fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ""}`;
  const spread = Math.max(...ch) - Math.min(...ch);
  const tint = () => {
    const t = onCard(`#${color.replace("#", "")}`);
    fill = t.color;
    opacity *= t.opacity ?? 1;
  };
  if (light > 0.9) {
    if (neutral(color)) fill = light > 0.97 ? "var(--surface)" : "var(--surface-2)";
    else tint();
  } else if (light > 0.72 && spread < 30) fill = "var(--border-strong)";
  else if (light > 0.72 && Math.min(...ch) >= 200) tint();
  else if (light < 0.15 && spread <= 20 && isTextColour(`#${color.replace("#", "")}`)) fill = "var(--text)";
  return ` fill="${fill}"${opacity < 1 ? ` opacity="${Math.round(opacity * 100) / 100}"` : ""}`;
}

/** Lines also follow the theme when they are grid-pale or label-dark. */
function themedLine(color: string): string {
  const light = lightness(color);
  if (light === null) return color;
  if (light > 0.97) return "var(--surface)";
  if (light > 0.8) return "var(--border)";
  if (light < 0.2 && isTextColour(`#${color.replace("#", "")}`)) return "var(--text)";
  return color;
}

const int = (v: unknown) => Math.round(num(v));

const opacity = (alpha: unknown) => (alpha === undefined || alpha === "" ? "" : ` opacity="${num(alpha) / 100}"`);

/** Keeps a path's corners and drops points closer than `gap` to the last one kept; other commands pass through. */
function thin(path: string, gap: number): string {
  if (/[^MLZmlz0-9.,\-\se]/.test(path)) return path;
  const out: string[] = [];
  let last: [number, number] | null = null;
  for (const part of path.match(/[MLZ][^MLZ]*/gi) ?? []) {
    const cmd = part[0].toUpperCase();
    if (cmd === "Z") {
      out.push("Z");
      continue;
    }
    const [x, y] = part.slice(1).split(/[ ,]+/).filter(Boolean).map(Number);
    if (cmd === "L" && last && Math.hypot(x - last[0], y - last[1]) < gap) continue;
    out.push(`${cmd}${Math.round(x)},${Math.round(y)}`);
    last = [x, y];
  }
  return out.join("");
}

/**
 * A path made of many tiny closed shapes (a dotted globe's hexagons) as dots, one round-capped point per shape:
 * thinning would erase them, and drawing each one in full would cost kilobytes.
 */
function asDots(path: string): { d: string; size: number } | null {
  if (/[^MLZ0-9.,\-\se]/i.test(path)) return null;
  const parts = path.split(/(?=M)/i).filter((p) => p.trim());
  if (parts.length < 20) return null;
  let size = 0;
  const d: string[] = [];
  const r1 = (v: number) => Math.round(v * 10) / 10;
  for (const part of parts) {
    const nums = (part.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    const xs = nums.filter((_, i) => i % 2 === 0);
    const ys = nums.filter((_, i) => i % 2 === 1);
    if (!xs.length || !ys.length) return null;
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    if (x1 - x0 > 12 || y1 - y0 > 12) return null;
    d.push(`M${r1((x0 + x1) / 2)} ${r1((y0 + y1) / 2)}h0`);
    size += (x1 - x0 + (y1 - y0)) / 2;
  }
  return { d: d.join(""), size: r1(size / parts.length) };
}

/** Rectangles and circles as path pieces, so many small shapes of one look become a single element. */
function piece(item: Raw): string {
  if (str(item.type) === "rectangle") {
    const [x, y, x2, y2] = [int(item.x), int(item.y), int(item.tox), int(item.toy)];
    return `M${Math.min(x, x2)},${Math.min(y, y2)}h${Math.max(1, Math.abs(x2 - x))}v${Math.max(1, Math.abs(y2 - y))}h${-Math.max(1, Math.abs(x2 - x))}z`;
  }
  const [x, y, r] = [int(item.x), int(item.y), Math.max(1, num(item.radius))];
  // Dots a few pixels wide are squares at card size.
  if (r < 5) return `M${x - Math.round(r)},${y - Math.round(r)}h${2 * Math.round(r)}v${2 * Math.round(r)}h${-2 * Math.round(r)}z`;
  return `M${x - r},${y}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A text item at its own size, when that is still legible at card size: labels, names and the words of a cloud. */
function label(item: Raw, scale: number): string {
  const x = Number(item.x);
  const y = Number(item.y);
  const size = num(attr(item, "fontSize")) || 10;
  if (!Number.isFinite(x) || !Number.isFinite(y) || size * scale < 1.6 || !str(item.text).trim()) return "";
  const align = str(item.align);
  const anchor = align === "left" ? "start" : align === "right" ? "end" : "middle";
  const ch = channels(str(item.color));
  // Cool dark greys are the theme's text colour; white, colours and warm darks set for a coloured block stay as they are.
  const dark =
    ch !== null && Math.max(...ch) - Math.min(...ch) < 40 && ch[2] >= ch[0] && (lightness(str(item.color)) ?? 1) < 0.3 && isTextColour(`#${str(item.color).replace("#", "")}`);
  const color = dark ? "var(--text)" : ch ? `#${str(item.color).replace("#", "")}` : "var(--text-muted)";
  const dy = str(item.valign) === "top" ? size * 0.8 : str(item.valign) === "bottom" ? 0 : size * 0.35;
  const r1 = (v: number) => Math.round(v * 10) / 10;
  return `<text x="${r1(x)}" y="${r1(y + dy)}" font-size="${size}"${anchor === "start" ? "" : ` text-anchor="${anchor}"`}${str(item.bold) === "1" ? ' font-weight="600"' : ""} fill="${color}">${esc(str(item.text))}</text>`;
}

function shape(item: Raw, scale: number): string {
  const filled = item.color !== undefined && item.color !== "";
  switch (str(item.type)) {
    case "path": {
      const color = str(item.fillcolor || item.color);
      const dotted = filled ? asDots(str(item.path)) : null;
      if (dotted) return `<path d="${dotted.d}" fill="none" stroke="${color}" stroke-width="${Math.max(dotted.size, 0.8 / scale)}" stroke-linecap="round"${opacity(item.alpha ?? item.fillalpha)}/>`;
      const d = thin(str(item.path), 5);
      if (!d || d.startsWith("M-9,-9")) return "";
      return filled
        ? `<path d="${d}"${paintAttrs(color, item.alpha ?? item.fillalpha)}/>`
        : `<path d="${d}" fill="none" stroke="${themedLine(str(item.fillcolor))}" stroke-width="${num(item.thickness) || 1}"${opacity(item.alpha)}/>`;
    }
    case "line":
      return `<line x1="${int(item.x)}" y1="${int(item.y)}" x2="${int(item.tox)}" y2="${int(item.toy)}" stroke="${themedLine(str(item.color))}" stroke-width="${num(item.thickness) || 1}"/>`;
    case "text":
      return label(item, scale);
    default:
      return "";
  }
}

/**
 * The drawing's elements in order, with rectangles and circles merged by look: each look's shapes become one path
 * where its first shape was, which keeps a pixel map or a dotted globe to a few KB. A shape's border (a wind rose's
 * rings) is part of its look.
 */
function elements(items: Raw[], scale: number): string {
  const merged = new Map<string, string[]>();
  const order: (string | { key: string })[] = [];
  for (const item of items) {
    const type = str(item.type);
    if (type === "rectangle" || type === "circle") {
      const border = str(item.showborder) === "1" && str(item.bordercolor) ? `${themedLine(str(item.bordercolor))}|${num(item.borderthickness) || 1}` : "|";
      const key = `${str(item.fillcolor || item.color)}|${str(item.fillalpha ?? item.alpha)}|${border}`;
      if (!merged.has(key)) {
        merged.set(key, []);
        order.push({ key });
      }
      merged.get(key)?.push(piece(item));
    } else {
      order.push(shape(item, scale));
    }
  }
  return order
    .map((o) => {
      if (typeof o === "string") return o;
      const [color, alpha, line, width] = o.key.split("|");
      const edge = line ? ` stroke="${line}" stroke-width="${width}"` : "";
      return `<path d="${merged.get(o.key)?.join("") ?? ""}"${paintAttrs(color, alpha || undefined)}${edge}/>`;
    })
    .join("");
}

/** The drawing scaled to fit the card, centred. */
export function drawing(config: ChartConfig): string {
  const annotations = (config.dataSource.annotations ?? {}) as Raw;
  const w = num(annotations.origW ?? annotations.origw) || 740;
  const h = num(annotations.origH ?? annotations.origh) || 460;
  const scale = Math.min(VIEW_W / w, VIEW_H / h);
  const dx = (VIEW_W - w * scale) / 2;
  const dy = (VIEW_H - h * scale) / 2;
  const items = list(annotations.groups).flatMap((g) => list(g.items));
  return `<g transform="translate(${dx.toFixed(1)} ${dy.toFixed(1)}) scale(${scale.toFixed(4)})">${elements(items, scale)}</g>`;
}
