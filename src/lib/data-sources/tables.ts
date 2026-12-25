/**
 * Rows and columns for the data source pages whose data is not in the chart's own structure: CSV text, a pasted
 * range, a list of plain objects, the properties of map features. Each page turns its source into a `Table`, and the
 * reader picks the columns the chart draws. Pure functions, with no parser library behind them: the pages say so, and
 * name the library a real project would use.
 */

/** Column names, then the cells of each row as text, as wide as the names. */
export interface Table {
  header: string[];
  rows: string[][];
}

/** One bar or column: a label and a number. */
export interface Point {
  label: string;
  value: number;
}

/**
 * The rows of delimited text, such as CSV or the tab-separated text a spreadsheet copies. A cell in quotes may hold the
 * delimiter, a line break, or a doubled quote that stands for one. Lines end with a line feed, with or without a
 * carriage return before it. Lines with nothing on them are left out, and so are lines that start a comment.
 */
export function parseDelimited(text: string, delimiter = ",", { quote = '"', comments = "" }: { quote?: string; comments?: string } = {}): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endRow = () => {
    row.push(cell);
    if (row.some((value) => value.trim() !== "")) rows.push(row);
    row = [];
    cell = "";
  };
  for (let i = 0; i < text.length; i++) {
    if (comments && !quoted && cell === "" && row.length === 0 && text.startsWith(comments, i)) {
      while (i < text.length && text[i] !== "\n" && text[i] !== "\r") i++;
      continue;
    }
    const c = text[i];
    if (quoted) {
      if (c === quote && text[i + 1] === quote) {
        cell += quote;
        i++;
      } else if (c === quote) quoted = false;
      else cell += c;
    } else if (c === quote && cell === "") quoted = true;
    else if (c === delimiter) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else cell += c;
  }
  if (cell !== "" || row.length > 0) endRow();
  return rows;
}

/**
 * Rows as a table: the first row names the columns, and every other row is as wide as it. Without a row of `names`, the
 * columns are numbered. Null without a data row.
 */
export function toTable(rows: readonly (readonly string[])[], names = true): Table | null {
  if (rows.length < (names ? 2 : 1)) return null;
  const header = rows[0].map((name, i) => (names && name.trim()) || `Column ${i + 1}`);
  return { header, rows: rows.slice(names ? 1 : 0).map((row) => header.map((_, i) => (row[i] ?? "").trim())) };
}

/** A list of plain objects as a table: the keys of the objects are its columns, in the order they first appear. */
export function recordsToTable(records: unknown): Table | null {
  if (!Array.isArray(records)) return null;
  const objects = records.filter((record): record is Record<string, unknown> => !!record && typeof record === "object" && !Array.isArray(record));
  if (objects.length === 0 || objects.length !== records.length) return null;
  const header = [...new Set(objects.flatMap((record) => Object.keys(record)))];
  if (header.length === 0) return null;
  const text = (value: unknown) => (value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value));
  return { header, rows: objects.map((record) => header.map((key) => text(record[key]))) };
}

/**
 * A cell as a number, or null when it is not one. Spreadsheets write thousands with commas and may add a currency sign
 * or a percent sign, so those are set aside first: "12,400" is 12400 and "$8.50" is 8.5.
 */
export function toNumber(cell: string): number | null {
  const plain = cell.trim().replace(/^[$€£]/, "").replace(/%$/, "").replace(/,(?=\d{3}(\D|$))/g, "");
  if (plain === "" || !/^-?(\d+\.?\d*|\.\d+)$/.test(plain)) return null;
  return Number(plain);
}

/** The columns a chart can draw as values: every cell that is filled in is a number, and at least one is. */
export function numberColumns(table: Table): number[] {
  return table.header.flatMap((_, i) => {
    const cells = table.rows.map((row) => row[i]).filter((cell) => cell !== "");
    return cells.length > 0 && cells.every((cell) => toNumber(cell) !== null) ? [i] : [];
  });
}

/** The columns that can label a row: every column that is not all numbers, or every column when all of them are. */
export function labelColumns(table: Table): number[] {
  const numbers = new Set(numberColumns(table));
  const others = table.header.flatMap((_, i) => (numbers.has(i) ? [] : [i]));
  return others.length > 0 ? others : table.header.map((_, i) => i);
}

/** One point per row: its label from one column and its number from another. Rows without a number are left out. */
export function pointsOf(table: Table, labelColumn: number, valueColumn: number): Point[] {
  return table.rows.flatMap((row) => {
    const value = toNumber(row[valueColumn] ?? "");
    return value === null ? [] : [{ label: row[labelColumn] ?? "", value }];
  });
}

/** The chart's own structure for a list of points: one series, which the look draws a color per point. */
export function pointsSource(look: Record<string, string>, text: { caption: string; labels: string; values: string }, points: readonly Point[]) {
  return {
    chart: { ...look, caption: text.caption, xAxisName: text.labels, yAxisName: text.values, showValues: "1" },
    data: points.map((point) => ({ label: point.label, value: String(point.value) })),
  };
}

/** A table as tab-separated text, the way a spreadsheet copies cells: tabs between cells and a line per row. */
export function toTabbed(table: Table): string {
  return [table.header, ...table.rows].map((row) => row.join("\t")).join("\n");
}
