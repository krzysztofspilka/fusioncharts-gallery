/**
 * Colors for code: it cuts a text into tokens, for `CodeBlock` and the docs. It knows the languages the site shows, by
 * family, and is a reader's aid, not a parser: whatever it can't place stays plain, and the tokens always add up to the
 * text. `lang` is a Markdown fence's word or a file's extension; `langOf` finds it for a file name and its code.
 */
type TokenType = "comment" | "string" | "tag" | "keyword" | "number" | "punct" | "call" | "key" | "text";

export interface Token {
  type: TokenType;
  value: string;
}

const words = (list: string) => new Set(list.split(" "));

const JS = words(
  "abstract any as async await boolean break case catch class const continue debugger declare default delete do else enum export extends false finally for from function get if implements import in infer instanceof interface keyof let namespace never new null number of override private protected public readonly return satisfies set static string super switch this throw true try type typeof undefined unknown var void while yield",
);
const CSHARP = words(
  "abstract as async await base bool break byte case catch char class const continue decimal default do double else enum false finally float for foreach get if in init int interface internal is long namespace new null object out override params private protected public readonly record ref required return sealed set static string struct switch this throw true try typeof using var virtual void when where while yield",
);
const JAVA = words(
  "abstract boolean break byte case catch char class const continue default do double else enum extends false final finally float for fun if implements import in instanceof int interface long native new null package private protected public record return sealed short static super switch this throw throws true try val var void while",
);
const DART = words(
  "abstract as async await bool break case catch class const continue covariant default do double dynamic else enum export extends extension factory false final finally for get if implements import in int is late library mixin new null num on part required rethrow return set static super switch this throw true try typedef var void while with yield",
);
const PHP = words(
  "abstract and array as bool break case catch class clone const continue declare default do echo else elseif empty extends false final finally float fn for foreach function global if implements include instanceof int interface isset list match namespace new null or private protected public readonly require require_once return self static string switch throw trait true try unset use var void while yield",
);
const PYTHON = words("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return self try while with yield");
const RUBY = words("alias and begin break case class def do else elsif end ensure extend false for if in include loop module new next nil not or private protected public raise require require_relative rescue return self super then true unless until when while yield");
const SQL = words(
  "add all alter and as asc avg between by case cast check column commit constraint count create cross date default delete desc distinct drop else end exists extract false foreign from full generated group having if in index inner insert int integer interval into is join key left like limit max min not null numeric offset on or order outer over partition primary real references returning right round select serial set sum table text then timestamp to true union unique update using values varchar view when where with year",
);
const VB = words(
  "addhandler and as boolean byval class date dim double each else elseif end false for friend from function if imports in inherits integer is me module mybase namespace new next not nothing object of or partial private protected public readonly return shared string sub then to true using with",
);
/** Tools whose first argument is a command of their own, as in "npm install". */
const TOOLS = words("apt apt-get brew bun bundle cargo claude codex composer corepack dart docker dotnet flutter gem gh git go gradle kubectl ng npm nuget php pip pipx pnpm poetry prisma rails uv yarn");
/** Elements whose content is not markup. */
const RAW: Record<string, string> = { script: "ts", style: "css" };

interface Grammar {
  keywords: Set<string>;
  comment: RegExp;
  string: RegExp;
  /** A name written some special way, such as a decorator or PHP's variables. */
  special?: RegExp;
  anyCase?: boolean;
}
const QUOTES = String.raw`"(?:[^"\\\n]|\\[\s\S])*"|'(?:[^'\\\n]|\\[\s\S])*'`;
const SLASHES = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y;
const re = (source: string) => new RegExp(source, "y");

