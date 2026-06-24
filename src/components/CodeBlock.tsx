/**
 * Renders a code string with syntax colours, using the dependency-free tokenizer
 * in src/lib/highlight.ts. Plain text (identifiers, whitespace) inherits the
 * code colour; only comment/string/tag/keyword/number/punct get a token class.
 */
import { tokenize, type TokenType } from "@/lib/highlight";

const TOKEN_CLASS: Partial<Record<TokenType, string>> = {
  comment: "tok-comment",
  string: "tok-string",
  tag: "tok-tag",
  keyword: "tok-keyword",
  number: "tok-number",
  punct: "tok-punct",
};

export function CodeBlock({ code }: { code: string }) {
  const tokens = tokenize(code);
  return (
    <code className="font-mono whitespace-pre text-ink">
      {tokens.map((t, i) => {
        const cls = TOKEN_CLASS[t.type];
        return cls ? (
          <span key={i} className={cls}>
            {t.value}
          </span>
        ) : (
          <span key={i}>{t.value}</span>
        );
      })}
    </code>
  );
}
