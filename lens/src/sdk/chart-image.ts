/**
 * A host chart's picture, made in the browser by FusionCharts' own API. Nothing is sent
 * anywhere and the chart is not changed.
 *
 *   svg             chart.getSVGString(): the chart's own SVG, saved as a file made in the page
 *   png, jpeg, pdf  FusionCharts.batchExport in its client mode: FusionCharts draws the chart
 *                   on a canvas in the page (and makes the PDF with the jsPDF it bundles)
 *   print           chart.print(): FusionCharts shows the chart alone and opens the print dialog
 *
 * Checked against FusionCharts 4.2.3: chart.exportChart() needs `exportEnabled` on the chart
 * (which would mean changing it), and batchExport's own "svg" writes a PNG, so SVG comes from
 * getSVGString. On an iPad FusionCharts sends every raster download through its export
 * server, so there only SVG and print are offered.
 */
import type { ToolbarImageExport, ToolbarImageFormat } from '../types';
import { saveFile } from '../ui/save';

type Format = ToolbarImageFormat;

interface FusionChartsLike {
  batchExport?: (options: Record<string, unknown>) => unknown;
  addEventListener?: (type: string, listener: (event: { data?: { fileName?: string } }) => void) => void;
  removeEventListener?: (type: string, listener: (event: { data?: { fileName?: string } }) => void) => void;
}

interface ChartLike {
  id?: string;
  getSVGString?: () => unknown;
  print?: (options?: Record<string, unknown>) => unknown;
}

/** How long a raster export may take before Lens says it did not happen. */
const EXPORT_TIMEOUT = 10000;

/** FusionCharts routes raster downloads on an iPad through its export server. */
function serverOnly(doc: Document): boolean {
  const nav = doc.defaultView?.navigator;
  if (!nav) return true;
  return nav.platform === 'iPad' || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 0);
}

export function chartImage(FusionCharts: object | null, chart: object, doc: Document): ToolbarImageExport | null {
  const fc = (FusionCharts ?? {}) as FusionChartsLike;
  const instance = chart as ChartLike;
  const formats: Format[] = [];
  const raster = typeof fc.batchExport === 'function' && typeof instance.id === 'string' && !serverOnly(doc);
  if (raster) formats.push('png', 'jpeg');
  if (typeof instance.getSVGString === 'function') formats.push('svg');
  if (raster) formats.push('pdf');
  const print = typeof instance.print === 'function';
  if (formats.length === 0 && !print) return null;

  function svg(filename: string): boolean {
    let text: unknown;
    try {
      text = instance.getSVGString?.();
    } catch {
      return false;
    }
    if (typeof text !== 'string' || !text.startsWith('<svg')) return false;
    return saveFile(doc, doc.body, filename, `<?xml version="1.0" encoding="UTF-8"?>\n${text}`, 'image/svg+xml;charset=utf-8');
  }

  function rasterExport(format: Exclude<Format, 'svg'>, filename: string): Promise<boolean> {
    const base = filename.replace(/\.[a-z]+$/, '');
    return new Promise((resolve) => {
      let settled = false;
      const done = (ok: boolean): void => {
        if (settled) return;
        settled = true;
        fc.removeEventListener?.('exported', onExported);
        fc.removeEventListener?.('exportcancelled', onCancelled);
        clearTimeout(timer);
        resolve(ok);
      };
      const onExported = (event: { data?: { fileName?: string } }): void => {
        const name = event?.data?.fileName;
        if (typeof name !== 'string' || name.startsWith(base)) done(true);
      };
      const onCancelled = (): void => done(false);
      const timer = setTimeout(() => done(false), EXPORT_TIMEOUT);
      try {
        fc.addEventListener?.('exported', onExported);
        fc.addEventListener?.('exportcancelled', onCancelled);
        fc.batchExport?.({
          charts: [{ id: instance.id }],
          exportFormat: format,
          exportFileName: base,
          // In the page only: never the export server.
          exportAtClientSide: '1',
          exportMode: 'client',
          exportAction: 'download',
        });
      } catch {
        done(false);
      }
    });
  }

  return {
    formats,
    print,
    save(format, filename) {
      if (!formats.includes(format)) return Promise.resolve(false);
      if (format === 'svg') return Promise.resolve(svg(filename));
      return rasterExport(format, filename);
    },
    printChart() {
      try {
        instance.print?.({ hideButtons: true });
      } catch {
        // The chart is going away.
      }
    },
  };
}
