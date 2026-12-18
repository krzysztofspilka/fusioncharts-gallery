/**
 * PHRASES.md is the written phrase set. This test reads it and parses every example it
 * lists, so a phrase the file claims and the parser does not read as claimed fails here,
 * and so does a refusal message the code can give that the file does not list.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseQuestion } from './index';
import { PHRASE_VIEWS, readingOf } from './__fixtures__/phrases';
import * as vocabulary from './vocabulary';

const document = readFileSync(fileURLToPath(new URL('./PHRASES.md', import.meta.url)), 'utf8');

interface Table { section: string; header: string[]; rows: string[][] }

/** Every table in the document, with the heading it sits under. Cells lose their backticks. */
function tablesOf(markdown: string): Table[] {
  const tables: Table[] = [];
  let section = '';
  let open: Table | null = null;
  const cellsOf = (line: string): string[] =>
    line.slice(1, line.lastIndexOf('|')).split('|').map((cell) => cell.trim().replace(/^`(.*)`$/, '$1'));
  for (const line of markdown.split('\n')) {
    if (line.startsWith('#')) section = line.replace(/^#+\s*/, '');
    if (!line.startsWith('|')) {
      open = null;
      continue;
    }
    const cells = cellsOf(line);
    if (!open) {
      open = { section, header: cells, rows: [] };
      tables.push(open);
    } else if (!cells.every((cell) => /^-+$/.test(cell))) {
      open.rows.push(cells);
    }
  }
  return tables;
}

const tables = tablesOf(document);
const column = (table: Table, name: string): number => table.header.indexOf(name);

const exampleTables = tables.filter((table) => column(table, 'Example') >= 0 && column(table, 'Reads as') >= 0);
const examples = exampleTables.flatMap((table) =>
  table.rows.map((row) => ({
    section: table.section,
    pattern: row[0] as string,
    example: row[column(table, 'Example')] as string,
    view: row[column(table, 'View')] as string,
    reading: row[column(table, 'Reads as')] as string,
  })),
);

const messageTable = tables.find((table) => column(table, 'Id') >= 0 && column(table, 'Message') >= 0) as Table;
const messages = new Map(messageTable.rows.map((row) => [row[0] as string, row[1] as string]));

/** A message in the file, with "…" standing for words taken from the question or the view. */
function patternOf(message: string): RegExp {
  const escaped = message.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/…/g, '.+');
  return new RegExp(`^${escaped}$`);
}

function refusalId(message: string): string {
  // The most specific message wins: the one with the fewest placeholders.
  const fitting = [...messages].filter(([, text]) => patternOf(text).test(message));
  fitting.sort((a, b) => a[1].split('…').length - b[1].split('…').length);
  return fitting[0]?.[0] ?? `not in PHRASES.md: ${message}`;
}

describe('PHRASES.md', () => {
  it('lists examples for every family, and for what is bound, unbound, ambiguous, unsupported and unrecognized', () => {
    const sections = new Set(examples.map((item) => item.section));
    for (const expected of [
      'Summary', 'Rank', 'Rank by change', 'Compare', 'Contribution', 'Causal questions', 'Qualifiers that are bound',
      'Unbound: a qualifier that matched nothing', 'Ambiguous: a name that fits more than one thing',
      'Statistics and estimates', 'Unsupported: recognized, and outside the four tools', 'Unrecognized',
    ]) {
      expect([...sections], expected).toContain(expected);
    }
    expect(examples.length).toBeGreaterThanOrEqual(120);
    for (const item of examples) {
      expect(item.pattern.length, item.example).toBeGreaterThan(0);
      expect(item.example.length).toBeGreaterThan(0);
    }
  });

  it('describes exactly the views the examples are read against', () => {
    const viewTable = tables.find((table) => table.header[0] === 'View' && table.header[1] === 'What it has') as Table;
    const described = Object.fromEntries(viewTable.rows.map((row) => [row[0], row[1]]));
    const actual = Object.fromEntries(Object.entries(PHRASE_VIEWS).map(([name, view]) => [name, view.description]));
    expect(described).toEqual(actual);
    for (const item of examples) expect(Object.keys(PHRASE_VIEWS), item.example).toContain(item.view);
  });

  it.each(examples)('$section · $example', ({ example, view, reading }) => {
    const lexicon = PHRASE_VIEWS[view]?.lexicon;
    expect(lexicon, view).toBeDefined();
    if (!lexicon) return;
    expect(readingOf(parseQuestion(example, lexicon), refusalId)).toBe(reading);
  });

  it('reads the families as the tools their sections name', () => {
    const tools: Record<string, string> = {
      Summary: 'summary', Rank: 'rank', 'Rank by change': 'rank', Compare: 'compare', Contribution: 'contribution', 'Causal questions': 'compare',
    };
    for (const item of examples) {
      const tool = tools[item.section];
      if (tool) expect(item.reading.split(' ')[0], item.example).toBe(tool);
      if (item.section === 'Rank by change') expect(item.reading, item.example).toContain('rankBy=change');
      if (item.section === 'Causal questions') expect(item.reading, item.example).toContain('causal=');
      if (item.section.startsWith('Unsupported')) expect(item.reading, item.example).toMatch(/^unsupported:[a-z-]+$/);
      if (item.section === 'Statistics and estimates') expect(item.reading, item.example).toMatch(/^estimate:[a-z-]+ /);
      if (item.section === 'Unrecognized') expect(item.reading).toBe('unrecognized');
    }
  });

  it('gives the exact text of every refusal', () => {
    for (const item of examples.filter((entry) => entry.reading.startsWith('unsupported:'))) {
      const id = item.reading.slice('unsupported:'.length);
      const listed = messages.get(id);
      expect(listed, `message for "${id}"`).toBeDefined();
      const intent = parseQuestion(item.example, PHRASE_VIEWS[item.view]?.lexicon ?? { measures: [], dimensions: [], axes: [] });
      expect(intent.kind).toBe('unsupported');
      if (intent.kind !== 'unsupported' || listed === undefined) continue;
      expect(intent.category).toBe(id === 'forecast' || id === 'when' ? 'forecast' : 'other');
      expect(intent.message, item.example).toMatch(patternOf(listed));
    }
    expect(messages.get('forecast')).toBe(vocabulary.FORECAST_MESSAGE);
  });

  it('has an example for every refusal it lists', () => {
    const used = new Set(examples.filter((item) => item.reading.startsWith('unsupported:')).map((item) => item.reading.slice('unsupported:'.length)));
    expect([...messages.keys()].sort()).toEqual([...used].sort());
  });

  it('lists every refusal the parser can give', () => {
    const patterns = [...messages.values()].map(patternOf);
    const listed = (message: string): boolean => patterns.some((pattern) => pattern.test(message));
    for (const [name, value] of Object.entries(vocabulary)) {
      if (typeof value === 'string' && name.endsWith('_MESSAGE')) expect(listed(value), name).toBe(true);
      if (typeof value === 'function' && name.endsWith('Message')) {
        const build = value as (...parts: (string | null)[]) => string;
        expect(listed(build('alpha', 'beta', 'gamma')), name).toBe(true);
        expect(listed(build('alpha', 'beta', null)), name).toBe(true);
      }
    }
  });
});
