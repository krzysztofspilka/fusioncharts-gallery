/**
 * A minimal XLSX writer for tests: just enough of the ZIP format and SpreadsheetML to
 * build workbooks shaped like the ones Excel saves (shared strings with rich runs and
 * phonetic guides, inline strings, styles with built-in and custom number formats, the
 * 1900 and 1904 date systems, relationships, hidden sheets, prefixed namespaces).
 *
 * `deflate` compresses one entry with raw deflate: node:zlib's deflateRawSync in Vitest,
 * CompressionStream("deflate-raw") in a browser. With no deflate the entries are stored.
 */

export type XlsxCell =
  | null
  | string
  | number
  | boolean
  | {
      /** The <v> text as Excel writes it, or a string for t="s" / "inlineStr" / "str" / "e" / "d". */
      v?: string | number | boolean;
      /** Index into cellXfs. */
      s?: number;
      t?: 's' | 'inlineStr' | 'str' | 'b' | 'e' | 'd' | 'n';
      /** A formula; with no `v` the cell has no cached result. */
      f?: string;
      /** Rich text runs for a shared string. */
      runs?: string[];
      /** An explicit reference such as "D7", to leave gaps. */
      r?: string;
    };

export interface XlsxSheet {
  name: string;
  rows: XlsxCell[][];
  state?: 'visible' | 'hidden' | 'veryHidden';
  /** First row number; rows above stay empty. */
  startRow?: number;
  /** First column letter index (0 = A). */
  startColumn?: number;
  /** Rows to write with no cells (formatted but empty), after the data. */
  emptyRows?: number;
}

export interface XlsxSpec {
  sheets: XlsxSheet[];
  /** Custom formats: id (164 and up) and code. */
  numFmts?: { id: number; code: string }[];
  /** numFmtId per cell style; index 0 is the default style. */
  cellXfs?: number[];
  date1904?: boolean;
  /** Write every element with an "x:" prefix instead of the default namespace. */
  prefixed?: boolean;
  /** Write sizes in a data descriptor after each entry, as streaming writers do. */
  dataDescriptor?: boolean;
  /** Leave out xl/_rels/workbook.xml.rels. */
  noRels?: boolean;
}

const encoder = new TextEncoder();

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (CRC_TABLE[(crc ^ byte) & 0xff] as number) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

