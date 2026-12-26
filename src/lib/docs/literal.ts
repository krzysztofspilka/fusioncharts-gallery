/**
 * Reads a JavaScript object literal without running it, so a reader can edit an example on a page whose security policy
 * forbids `eval`. It takes what an example holds: plain values, lists, objects, comments and trailing commas. Functions
 * are kept as text, with the place they stand in, for `examples-plugin` to compile when the site is built.
 */
interface Span {
  start: number;
  end: number;
}

export interface Literal {
  value: Record<string, unknown>;
  /** Where each property's value stands in the source, by its path, such as `dataSource.chart.numDivLines`. */
  spans: Map<string, Span>;
  /** Where each object starts and ends, by its path. The whole literal is at the empty path. */
  objects: Map<string, Span>;
  /** The source of each function, by its path. A method reads as it was written, name included. */
  functions: Map<string, string>;
}

/** Stands in the value for a function, which only its source describes. */
export class FunctionSource {
  readonly source: string;
  constructor(source: string) {
    this.source = source;
  }
}

export class LiteralError extends Error {
  readonly line: number;
  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

const NAME = /[A-Za-z_$][\w$-]*/y;
const NUMBER = /[-+]?(?:0x[\da-f]+|(?:\d[\d_]*\.?[\d_]*|\.\d+)(?:e[-+]?\d+)?)/iy;
const SPACE = /(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*/y;
const FUNCTION = /(?:async\s+)?(?:function\b|\([^()]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)/y;
const WORDS: Record<string, unknown> = { true: true, false: false, null: null, undefined: undefined };

export function parseLiteral(source: string): Literal {
  const literal: Literal = { value: {}, spans: new Map(), objects: new Map(), functions: new Map() };
  let at = 0;

  const fail = (message: string, where = at): never => {
    throw new LiteralError(message, source.slice(0, where).split("\n").length);
  };
  const match = (pattern: RegExp): string | null => {
    pattern.lastIndex = at;
    const found = pattern.exec(source)?.[0] ?? null;
    if (found !== null) at += found.length;
    return found;
  };
  const skip = () => void match(SPACE);

  function text(): string {
    const quote = source[at];
    const start = at++;
    let out = "";
    for (; source[at] !== quote; at++) {
      if (at >= source.length || (source[at] === "\n" && quote !== "`")) fail(`This text never ends. Close it with ${quote}`, start);
      if (source[at] !== "\\") out += source[at];
      else {
        const next = source[++at];
        if (next === "u" || next === "x") {
          const code = source.slice(at + 1, at + (next === "u" ? 5 : 3));
          out += String.fromCharCode(parseInt(code, 16));
          at += code.length;
        } else out += { n: "\n", t: "\t", r: "\r", "\n": "" }[next] ?? next;
      }
    }
    at++;
    return out;
  }

  /** Moves past a function's text, to the comma or bracket after it. */
  function pastFunction() {
    let depth = 0;
    for (; at < source.length; at++) {
      const c = source[at];
      if (c === '"' || c === "'") {
        text();
        at--;
      } else if (c === "`") {
        for (at++; source[at] !== "`" && at < source.length; at++) if (source[at] === "\\") at++;
      } else if (source.startsWith("//", at) || source.startsWith("/*", at)) {
        skip();
        at--;
      } else if ("([{".includes(c)) depth++;
      else if (")]}".includes(c)) {
        if (depth === 0) return;
        depth--;
      } else if (c === "," && depth === 0) return;
    }
    fail("This function never ends");
  }

  function keep(path: string, start: number): FunctionSource {
    const code = source.slice(start, at).trimEnd();
    literal.functions.set(path, code);
    return new FunctionSource(code);
  }

  function value(path: string): unknown {
    const c = source[at];
    if (c === "{") return object(path);
    if (c === "[") return list(path);
    if (c === '"' || c === "'" || c === "`") {
      let out = text();
      // Long texts are written in parts, joined with a plus.
      for (skip(); source[at] === "+"; skip()) {
        at++;
        skip();
        if (!"\"'`".includes(source[at])) fail("Only text can follow this plus");
        out += text();
      }
      return out;
    }
    const start = at;
    FUNCTION.lastIndex = at;
    if (FUNCTION.test(source)) {
      pastFunction();
      return keep(path, start);
    }
    const number = match(NUMBER);
    if (number !== null) return Number(number.replaceAll("_", ""));
    const word = match(NAME);
    if (word !== null && word in WORDS) return WORDS[word];
    return fail(word ? `“${word}” needs quotes around it` : c === undefined ? "The code ends too early" : `Unexpected “${c}”`, start);
  }

  function list(path: string): unknown[] {
    const out: unknown[] = [];
    at++;
    for (skip(); source[at] !== "]"; skip()) {
      const key = `${path}.${out.length}`;
      const start = at;
      out.push(value(key));
      literal.spans.set(key, { start, end: at });
      skip();
      if (source[at] === ",") at++;
      else if (source[at] !== "]") fail("A comma is missing before this");
    }
    at++;
    return out;
  }

  function object(path: string): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    const start = at++;
    for (skip(); source[at] !== "}"; skip()) {
      const first = at;
      let name = '"\''.includes(source[at] ?? " ") ? text() : (match(NAME) ?? match(NUMBER));
      if (name === null) fail(source[at] === undefined ? "A closing } is missing" : `Unexpected “${source[at]}”`);
      if (name === "async" && /\s*[A-Za-z"']/y.test(source.slice(at))) {
        skip();
        name = '"\''.includes(source[at]) ? text() : match(NAME);
      }
      const key = path ? `${path}.${name}` : `${name}`;
      skip();
      if (source[at] === "(") {
        pastFunction();
        out[name!] = keep(key, first);
        literal.spans.set(key, { start: first, end: at });
      } else {
        if (source[at] !== ":") fail(`A colon is missing after “${name}”`);
        at++;
        skip();
        const from = at;
        out[name!] = value(key);
        literal.spans.set(key, { start: from, end: at });
      }
      skip();
      if (source[at] === ",") at++;
      else if (source[at] !== "}") fail(source[at] === undefined ? "A closing } is missing" : "A comma is missing before this");
    }
    at++;
    literal.objects.set(path, { start, end: at });
    return out;
  }

  skip();
  if (source[at] !== "{") fail("The options start with {");
  literal.value = object("");
  skip();
  if (source[at] === ";") at++;
  skip();
  if (at < source.length) fail("There is more here after the last }");
  return literal;
}

const PLAIN = /^[A-Za-z_$][\w$]*$/;

/** The source with one setting changed, or added at the top of the object that holds it. Everything else stays as it is. */
export function withSetting(source: string, path: string, value: string | number): string {
  const literal = parseLiteral(source);
  const text = JSON.stringify(value);
  const span = literal.spans.get(path);
  if (span) return source.slice(0, span.start) + text + source.slice(span.end);
  const cut = path.lastIndexOf(".");
  const parent = path.slice(0, Math.max(cut, 0));
  const name = path.slice(cut + 1);
  const holder = literal.objects.get(parent);
  if (!holder) return withSetting(withEmpty(source, parent), path, value);
  const key = PLAIN.test(name) ? name : JSON.stringify(name);
  const inside = source.slice(holder.start + 1, holder.end - 1);
  const indent = /\n([ \t]*)\S/.exec(inside)?.[1];
  const added = indent === undefined ? ` ${key}: ${text}${inside.trim() ? "," : " "}` : `\n${indent}${key}: ${text},`;
  return source.slice(0, holder.start + 1) + added + source.slice(holder.start + 1);
}

/** The source with an empty object at `path`, for a setting whose parent isn't there yet. */
function withEmpty(source: string, path: string): string {
  const marked = withSetting(source, path, "\u0000");
  return marked.replace(JSON.stringify("\u0000"), "{}");
}
