import { CSV_DEFAULTS, parseCsv } from "@/lib/data-sources/csv";
import type { Series, Table, Unit } from "@/lib/ask/types";

/** Reads the data in a message: rows from a spreadsheet, CSV, JSON, a Markdown table, or pairs such as "Apples 30, Pears 20". */

const MAX_ROWS = 1000;
const SCALE: Record<string, number> = { k: 1e3, m: 1e6, mn: 1e6, b: 1e9, bn: 1e9 };
const NUMBER = /^([$€£¥]?)\s*([-−]?)\s*([$€£¥]?)\s*(\d{1,3}(?:[ ,]\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+)\s*(%|°[CF]|k|mn?|bn?|)$/i;

export interface Cell {
  value: number;
  unit: Unit;
}

export function readNumber(text: string): Cell | null {
  const m = NUMBER.exec(text.trim());
  if (!m) return null;
  const [, before, minus, after, digits, mark] = m;
  const scale = SCALE[mark.toLowerCase()] ?? 1;
  return { value: (minus ? -1 : 1) * Number(digits.replace(/[ ,]/g, "")) * scale, unit: { prefix: before || after, suffix: scale === 1 ? mark : "" } };
}

export interface Found {
  rows: string[][];
  /** The message without its data. */
  rest: string;
}

const text = (value: unknown): string => (value === null || value === undefined ? "" : String(value));

function fromJson(message: string): Found | null {
  const start = message.search(/[[{]/);
  const end = Math.max(message.lastIndexOf("]"), message.lastIndexOf("}"));
  if (start < 0 || end <= start) return null;
  let data: unknown;
  try {
    data = JSON.parse(message.slice(start, end + 1));
  } catch {
    return null;
  }
  const rest = `${message.slice(0, start)} ${message.slice(end + 1)}`;
  // A FusionCharts data source, or an answer that wraps its rows in one key.
  if (data && !Array.isArray(data) && typeof data === "object") {
    const list = Object.values(data).find((value) => Array.isArray(value) && value.length > 0 && typeof value[0] === "object");
    if (!list) {
      const pairs = Object.entries(data).filter(([, value]) => typeof value === "number");
      return pairs.length > 1 ? { rows: pairs.map(([name, value]) => [name, text(value)]), rest } : null;
    }
    data = list;
  }
  if (!Array.isArray(data) || data.length === 0) return null;
  const rows = data as unknown[];
  if (rows.every(Array.isArray)) return { rows: (rows as unknown[][]).map((row) => row.map(text)), rest };
  if (rows.every((row) => row && typeof row === "object")) {
    const head = [...new Set(rows.flatMap((row) => Object.keys(row as object)))].filter((key) => rows.some((row) => typeof (row as Record<string, unknown>)[key] !== "object"));
    return { rows: [head, ...rows.map((row) => head.map((key) => text((row as Record<string, unknown>)[key])))], rest };
  }
  return null;
}

const isNumber = (cell: string) => readNumber(cell) !== null;

function fromLines(message: string): Found | null {
  const lines = message.split(/\r\n|\n|\r/);
  if (lines.filter((line) => line.trim()).length < 2) return null;
  const markdown = lines.filter((line) => /^\s*\|.*\|\s*$/.test(line));
  if (markdown.length > 2) {
    const rows = markdown.map((line) => line.trim().slice(1, -1).split("|").map((cell) => cell.trim())).filter((row) => !row.every((cell) => /^:?-+:?$/.test(cell)));
    return { rows, rest: lines.filter((line) => !markdown.includes(line)).join(" ") };
  }
  // The longest run of lines that split into the same number of cells.
  let best: { from: number; to: number; rows: string[][] } | null = null;
  const splitters: ((line: string) => string[])[] = [
    ...(["\t", ";", "|", ","] as const).map((delimiter) => (line: string) => parseCsv(line, { ...CSV_DEFAULTS, delimiter })[0]?.map((cell) => cell.trim()) ?? []),
    (line) => /^\s*[-*]?\s*(.+?)\s*[:=–]\s*(\S.*)$/.exec(line)?.slice(1) ?? [],
    (line) => /^\s*[-*]?\s*(\D.*?)\s+([$€£¥]?[-−]?[\d,.]+\s?(?:%|[kKmMbB]n?)?)\s*$/.exec(line)?.slice(1) ?? [],
  ];
  for (const split of splitters) {
    const cells = lines.map(split);
    for (let from = 0; from < cells.length; from++) {
      if (cells[from].length < 2) continue;
      let to = from;
      while (to + 1 < cells.length && cells[to + 1].length === cells[from].length) to++;
      const rows = cells.slice(from, to + 1);
      const numbers = rows.filter((row) => row.slice(1).some(isNumber)).length;
      if (rows.length > 1 && numbers >= rows.length - 1 && numbers > 0 && (!best || rows.length > best.rows.length)) best = { from, to, rows };
      from = to;
    }
    if (best) break;
  }
  if (!best) return null;
  return { rows: best.rows, rest: [...lines.slice(0, best.from), ...lines.slice(best.to + 1)].join(" ") };
}

const LEAD_IN = /^.*(?:\b(?:of|for|with|from|using|showing|data|chart|graph|pie|donut|doughnut|columns?|bars?|line|funnel|pyramid)\b:?|:)\s+/i;
const PAIR = /^(.*?[^\s:=(])\s*[:=(]?\s*([$€£¥]?[-−]?\d[\d,.]*\s?(?:%|[kKmMbB]n?\b)?)\)?$/;

function fromPairs(message: string): Found | null {
  const flat = message.replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");
  // A comma between digits belongs to the number.
  const parts = flat.split(/\s*[,;](?!\d{3}\b)\s*|\s+and\s+(?=\S+(?: \S+){0,3} [$€£]?\d)/).filter(Boolean);
  const pairs: string[][] = [];
  let rest = "";
  // "40% cats, 35% dogs": the numbers come first, and the percent sign says they are data.
  const turned = parts.map((part) => /^(.*?)([\d.]+\s?%)\s+(?:of |are |is |for )?(\S.*)$/i.exec(part.replace(/^and\s+/i, "")));
  if (parts.length > 1 && turned.every((m, i) => m && (i === 0 || !m[1]))) return { rows: turned.map((m) => [m![3], m![2]]), rest: turned[0]![1] };
  for (const [i, part] of parts.entries()) {
    const m = PAIR.exec(part.replace(/^and\s+/i, ""));
    if (!m || !/[a-z]/i.test(m[1])) {
      // Words after the last pair, such as "as a pie", are part of the request.
      const tail = i > 0 && /^(.*?\S)\s+([$€£]?[-−]?\d[\d,.]*%?[kKmM]?)\s+(as|in|on|sorted|with)\b(.*)$/i.exec(part);
      if (!tail) return null;
      pairs.push([tail[1], tail[2]]);
      rest += ` ${tail[3]}${tail[4]}`;
      continue;
    }
    let name = m[1];
    if (i === 0) {
      const lead = LEAD_IN.exec(name);
      if (lead && lead[0].length < name.length) {
        rest = lead[0];
        name = name.slice(lead[0].length);
      }
    }
    pairs.push([name.trim(), m[2]]);
  }
  if (pairs.length < 2 || pairs.some(([name]) => name.length > 40)) return null;
  return { rows: pairs, rest };
}

export function findData(message: string): Found | null {
  const plain = message.replace(/```[a-z]*\n?/gi, "\n");
  return fromJson(plain) ?? fromLines(plain) ?? fromPairs(plain);
}

const NO_UNIT: Unit = { prefix: "", suffix: "" };
const TIME_HEAD = /^(?:year|quarter|month|week|day|date|time|period|hour)s?$/i;
const FROM_HEAD = /^(?:from|source|origin|start)$/i;
const TO_HEAD = /^(?:to|target|destination|end)$/i;

/** "unit_price" and "unitPrice" as "Unit price". */
function nameOf(key: string): string {
  const words = key.replace(/[_-]+/g, " ").replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/\s+/g, " ").trim();
  if (!words) return words;
  const plain = words === key ? words : words.toLowerCase();
  return plain[0].toUpperCase() + plain.slice(1);
}

/** The table rows make, with their first row as names when it has no numbers of its own. */
export function toTable(rows: string[][]): Table | null {
  const width = Math.max(...rows.map((row) => row.length));
  const columns = Array.from({ length: width }, (_, i) => i);
  const filled = (body: string[][], i: number) => body.map((row) => row[i] ?? "").filter((cell) => cell.trim());
  const numeric = (body: string[][], i: number) => {
    const cells = filled(body, i);
    return cells.length > 0 && cells.filter(isNumber).length >= cells.length * 0.6;
  };
  const headed = rows.length > 1 && columns.some((i) => numeric(rows.slice(1), i) && !isNumber(rows[0][i] ?? ""));
  const head = headed ? rows[0] : [];
  const body = (headed ? rows.slice(1) : rows).filter((row) => row.some((cell) => cell.trim())).slice(0, MAX_ROWS);
  const numbers = columns.filter((i) => numeric(body, i));
  const words = columns.filter((i) => !numbers.includes(i));
  if (body.length === 0 || numbers.length === 0) return null;

  // Years and other steps in time are names, though they look like numbers.
  if (words.length === 0 && numbers.length > 1) {
    const first = body.map((row) => readNumber(row[numbers[0]] ?? "")?.value ?? Number.NaN);
    const years = first.every((n) => Number.isInteger(n) && n >= 1900 && n <= 2100);
    if (years || TIME_HEAD.test(head[numbers[0]] ?? "")) words.push(numbers.shift()!);
  }

  const read = (i: number, at: number): Series => {
    const cells = body.map((row) => readNumber(row[i] ?? ""));
    const unit = cells.find((cell) => cell && (cell.unit.prefix || cell.unit.suffix))?.unit ?? NO_UNIT;
    return { name: nameOf(head[i] ?? "") || (at === 0 ? "Value" : `Value ${at + 1}`), unit, values: cells.map((cell) => cell?.value ?? null) };
  };
  const series = numbers.map(read);
  const cell = (row: string[], i: number) => (row[i] ?? "").trim();
  const labels = words.length > 0 ? body.map((row) => cell(row, words[0])) : body.map((_, i) => String(i + 1));
  const dimension = nameOf(head[words[0]] ?? "");

  if (words.length > 1 && series.length === 1) {
    const targets = body.map((row) => cell(row, words[1]));
    if (FROM_HEAD.test(head[words[0]] ?? "") || TO_HEAD.test(head[words[1]] ?? "")) return { dimension, labels, series, targets };
    // One row for each pair of names: the second name becomes the series.
    const names = [...new Set(labels)];
    const groups = [...new Set(targets)];
    if (groups.length <= 12 && names.length < labels.length) {
      const at = new Map(body.map((_, i) => [`${labels[i]}\n${targets[i]}`, series[0].values[i]]));
      return { dimension, labels: names, series: groups.map((name) => ({ name, unit: series[0].unit, values: names.map((label) => at.get(`${label}\n${name}`) ?? null) })) };
    }
  }
  return { dimension, labels, series };
}