const GRAMMARS: Record<string, Grammar> = {
  js: { keywords: JS, comment: SLASHES, string: re(QUOTES), special: /@[A-Za-z_]\w*/y },
  csharp: { keywords: CSHARP, comment: SLASHES, string: re(String.raw`\$?"""[\s\S]*?"""|(?:\$@|@\$|@)"(?:[^"]|"")*"|\$?(?:${QUOTES})`) },
  java: { keywords: JAVA, comment: SLASHES, string: re(String.raw`"""[\s\S]*?"""|${QUOTES}`), special: /@[A-Za-z]\w*/y },
  dart: { keywords: DART, comment: SLASHES, string: re(String.raw`r?'''[\s\S]*?'''|r?"""[\s\S]*?"""|r?(?:${QUOTES})`), special: /@[A-Za-z]\w*/y },
  php: { keywords: PHP, comment: /\/\/[^\n]*|#(?!\[)[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y, string: /"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'/y, special: /\$\w+/y },
  python: { keywords: PYTHON, comment: /#[^\n]*/y, string: re(String.raw`[rbfRBF]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|${QUOTES})`), special: /@[A-Za-z][\w.]*/y },
  ruby: { keywords: RUBY, comment: /#[^\n]*/y, string: re(String.raw`${QUOTES}|:[a-z_]\w*[?!]?|%[wi]\[[^\]]*\]`), special: /@{1,2}[a-z_]\w*/y },
  sql: { keywords: SQL, comment: /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y, string: re(QUOTES), anyCase: true },
  vb: { keywords: VB, comment: /'[^\n]*/y, string: /"(?:[^"\n]|"")*"/y, anyCase: true },
};

const NAMES: Record<string, string> = {
  javascript: "js", mjs: "js", cjs: "js", jsx: "js", tsx: "js", gjs: "js", typescript: "ts", mts: "ts", prisma: "ts",
  cs: "csharp", aspx: "html", cshtml: "razor", kt: "java", gradle: "java", py: "python", rb: "ruby", ru: "ruby",
  vbnet: "vb", bash: "shell", sh: "shell", zsh: "shell", powershell: "shell", ps1: "shell", cmd: "shell", console: "shell",
  xml: "html", svg: "html", hbs: "html", erb: "html", blade: "html", astro: "html", csproj: "html", xaml: "html", htm: "html",
  jsonc: "json", geojson: "json", topojson: "json", webmanifest: "json", scss: "css", md: "markdown", mdx: "markdown", mdc: "markdown",
  yml: "config", yaml: "config", toml: "config", ini: "config", env: "config", properties: "config", nginx: "config", apache: "config", conf: "config", lock: "config",
  txt: "text", tsv: "csv",
};

/** The language of a file, from its extension, or from the code where the name has none. */
export function langOf(name: string, code = ""): string {
  const extension = /\.([A-Za-z]+)$/.exec(name.trim())?.[1]?.toLowerCase() ?? "";
  const lang = NAMES[extension] ?? extension;
  if (lang === "html" || lang === "vue" || lang === "svelte" || lang === "razor" || LEXERS.has(lang) || GRAMMARS[lang]) return lang;
  const start = code.trimStart();
  if (/^(?:<!--|<!doctype|<\?xml|<[a-z][\w-]*[\s>/])/i.test(start)) return start.startsWith("<?php") ? "php" : "html";
  if (/^<\?php/.test(start)) return "php";
  if (/^(?:#[^\n]*\n\s*)*(?:\$ )?(?:npm|npx|pnpm|bunx?|yarn|cd|mkdir|curl|git|pip3?|uvx?|dotnet|composer|flutter|dart|bundle|gem|rails|php|python3?|node|ng|docker|claude|codex|java|mvn|\.\/)(?:\s|\w|$)/.test(start)) return "shell";
  if (/^[[{]\s*(?:"|\[|\{|\]|\}|-?\d)/.test(start) && !/;\s*$/.test(code)) return "json";
  return "js";
}

export function tokenize(code: string, lang?: string): Token[] {
  const out: Token[] = [];
  const push = (type: TokenType, value: string) => {
    if (!value) return;
    const last = out[out.length - 1];
    if (last?.type === type) last.value += value;
    else out.push({ type, value });
  };
  const name = lang === undefined ? langOf("", code) : (NAMES[lang] ?? lang);
  read(code, name, push);
  return out;
}

type Push = (type: TokenType, value: string) => void;

function read(code: string, lang: string, push: Push) {
  const lexer = LEXERS.get(lang);
  if (lexer) return lexer(code, push);
  if (lang === "html" || lang === "vue" || lang === "svelte" || lang === "razor") return markup(code, 0, push, lang);
  if (lang === "php" && code.includes("<?php")) return markup(code, 0, push, "html");
  const grammar = lang === "ts" ? "js" : lang;
  if (GRAMMARS[grammar]) return void script(code, 0, push, grammar, { tags: lang === "js" });
  push("text", code);
}

const at = (pattern: RegExp, code: string, i: number): string => {
  pattern.lastIndex = i;
  return pattern.exec(code)?.[0] ?? "";
};

const SPACE = /\s+/y;
const NUMBER = /(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)[a-z]?\b/iy;
const WORD = /[A-Za-z_$][\w$]*/y;
const PUNCT = /[()[\].,:;=<>/&|?!+\-*@%~^#\\]/y;
const REGEX = /\/(?![/*\s])(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[a-z]*/y;

/**
 * Code in one of the grammars, from `i`. With `close` it stops before the brace that ends the block it started in. In
 * JavaScript, `tags` reads elements too, as JSX has them.
 */
function script(code: string, i: number, push: Push, lang: string, { close = false, tags = false } = {}): number {
  const grammar = GRAMMARS[lang];
  const js = lang === "js";
  let depth = 0;
  /** The last piece that is not space, which tells a division from a regular expression and a type from an element. */
  let before = "";
  const add = (type: TokenType, value: string) => {
    push(type, value);
    before = value;
    i += value.length;
  };
  while (i < code.length) {
    const char = code[i];
    const space = at(SPACE, code, i);
    if (space) {
      push("text", space);
      i += space.length;
      continue;
    }
    const comment = at(grammar.comment, code, i);
    if (comment) {
      push("comment", comment);
      i += comment.length;
      continue;
    }
    const string = at(grammar.string, code, i);
    if (string) {
      const key = js && /^\s*:/.test(code.slice(i + string.length, i + string.length + 8)) && /^$|[{,]$/.test(before);
      add(key ? "key" : "string", string);
      continue;
    }
    if (js && char === "`") {
      i = template(code, i, push);
      before = "`";
      continue;
    }
    if (js && char === "/" && /^$|[(,=:[!&|?{};>]$|^return$/.test(before)) {
      const regex = at(REGEX, code, i);
      if (regex) {
        add("string", regex);
        continue;
      }
    }
    if (tags && char === "<" && /^<(?:\/?[A-Za-z>])/.test(code.slice(i, i + 3)) && !(i > 0 && /[\w$)\]]/.test(code[i - 1]) && code[i + 1] !== "/")) {
      i = element(code, i, push);
      before = ")";
      continue;
    }
    const special = grammar.special && at(grammar.special, code, i);
    if (special) {
      add("key", special);
      continue;
    }
    const number = at(NUMBER, code, i);
    if (number) {
      add("number", number);
      continue;
    }
    const word = at(WORD, code, i);
    if (word) {
      const after = code.slice(i + word.length, i + word.length + 12);
      const member = before === "." || before === "?.";
      const plain = grammar.anyCase ? word.toLowerCase() : word;
      if (js && /^\??:/.test(after.trimStart()) && !/^\s*::/.test(after) && /^$|[{,;(]$/.test(before)) add("key", word);
      else if (!member && grammar.keywords.has(plain)) add("keyword", word);
      else if (after.startsWith("(") || (js && /^`/.test(after))) add("call", word);
      else if (/^[A-Z]\w*[a-z]/.test(word) && lang !== "sql") add("tag", word);
      else add("text", word);
      continue;
    }
    if (char === "{") depth++;
    if (char === "}") {
      if (close && depth === 0) return i;
      depth--;
    }
    add(char === "{" || char === "}" || at(PUNCT, code, i) ? "punct" : "text", char);
  }
  return i;
}

/** A template string, with the code inside its braces in colors. */
function template(code: string, start: number, push: Push): number {
  let i = start + 1;
  let from = start;
  while (i < code.length) {
    if (code[i] === "\\") i += 2;
    else if (code[i] === "`") {
      push("string", code.slice(from, i + 1));
      return i + 1;
    } else if (code.startsWith("${", i)) {
      push("string", code.slice(from, i));
      push("punct", "${");
      i = script(code, i + 2, push, "js", { close: true });
      push("punct", code.slice(i, i + 1));
      from = ++i;
    } else i++;
  }
  push("string", code.slice(from));
  return code.length;
}

const TAG_OPEN = /<\/?[A-Za-z][\w.:-]*|<\/?(?=>)/y;
const ATTRIBUTE = /[^\s=>/{}"'<]+/y;
const VALUE = /"[^"]*"|'[^']*'/y;

/** The rest of a tag after its name: its attributes and the bracket that ends it. */
function attributes(code: string, i: number, push: Push, braces: boolean): { end: number; empty: boolean } {
  while (i < code.length) {
    if (code.startsWith("/>", i)) {
      push("tag", "/>");
      return { end: i + 2, empty: true };
    }
    if (code[i] === ">") {
      push("tag", ">");
      return { end: i + 1, empty: false };
    }
    if (code[i] === "{" && braces) {
      push("punct", "{");
      i = script(code, i + 1, push, "js", { close: true, tags: true });
      push("punct", code.slice(i, i + 1));
      i++;
      continue;
    }
    const comment = braces && at(SLASHES, code, i);
    const value = at(VALUE, code, i);
    const name = at(ATTRIBUTE, code, i);
    if (comment) push("comment", comment);
    else if (value) push("string", value);
    // A value without quotes follows its equals sign.
    else if (name) push(code[i - 1] === "=" ? "string" : "key", name);
    else push(code[i] === "=" ? "punct" : "text", code[i]);
    i += (comment || value || name || " ").length;
  }
  return { end: i, empty: true };
}

/** One JSX element with all that is in it, or the tag that ends one. */
function element(code: string, start: number, push: Push): number {
  const open = at(TAG_OPEN, code, start);
  push("tag", open);
  const { end, empty } = attributes(code, start + open.length, push, true);
  if (empty || open.startsWith("</")) return end;
  let i = end;
  while (i < code.length) {
    if (code[i] === "<") {
      const closing = code[i + 1] === "/";
      if (!closing && !/[A-Za-z>]/.test(code[i + 1] ?? "")) push("text", code[i++]);
      else i = element(code, i, push);
      if (closing) return i;
    } else if (code[i] === "{") {
      push("punct", "{");
      i = script(code, i + 1, push, "js", { close: true, tags: true });
      push("punct", code.slice(i, i + 1));
      i++;
    } else {
      const next = code.slice(i).search(/[<{]/);
      const to = next < 0 ? code.length : i + next;
      push("text", code.slice(i, to));
      i = to;
    }
  }
  return i;
}

const MARKUP_COMMENT = /<!--[\s\S]*?(?:-->|$)|@\*[\s\S]*?\*@|<%#[\s\S]*?%>|\{\{!--[\s\S]*?--\}\}|\{#[^{}%]*#\}|<!\[CDATA\[|\]\]>/y;
const EMBEDDED: [RegExp, string][] = [
  [/<\?php[\s\S]*?(?:\?>|$)|<\?=[\s\S]*?\?>/y, "php"],
  [/<%[@=:-]?[\s\S]*?%>/y, "ruby"],
  [/\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}/y, "js"],
];

/** A page or a component's template. Scripts and styles in it get their own colors, and so does code between braces. */
function markup(code: string, i: number, push: Push, lang: string): void {
  const svelte = lang === "svelte";
  outer: while (i < code.length) {
    const comment = at(MARKUP_COMMENT, code, i);
    if (comment) {
      push("comment", comment);
      i += comment.length;
      continue;
    }
    for (const [pattern, inner] of EMBEDDED) {
      const found = at(pattern, code, i);
      if (!found) continue;
      const [, open, body, close] = /^(<\?php|<\?=|<%[@=:-]?|\{%|\{\{\{?)([\s\S]*?)(\?>|%>|%\}|\}?\}\}|)$/.exec(found)!;
      push("keyword", open);
      script(body, 0, push, inner);
      push("keyword", close);
      i += found.length;
      continue outer;
    }
    if (/^<[!?]/.test(code.slice(i, i + 2))) {
      const end = code.indexOf(">", i);
      const to = end < 0 ? code.length : end + 1;
      push("keyword", code.slice(i, to));
      i = to;
      continue;
    }
    const open = at(TAG_OPEN, code, i);
    if (open) {
      push("tag", open);
      i = attributes(code, i + open.length, push, svelte).end;
      const raw = RAW[open.slice(1).toLowerCase()];
      if (raw) {
        const end = code.toLowerCase().indexOf(`</${open.slice(1).toLowerCase()}`, i);
        const to = end < 0 ? code.length : end;
        const body = code.slice(i, to);
        read(body, raw === "ts" && /^\s*[{[]\s*"/.test(body) ? "json" : raw, push);
        i = to;
      }
      continue;
    }
    if (svelte && code[i] === "{") {
      const sign = /^\{[#:/@]?[a-z]*/.exec(code.slice(i))![0];
      const block = /^\{[#:/@]/.test(sign);
      push(block ? "keyword" : "punct", block ? sign : "{");
      i = script(code, i + (block ? sign.length : 1), push, "js", { close: true });
      push(block ? "keyword" : "punct", code.slice(i, i + 1));
      i++;
      continue;
    }
    if (lang === "razor" && code[i] === "@") {
      const block = /^@(?:code|functions)\s*\{/.exec(code.slice(i))?.[0];
      const word = block ?? /^@+[\w.]*/.exec(code.slice(i))![0];
      push("keyword", word);
      i += word.length;
      if (!block) continue;
      i = script(code, i, push, "csharp", { close: true });
      push("keyword", code.slice(i, i + 1));
      i++;
      continue;
    }
    const next = code.slice(i + 1).search(/[<{@]|\]\]>/);
    const to = next < 0 ? code.length : i + 1 + next;
    push("text", code.slice(i, to));
    i = to;
  }
}

/** Runs rules in order at each place. What none of them knows stays plain. */
function rules(list: [TokenType, RegExp][]): (code: string, push: Push) => void {
  return (code, push) => {
    let i = 0;
    outer: while (i < code.length) {
      for (const [type, pattern] of list) {
        const found = at(pattern, code, i);
        if (!found) continue;
        push(type, found);
        i += found.length;
        continue outer;
      }
      push("text", code[i++]);
    }
  };
}

const json = rules([
  ["comment", SLASHES],
  ["key", /"(?:[^"\\]|\\.)*"(?=\s*:)/y],
  ["string", /"(?:[^"\\]|\\.)*"/y],
  ["keyword", /\b(?:true|false|null)\b/y],
  ["number", /-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b/iy],
  ["punct", /[{}[\],:]/y],
]);

const css = rules([
  ["comment", /\/\*[\s\S]*?(?:\*\/|$)/y],
  ["string", /"[^"\n]*"|'[^'\n]*'/y],
  ["keyword", /@[\w-]+|!important\b/y],
  // A name with a colon and a value after it is a property; the same before a brace is a selector, such as a:hover.
  ["key", /--[\w-]+|(?<=[{;/]\s*|^\s*)[a-z-]+(?=\s*:[^{}]*(?:[;}]|$))/y],
  ["number", /#[\da-f]{3,8}\b(?![^{};]*\{)|-?(?:\d+\.?\d*|\.\d+)(?:%|[a-z]+)?/iy],
  ["call", /[a-z-]+(?=\()/y],
  ["tag", /[.#&:]*[A-Za-z_][\w-]*(?=[^{};()]*\{)/y],
  ["text", /[A-Za-z_][\w-]*/y],
  ["punct", /[{}()[\],:;>+~*=]/y],
]);

const config = rules([
  ["comment", /(?<=^|\s)[#;][^\n]*/y],
  ["string", re(String.raw`"""[\s\S]*?"""|${QUOTES}`)],
  ["tag", /(?<=^|\n)\[{1,2}[^\]\n]+\]{1,2}|<\/?[A-Z][^>\n]*>/y],
  ["key", /(?<=^|\n)\s*(?:- )?[\w.@/-]+(?=\s*[:=])|(?<=^|\n)[ \t]*[A-Za-z][\w-]*(?=[ \t])/y],
  ["keyword", /\b(?:true|false|null|on|off|yes|no)\b/y],
  ["number", /\b\d+(?:\.\d+)*\b/y],
  ["text", /[\w./$-]+/y],
  ["punct", /[{}[\],:;=|>&*]/y],
]);

const cells = rules([
  ["string", /"(?:[^"]|"")*"/y],
  ["number", /-?\d+(?:[.:/-]\d+)*(?=[,;\t\n\r]|$)/y],
  ["punct", /[,;\t]/y],
  ["text", /[^,;\t\n"]+/y],
]);

/** A table as text. Its first line names the columns. */
function csv(code: string, push: Push) {
  const end = code.indexOf("\n");
  const names = end < 0 ? code : code.slice(0, end);
  for (const piece of names.split(/([,;\t])/)) push(/^[,;\t]$/.test(piece) ? "punct" : "key", piece);
  cells(code.slice(names.length), push);
}

/** Commands, one to a line: the program, its own command, its options and what it works on. */
function shell(code: string, push: Push) {
  /** What the next word is: a program, the command of one, or an argument. */
  let next: "program" | "command" | "argument" = "program";
  let i = 0;
  const parts: [string, RegExp][] = [
    ["break", /\n|&&|\|\|?|;/y],
    ["comment", /(?<=^|\s)#[^\n]*/y],
    ["space", /\\\r?\n|[ \t\r]+/y],
    ["prompt", /(?<=^|\n)\$(?= )/y],
    ["string", re(QUOTES)],
    ["variable", /\$\{[^}]*\}|\$\w+|[A-Z][A-Z\d_]*(?==)/y],
    ["option", /--?[A-Za-z][\w-]*/y],
    ["punct", /[=<>()]+/y],
    ["word", /[^\s=<>()"';|&]+/y],
  ];
  while (i < code.length) {
    const [kind, value] = parts.map(([kind, pattern]) => [kind, at(pattern, code, i)]).find(([, found]) => found) ?? ["text", code[i]];
    i += value.length;
    if (kind === "break") {
      push(value === "\n" ? "text" : "punct", value);
      next = "program";
    } else if (kind === "comment" || kind === "string") push(kind, value);
    else if (kind === "variable" || kind === "option") push("key", value);
    else if (kind === "prompt" || kind === "punct") push("punct", value);
    else if (kind === "word") {
      if (next === "program") {
        push("call", value);
        next = TOOLS.has(value) ? "command" : "argument";
      } else if (next === "command" && /^[a-z][a-z:-]*$/.test(value)) {
        push("keyword", value);
        next = "argument";
      } else {
        push("string", value);
        next = "argument";
      }
    } else push("text", value);
  }
}

const INLINE = rules([
  ["string", /`[^`\n]+`/y],
  ["tag", /\[[^\]\n]+\]\([^)\n]+\)|<?https?:\/\/[^\s)>]+>?/y],
  ["keyword", /\*\*[^*\n]+\*\*/y],
  ["text", /[\w'’]+|\s+/y],
]);

/** Notes and prompts. The code between their fences gets the colors of its own language. */
function markdown(code: string, push: Push) {
  const lines = code.split(/(?<=\n)/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = /^(\s*)(`{3,}|~{3,})(\S*)/.exec(line);
    if (fence) {
      push("punct", line);
      let end = i + 1;
      while (end < lines.length && !(lines[end].trim().startsWith(fence[2]) && !lines[end].trim().slice(fence[2].length).trim())) end++;
      const body = lines.slice(i + 1, end).join("");
      const named = fence[3].toLowerCase();
      read(body, named ? (NAMES[named] ?? named) : "text", push);
      push("punct", lines[end] ?? "");
      i = end;
    } else if (/^#{1,6} /.test(line)) push("keyword", line);
    else {
      const bullet = /^\s*(?:[-*+]|\d+\.) /.exec(line)?.[0] ?? "";
      push("punct", bullet);
      INLINE(line.slice(bullet.length), push);
    }
  }
}

const LEXERS = new Map<string, (code: string, push: Push) => void>([
  ["json", json],
  ["css", css],
  ["config", config],
  ["csv", csv],
  ["shell", shell],
  ["markdown", markdown],
  ["text", (code, push) => push("text", code)],
]);
