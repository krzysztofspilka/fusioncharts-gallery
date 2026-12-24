/**
 * A demo's share picture as an SVG of 1200 × 630: the brand and the demo's name on the left, its gallery tile on the
 * right, on the dark theme's background. `src/pages/og/demos/[slug].png.ts` turns it into a PNG at build time.
 *
 * The picture is drawn by librsvg, not a browser, so it uses no CSS. Before sharp draws it,
 * `src/pages/og/_text-outlines.ts` turns its text into Inter outlines, so the build machine's fonts play no part.
 */

const FONT = "Inter, 'Helvetica Neue', Helvetica, Arial, 'Liberation Sans', 'DejaVu Sans', sans-serif";
const WIDTH = 1200;
const HEIGHT = 630;
const LEFT = 72;
/** The title's column ends here, before the tile's panel. */
const TITLE_WIDTH = 470;

/** The theme's dark colours, as in `src/styles/global.css`. */
const C = { bg: "#0b0c10", surface: "#14161d", line: "#353b4a", text: "#ffffff", muted: "#9098aa", brand: "#6d4bff", accent: "#28d9c5", mark: "#4226a6" };

const escape = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A rough width of text in a bold sans-serif, in ems. Close enough to wrap a title without measuring it. */
function textWidth(text: string): number {
  let ems = 0;
  for (const ch of text) {
    if (/[il.,'’|!:;]/.test(ch)) ems += 0.28;
    else if (ch === " ") ems += 0.27;
    else if (/[fjrt()\-]/.test(ch)) ems += 0.38;
    else if (/[mwMW]/.test(ch)) ems += 0.9;
    else if (/[A-Z]/.test(ch)) ems += 0.7;
    else if (/[0-9]/.test(ch)) ems += 0.6;
    else ems += 0.57;
  }
  return ems;
}

/** Splits a title into lines no wider than the column at the given size. */
function wrap(text: string, size: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next) * size > TITLE_WIDTH) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** The largest size, from 66 px down, at which the title fits the column in three lines or fewer. */
function layoutTitle(title: string): { size: number; lines: string[] } {
  for (let size = 66; size > 40; size -= 4) {
    const lines = wrap(title, size);
    if (lines.length <= 3 && lines.every((l) => textWidth(l) * size <= TITLE_WIDTH)) return { size, lines };
  }
  return { size: 40, lines: wrap(title, 40).slice(0, 3) };
}

/** The site's mark, as in `public/favicon.svg`, scaled from 32 to 44 px. */
const MARK = `<rect width="44" height="44" rx="10" fill="${C.mark}"/><g transform="scale(1.375)"><rect x="5" y="17" width="4.5" height="10" rx="1.4" fill="#fff"/><rect x="11.5" y="11" width="4.5" height="16" rx="1.4" fill="#fff"/><rect x="18" y="6" width="4.5" height="21" rx="1.4" fill="#fff"/><rect x="24.5" y="20" width="4" height="7" rx="1.4" fill="#5fdcc0"/></g>`;

interface Card {
  /** The demo's name, as its page heading shows it. */
  title: string;
  /** One short line under the title, such as "Chart demo with code". */
  kicker: string;
  /** The demo's gallery tile: a whole SVG file with a 160 × 90 view box, as `thumbnailFile` returns it. */
  art: string;
}

export function ogCardSvg({ title, kicker, art }: Card): string {
  const { size, lines } = layoutTitle(title);
  const lineHeight = size * 1.1;
  const top = HEIGHT / 2 + size * 0.35 - ((lines.length - 1) * lineHeight) / 2;
  // The tile becomes a nested SVG in a panel on the right, 560 px wide at 16:9.
  const panel = { x: 584, y: 141, width: 560, height: 315 };
  const tile = art.replace(/^<svg\b[^>]*?\bviewBox="0 0 160 90"/, `<svg x="0" y="0" width="${panel.width}" height="${panel.height}" viewBox="0 0 160 90"`);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">`,
    "<defs>",
    `<radialGradient id="glow" cx="0.92" cy="0.05" r="0.75"><stop offset="0" stop-color="${C.brand}" stop-opacity="0.55"/><stop offset="1" stop-color="${C.brand}" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="tint" cx="0.02" cy="1" r="0.6"><stop offset="0" stop-color="${C.accent}" stop-opacity="0.2"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0"/></radialGradient>`,
    "</defs>",
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="${C.bg}"/>`,
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)"/>`,
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#tint)"/>`,
    `<g transform="translate(${LEFT} 64)">${MARK}<text x="60" y="32" font-family="${FONT}" font-size="28" font-weight="600" fill="${C.text}">FusionCharts</text></g>`,
    `<text font-family="${FONT}" font-size="${size}" font-weight="700" fill="${C.text}">`,
    ...lines.map((line, i) => `<tspan x="${LEFT}" y="${Math.round(top + i * lineHeight)}">${escape(line)}</tspan>`),
    "</text>",
    `<text x="${LEFT}" y="566" font-family="${FONT}" font-size="26" fill="${C.muted}">${escape(kicker)}</text>`,
    `<g transform="translate(${panel.x} ${panel.y})">`,
    `<rect x="-18" y="-18" width="${panel.width + 36}" height="${panel.height + 36}" rx="22" fill="${C.surface}" stroke="${C.line}" stroke-width="2"/>`,
    tile,
    "</g>",
    "</svg>",
  ].join("\n");
}
