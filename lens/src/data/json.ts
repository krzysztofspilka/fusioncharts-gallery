/**
 * JSON and NDJSON text, read exactly.
 *
 * JSON.parse turns every number into a float, so 0.1 + 0.2 and long identifiers would
 * already be wrong before Lens saw them. This reader keeps each number as the exact
 * decimal string it was written as ("1234.50", "1e3" as "1000"), keeps object keys in the
 * order they were written, and reports a syntax error with its line and column.
 */
import { parseFailure } from './outcome';
import { canonicalNumber, rememberKeys } from './values';

const MAX_DEPTH = 64;

class Reader {
  private at = 0;

  constructor(
    private readonly text: string,
    private readonly format: string,
    /** Line number of the text's first character, for one line of NDJSON. */
    private readonly firstLine = 1,
  ) {}

  /** Line and column of an offset, one-based. */
  private where(offset: number): { line: number; column: number } {
    let line = this.firstLine;
    let start = 0;
    for (let index = 0; index < offset && index < this.text.length; index += 1) {
      const code = this.text.charCodeAt(index);
      if (code === 10 || (code === 13 && this.text.charCodeAt(index + 1) !== 10)) {
        line += 1;
        start = index + 1;
      }
    }
    return { line, column: offset - start + 1 };
  }

  private error(problem: string, offset = this.at): never {
    const { line, column } = this.where(offset);
    return parseFailure(this.format, line, column, problem);
  }

  private space(): void {
    const text = this.text;
    while (this.at < text.length) {
      const code = text.charCodeAt(this.at);
      if (code === 32 || code === 9 || code === 10 || code === 13) this.at += 1;
      else break;
    }
  }

  document(): unknown {
    if (this.text.charCodeAt(0) === 0xfeff) this.at = 1;
    this.space();
    if (this.at >= this.text.length) this.error('there is no JSON value');
    const value = this.value(0);
    this.space();
    if (this.at < this.text.length) this.error('unexpected text after the JSON value');
    return value;
  }

  private value(depth: number): unknown {
    if (depth > MAX_DEPTH) this.error(`values are nested more than ${MAX_DEPTH} levels deep`);
    const text = this.text;
    const code = text.charCodeAt(this.at);
    switch (code) {
      case 123: // {
        return this.object(depth);
      case 91: // [
        return this.array(depth);
      case 34: // "
        return this.string();
      case 116: // t
        return this.literal('true', true);
      case 102: // f
        return this.literal('false', false);
      case 110: // n
        return this.literal('null', null);
      default:
        if (code === 45 || (code >= 48 && code <= 57)) return this.number();
        return this.error(this.at >= text.length ? 'the text ends before the value is complete' : 'expected a value');
    }
  }

  private literal<T>(word: string, value: T): T {
    if (this.text.startsWith(word, this.at)) {
      this.at += word.length;
      return value;
    }
    return this.error('expected a value');
  }

  private number(): string {
    const start = this.at;
    const match = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
    match.lastIndex = start;
    const found = match.exec(this.text);
    if (!found || found[0] === '-') return this.error('a number is not written correctly', start);
    this.at = start + found[0].length;
    // A number too large to write out stays as written; the profiler then says it is not plain.
    return canonicalNumber(found[0], { exponent: true }) ?? found[0];
  }

  private string(): string {
    const text = this.text;
    const start = this.at;
    this.at += 1;
    let out = '';
    let run = this.at;
    while (this.at < text.length) {
      const code = text.charCodeAt(this.at);
      if (code === 34) {
        out += text.slice(run, this.at);
        this.at += 1;
        return out;
      }
      if (code === 92) {
        out += text.slice(run, this.at);
        out += this.escape();
        run = this.at;
        continue;
      }
      if (code < 32) this.error('a string holds a line break or control character; it must be escaped');
      this.at += 1;
    }
    return this.error('a string is never closed', start);
  }

  private escape(): string {
    const text = this.text;
    const next = text[this.at + 1];
    this.at += 2;
    switch (next) {
      case '"':
        return '"';
      case '\\':
        return '\\';
      case '/':
        return '/';
      case 'b':
        return '\b';
      case 'f':
        return '\f';
      case 'n':
        return '\n';
      case 'r':
        return '\r';
      case 't':
        return '\t';
      case 'u': {
        const hex = text.slice(this.at, this.at + 4);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) this.error('a \\u escape needs four hexadecimal digits', this.at - 2);
        this.at += 4;
        return String.fromCharCode(Number.parseInt(hex, 16));
      }
      default:
        return this.error('a string holds an unknown escape', this.at - 2);
    }
  }

  private array(depth: number): unknown[] {
    this.at += 1;
    const items: unknown[] = [];
    this.space();
    if (this.text.charCodeAt(this.at) === 93) {
      this.at += 1;
      return items;
    }
    for (;;) {
      this.space();
      items.push(this.value(depth + 1));
      this.space();
      const code = this.text.charCodeAt(this.at);
      if (code === 44) {
        this.at += 1;
        continue;
      }
      if (code === 93) {
        this.at += 1;
        return items;
      }
      this.error(this.at >= this.text.length ? 'an array is never closed' : 'expected a comma or a closing bracket');
    }
  }

  private object(depth: number): Record<string, unknown> {
    this.at += 1;
    // A null prototype, so a key such as "__proto__" is an ordinary key.
    const object = Object.create(null) as Record<string, unknown>;
    const keys: string[] = [];
    this.space();
    if (this.text.charCodeAt(this.at) === 125) {
      this.at += 1;
      rememberKeys(object, keys);
      return object;
    }
    for (;;) {
      this.space();
      if (this.text.charCodeAt(this.at) !== 34) this.error(this.at >= this.text.length ? 'an object is never closed' : 'expected a quoted key');
      const key = this.string();
      this.space();
      if (this.text.charCodeAt(this.at) !== 58) this.error('expected a colon after the key');
      this.at += 1;
      this.space();
      const value = this.value(depth + 1);
      if (!Object.prototype.hasOwnProperty.call(object, key)) keys.push(key);
      object[key] = value;
      this.space();
      const code = this.text.charCodeAt(this.at);
      if (code === 44) {
        this.at += 1;
        continue;
      }
      if (code === 125) {
        this.at += 1;
        rememberKeys(object, keys);
        return object;
      }
      this.error(this.at >= this.text.length ? 'an object is never closed' : 'expected a comma or a closing brace');
    }
  }
}

/** One JSON document. Numbers come back as exact decimal strings. */
export function parseJson(text: string): unknown {
  return new Reader(text, 'JSON', 1).document();
}

/**
 * Newline-delimited JSON: one object per line. Blank lines are skipped. Stops materializing
 * after `keep` objects but still checks and counts every line.
 */
export function parseNdjson(text: string, keep = Number.POSITIVE_INFINITY): { records: Record<string, unknown>[]; count: number } {
  const records: Record<string, unknown>[] = [];
  let count = 0;
  let line = 0;
  let start = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  while (start <= text.length) {
    let end = text.indexOf('\n', start);
    if (end < 0) end = text.length;
    line += 1;
    let content = text.slice(start, end);
    if (content.endsWith('\r')) content = content.slice(0, -1);
    if (content.trim() !== '') {
      const value = new Reader(content, 'NDJSON', line).document();
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        const column = content.length - content.trimStart().length + 1;
        parseFailure('NDJSON', line, column, 'each line must hold one JSON object');
      }
      count += 1;
      if (records.length < keep) records.push(value as Record<string, unknown>);
    }
    if (end >= text.length) break;
    start = end + 1;
  }
  return { records, count };
}
