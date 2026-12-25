import { parseDelimited, type Table } from "@/lib/data-sources/tables";

/** How a CSV file is read: the options of the "CSV" page, and the few lines that apply them. */

export type CsvEncoding = "utf-8" | "utf-16le" | "windows-1252" | "windows-1250" | "iso-8859-2" | "windows-1251";

export interface CsvOptions {
  /** The character between two cells. Empty means the page works it out. */
  delimiter: "" | "," | ";" | "\t" | "|";
  encoding: CsvEncoding;
  /** The character between a number's whole part and its decimals. */
  decimal: "." | ",";
  /** True when the first row holds the column names. */
  header: boolean;
  quote: '"' | "'";
  /** What a comment line starts with. Empty means the file has none. */
  comments: "" | "#" | "//";
  /** How many lines to leave out at the top. */
  skip: number;
}

export const CSV_DEFAULTS: CsvOptions = { delimiter: "", encoding: "utf-8", decimal: ".", header: true, quote: '"', comments: "", skip: 0 };

type Choice<T> = readonly { value: T; label: string }[];

export const DELIMITERS: Choice<Exclude<CsvOptions["delimiter"], "">> = [
  { value: ",", label: "Comma" },
  { value: ";", label: "Semicolon" },
  { value: "\t", label: "Tab" },
  { value: "|", label: "Pipe" },
];
/** The encodings, grouped by the letters they are for. */
export const ENCODINGS: readonly { group: string; choices: Choice<CsvEncoding> }[] = [
  {
    group: "Any language",
    choices: [
      { value: "utf-8", label: "UTF-8" },
      { value: "utf-16le", label: "UTF-16" },
    ],
  },
  { group: "Western Europe", choices: [{ value: "windows-1252", label: "Windows-1252" }] },
  {
    group: "Central Europe",
    choices: [
      { value: "windows-1250", label: "Windows-1250" },
      { value: "iso-8859-2", label: "ISO-8859-2" },
    ],
  },
  { group: "Cyrillic", choices: [{ value: "windows-1251", label: "Windows-1251" }] },
];

/** The most lines the page skips at the top of a file. */
export const MAX_SKIP = 99;

/** The rows of CSV text under a reader's options. */
export function parseCsv(text: string, options: CsvOptions): string[][] {
  const { quote, comments } = options;
  const body = text.split(/\r\n|\n|\r/).slice(options.skip).join("\n");
  return parseDelimited(body, options.delimiter || detectDelimiter(text, options), { quote, comments });
}

/**
 * The delimiter a text seems to use: the one that splits the most rows into as many cells as the first row has. The
 * widest rows win a tie, so "4200,50" between semicolons doesn't pass for two cells. The comma comes last, because it
 * is the one that also stands inside numbers.
 */
export function detectDelimiter(text: string, options: CsvOptions): Exclude<CsvOptions["delimiter"], ""> {
  const lines = text.split(/\r\n|\n|\r/).slice(options.skip, options.skip + 30);
  let best = { value: DELIMITERS[0].value, even: 0, width: 1 };
  for (const { value } of [...DELIMITERS.slice(1), DELIMITERS[0]]) {
    const widths = parseDelimited(lines.join("\n"), value, options).map((row) => row.length);
    const width = widths[0] ?? 0;
    if (width < 2) continue;
    const even = widths.filter((w) => w === width).length / widths.length;
    if (even > best.even || (even === best.even && width > best.width)) best = { value, even, width };
  }
  return best.value;
}

/** A table whose numbers have a decimal comma, with those cells written the plain way: "4.200,50" becomes "4200.50". */
export function withDecimalComma(table: Table): Table {
  const plain = (cell: string) => (/^-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(cell) ? cell.replaceAll(".", "").replace(",", ".") : cell);
  return { header: table.header, rows: table.rows.map((row) => row.map(plain)) };
}

export const decodeCsv = (bytes: Uint8Array, encoding: CsvEncoding): string => new TextDecoder(encoding).decode(bytes);

/** Text as a file in an encoding would hold it. A letter the encoding has no place for becomes a question mark. */
export function encodeCsv(text: string, encoding: CsvEncoding): Uint8Array {
  if (encoding === "utf-8") return new TextEncoder().encode(text);
  if (encoding === "utf-16le") {
    const bytes = new Uint8Array(text.length * 2);
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < text.length; i++) view.setUint16(i * 2, text.charCodeAt(i), true);
    return bytes;
  }
  // Every other encoding here has one byte per letter, so decoding all 256 bytes gives its alphabet.
  const alphabet = decodeCsv(Uint8Array.from({ length: 256 }, (_, i) => i), encoding);
  return Uint8Array.from(text, (letter) => {
    const byte = alphabet.indexOf(letter);
    return byte < 0 ? 63 : byte;
  });
}

/** The encoding a file's bytes point to: a mark at the start, or text that is valid UTF-8. Anything else is read as Windows-1252. */
export function detectEncoding(bytes: Uint8Array): CsvEncoding {
  if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes.length > 1 && bytes[1] === 0)) return "utf-16le";
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return "utf-8";
  } catch {
    return "windows-1252";
  }
}
