export type TokenType =
  | "comment"
  | "string"
  | "tag"
  | "keyword"
  | "number"
  | "punct"
  | "text";

export interface Token {
  type: TokenType;
  value: string;
}

const RULES: [TokenType, RegExp][] = [
  ["comment", /\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|@\*[\s\S]*?\*@|<%#[\s\S]*?%>/y],
  ["string", /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/y],
  ["tag", /<\/?[A-Za-z][A-Za-z0-9.-]*/y],
  [
    "keyword",
    /\b(?:import|from|export|default|function|return|const|let|var|new|class|extends|implements|interface|type|public|async|await|if|else|for|while|true|false|null|undefined|void)\b/y,
  ],
  ["number", /\b\d+(?:\.\d+)?\b/y],
  // The apostrophe in a word such as "don't" starts no string.
  ["text", /[A-Za-z_$][\w$]*(?:'(?:s|t|re|ll|ve|m|d)\b(?!'))?|\s+/y],
  ["punct", /[{}()[\].,:;=<>/&|?!+\-*@%]+/y],
];

export function tokenize(code: string): Token[] {
  const out: Token[] = [];
  let i = 0;

  const push = (type: TokenType, value: string) => {
    const last = out[out.length - 1];
    if (last && last.type === type) last.value += value;
    else out.push({ type, value });
  };

  while (i < code.length) {
    let matched = false;
    for (const [type, re] of RULES) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (m && m.index === i && m[0].length > 0) {
        push(type, m[0]);
        i += m[0].length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      push("text", code[i]);
      i += 1;
    }
  }

  return out;
}
