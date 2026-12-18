/**
 * Icons: small fixed line drawings for the toolbar, built with DOM calls.
 *
 * These are signs, not charts: every path is a constant in this file and nothing here
 * takes data. Charts are drawn by FusionCharts and nowhere else. Each icon is decoration
 * beside or behind a name: it is hidden from assistive technology, and the control that
 * holds it always carries the words.
 */

const SVG = 'http://www.w3.org/2000/svg';

const PATHS = {
  check: 'M2.5 4.6l1.4 1.4 2.4-3M8.5 4.5h5M2.5 10.6l1.4 1.4 2.4-3M8.5 10.5h5',
  ask: 'M2.5 3.5h11v7.5h-6.2l-3.1 2.5v-2.5h-1.7z',
  chart: 'M2.5 13.5h11M4.5 11v-3.5M8 11v-7M11.5 11v-5',
  table: 'M2.5 3.5h11v9h-11zM2.5 6.5h11M2.5 9.5h11M6.5 6.5v6',
  figures: 'M2.5 3.5h4.5v4h-4.5zM9 3.5h4.5v4h-4.5zM2.5 9.5h4.5v3h-4.5zM9 9.5h4.5v3h-4.5z',
  evidence: 'M4 2.5h8v11l-2-1.2-2 1.2-2-1.2-2 1.2zM6 5.5h4M6 8h4',
  export: 'M8 2.5v7.5M5 7.2l3 3 3-3M3 13.5h10',
  review: 'M4.5 2.5h7v11l-3.5-2.4-3.5 2.4z',
  more: 'M3.5 8h.01M8 8h.01M12.5 8h.01',
  open: 'M9.5 2.5h4v4M13.5 2.5l-5 5M6.5 3.5h-4v10h10v-4',
  copy: 'M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3',
  workspace: 'M2.5 3.5h11v9h-11zM6 3.5v9M6 7.5h7.5',
  code: 'M6 4.5l-3.5 3.5 3.5 3.5M10 4.5l3.5 3.5-3.5 3.5',
  close: 'M4 4l8 8M12 4l-8 8',
  filter: 'M2.5 4.5h11M4.5 8h7M6.5 11.5h3',
  up: 'M8 12.5v-9M4.5 7l3.5-3.5 3.5 3.5',
  down: 'M8 3.5v9M4.5 9l3.5 3.5 3.5-3.5',
  flat: 'M3 8h10',
  fullscreen: 'M2.5 6v-3.5h3.5M10 2.5h3.5v3.5M13.5 10v3.5h-3.5M6 13.5h-3.5v-3.5',
  'exit-fullscreen': 'M6 2.5v3.5h-3.5M13.5 6h-3.5v-3.5M10 13.5v-3.5h3.5M2.5 10h3.5v3.5',
  image: 'M2.5 3.5h11v9h-11zM2.5 11l3.5-3.5 3 3 2-2 2.5 2.5M10.5 6.5h.01',
  print: 'M4.5 6v-3.5h7v3.5M4.5 11.5h-2v-5.5h11v5.5h-2M4.5 9.5h7v4h-7z',
  share: 'M8 2.5v8M5 5.5l3-3 3 3M3.5 8.5v5h9v-5',
  link: 'M7 9a2.5 2.5 0 0 0 3.5 0l2-2a2.5 2.5 0 0 0-3.5-3.5l-.8.8M9 7a2.5 2.5 0 0 0-3.5 0l-2 2a2.5 2.5 0 0 0 3.5 3.5l.8-.8',
  mail: 'M2.5 4h11v8h-11zM2.5 4.5l5.5 4 5.5-4',
  star: 'M8 2.5l1.7 3.5 3.8.5-2.8 2.6.7 3.8-3.4-1.9-3.4 1.9.7-3.8-2.8-2.6 3.8-.5z',
  bell: 'M4 11.5v-4a4 4 0 0 1 8 0v4l1 1h-10zM6.5 13.5h3',
  flag: 'M3.5 13.5v-11M3.5 3h8l-1.5 3 1.5 3h-8',
  pin: 'M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0c0 3.3 4.5 7.5 4.5 7.5zM8 6.5h.01',
  info: 'M8 2.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11zM8 7.5v3.5M8 5h.01',
  settings: 'M2.5 4.5h11M2.5 8h11M2.5 11.5h11M5.5 3v3M10.5 6.5v3M7 10v3',
  chat: 'M2.5 3.5h9v6h-5l-2.5 2v-2h-1.5zM11.5 6.5h2v5h-1.5v1.5l-2-1.5h-2.5v-1.5',
  download: 'M8 2.5v7.5M5 7.2l3 3 3-3M3 13.5h10',
  calendar: 'M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 2v3M10.5 2v3',
  warning: 'M8 2.5l6 10.5h-12zM8 6.5v3M8 11.5h.01',
  estimate: 'M2.5 12.5l3-3.5 2.5 1.5 2.5-3M12 6.2h.01M13.6 4.4h.01M2.5 14h11',
} as const;

export type IconName = keyof typeof PATHS;

export function icon(doc: Document, name: IconName): SVGSVGElement {
  const svg = doc.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'fl-icon');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = doc.createElementNS(SVG, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}