const escape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function columnName(index: number): string {
  let name = '';
  let n = index + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

export async function buildXlsx(
  spec: XlsxSpec,
  deflate?: (bytes: Uint8Array) => Uint8Array | Promise<Uint8Array>,
): Promise<Uint8Array> {
  const p = spec.prefixed ? 'x:' : '';
  const root = (name: string, extra = '') =>
    spec.prefixed ? `<x:${name} xmlns:x="${MAIN}" xmlns:r="${REL}"${extra}>` : `<${name} xmlns="${MAIN}" xmlns:r="${REL}"${extra}>`;
  const shared: string[] = [];
  const sharedXml: string[] = [];
  const share = (text: string, runs?: string[]): number => {
    if (!runs) {
      const existing = shared.indexOf(text);
      if (existing >= 0) return existing;
    }
    shared.push(text);
    sharedXml.push(
      runs
        ? `<${p}si>${runs.map((run) => `<${p}r><${p}t xml:space="preserve">${escape(run)}</${p}t></${p}r>`).join('')}<${p}rPh sb="0" eb="1"><${p}t>ﾌﾘｶﾞﾅ</${p}t></${p}rPh></${p}si>`
        : `<${p}si><${p}t xml:space="preserve">${escape(text)}</${p}t></${p}si>`,
    );
    return shared.length - 1;
  };

  const files: [string, string][] = [];
  files.push(['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/></Types>']);
  files.push(['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`]);

  const sheetEntries = spec.sheets.map((sheet, index) => {
    const start = sheet.startRow ?? 1;
    const offset = sheet.startColumn ?? 0;
    const rowsXml = sheet.rows.map((cells, rowIndex) => {
      const number = start + rowIndex;
      const cellsXml = cells.map((cell, columnIndex) => {
        if (cell === null) return '';
        const ref = typeof cell === 'object' && cell.r ? cell.r : `${columnName(offset + columnIndex)}${number}`;
        if (typeof cell === 'string') return `<${p}c r="${ref}" t="s"><${p}v>${share(cell)}</${p}v></${p}c>`;
        if (typeof cell === 'number') return `<${p}c r="${ref}"><${p}v>${cell}</${p}v></${p}c>`;
        if (typeof cell === 'boolean') return `<${p}c r="${ref}" t="b"><${p}v>${cell ? 1 : 0}</${p}v></${p}c>`;
        const style = cell.s !== undefined ? ` s="${cell.s}"` : '';
        const formula = cell.f ? `<${p}f>${escape(cell.f)}</${p}f>` : '';
        if (cell.t === 'inlineStr') {
          return `<${p}c r="${ref}"${style} t="inlineStr"><${p}is><${p}t>${escape(String(cell.v ?? ''))}</${p}t></${p}is></${p}c>`;
        }
        if (cell.t === 's' || cell.runs) {
          return `<${p}c r="${ref}"${style} t="s"><${p}v>${share(String(cell.v ?? cell.runs?.join('') ?? ''), cell.runs)}</${p}v></${p}c>`;
        }
        const type = cell.t && cell.t !== 'n' ? ` t="${cell.t}"` : '';
        const value = cell.v === undefined ? '' : `<${p}v>${escape(typeof cell.v === 'boolean' ? (cell.v ? '1' : '0') : String(cell.v))}</${p}v>`;
        return `<${p}c r="${ref}"${style}${type}>${formula}${value}</${p}c>`;
      }).join('');
      return `<${p}row r="${number}">${cellsXml}</${p}row>`;
    });
    const last = start + sheet.rows.length;
    for (let extra = 0; extra < (sheet.emptyRows ?? 0); extra += 1) rowsXml.push(`<${p}row r="${last + extra}" ht="15" customHeight="1"/>`);
    const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${root('worksheet')}<${p}dimension ref="A1"/><${p}sheetData>${rowsXml.join('')}</${p}sheetData></${p}worksheet>`;
    return { path: `xl/worksheets/sheet${index + 1}.xml`, xml };
  });

  const sheetsXml = spec.sheets.map((sheet, index) =>
    `<${p}sheet name="${escape(sheet.name)}" sheetId="${index + 1}"${sheet.state && sheet.state !== 'visible' ? ` state="${sheet.state}"` : ''} r:id="rId${index + 1}"/>`).join('');
  files.push(['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${root('workbook')}<${p}workbookPr${spec.date1904 ? ' date1904="1"' : ''}/><${p}sheets>${sheetsXml}</${p}sheets></${p}workbook>`]);
  if (!spec.noRels) {
    const rels = spec.sheets.map((_, index) =>
      `<Relationship Id="rId${index + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join('');
    files.push(['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}<Relationship Id="rIdS" Type="${REL}/styles" Target="styles.xml"/></Relationships>`]);
  }
  const fmts = spec.numFmts ?? [];
  const xfs = spec.cellXfs ?? [0];
  files.push(['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${root('styleSheet')}${fmts.length ? `<${p}numFmts count="${fmts.length}">${fmts.map((fmt) => `<${p}numFmt numFmtId="${fmt.id}" formatCode="${escape(fmt.code)}"/>`).join('')}</${p}numFmts>` : ''}<${p}cellXfs count="${xfs.length}">${xfs.map((id) => `<${p}xf numFmtId="${id}" fontId="0" fillId="0" borderId="0"${id ? ' applyNumberFormat="1"' : ''}/>`).join('')}</${p}cellXfs></${p}styleSheet>`]);
  for (const entry of sheetEntries) files.push([entry.path, entry.xml]);
  // Shared strings last: the sheets above filled the table.
  files.push(['xl/sharedStrings.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${root('sst', ` count="${shared.length}" uniqueCount="${shared.length}"`)}${sharedXml.join('')}</${p}sst>`]);

  return zip(await Promise.all(files.map(async ([name, xml]) => {
    const data = encoder.encode(xml);
    const compressed = deflate ? await deflate(data) : data;
    return { name, data, compressed, method: deflate ? 8 : 0 };
  })), spec.dataDescriptor === true);
}

function zip(entries: { name: string; data: Uint8Array; compressed: Uint8Array; method: number }[], descriptor: boolean): Uint8Array {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const local = new Uint8Array(30 + name.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, descriptor ? 0x0808 : 0x0800, true);
    view.setUint16(8, entry.method, true);
    view.setUint32(14, descriptor ? 0 : crc, true);
    view.setUint32(18, descriptor ? 0 : entry.compressed.length, true);
    view.setUint32(22, descriptor ? 0 : entry.data.length, true);
    view.setUint16(26, name.length, true);
    local.set(name, 30);
    parts.push(local, entry.compressed);
    let size = local.length + entry.compressed.length;
    if (descriptor) {
      const trailer = new Uint8Array(16);
      const tv = new DataView(trailer.buffer);
      tv.setUint32(0, 0x08074b50, true);
      tv.setUint32(4, crc, true);
      tv.setUint32(8, entry.compressed.length, true);
      tv.setUint32(12, entry.data.length, true);
      parts.push(trailer);
      size += 16;
    }
    const record = new Uint8Array(46 + name.length);
    const cv = new DataView(record.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, descriptor ? 0x0808 : 0x0800, true);
    cv.setUint16(10, entry.method, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, entry.compressed.length, true);
    cv.setUint32(24, entry.data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    record.set(name, 46);
    central.push(record);
    offset += size;
  }
  const directorySize = central.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, directorySize, true);
  ev.setUint32(16, offset, true);
  const all = [...parts, ...central, end];
  const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of all) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
