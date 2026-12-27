import { useMemo } from "react";
import { langOf, tokenize } from "@/lib/highlight";

/** Code in colors. The language comes from the `file` it is in, or from the code itself. */
export function CodeBlock({ code, file = "" }: { code: string; file?: string }) {
  const tokens = useMemo(() => tokenize(code, langOf(file, code)), [code, file]);
  return (
    <code className="font-mono whitespace-pre text-ink">
      {tokens.map(({ type, value }, i) => (
        <span key={i} className={type === "text" ? undefined : `tok-${type}`}>
          {value}
        </span>
      ))}
    </code>
  );
}
