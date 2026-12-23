import { useState } from "react";
import { copyText } from "@/lib/clipboard";
import { CodeBlock } from "@/components/CodeBlock";
import { CheckIcon, CopyIcon } from "@/components/Icon";

/** A titled code block with a copy button. `fill` makes it take all the height its container gives it, as one file in a panel does. */
export function Snippet({ label, code, compact = false, fill = false }: { label: string; code: string; compact?: boolean; fill?: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    if (await copyText(code)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  }
  return (
    <figure className={fill ? "flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-surface" : "shrink-0 overflow-hidden rounded-xl border border-line bg-surface"}>
      <figcaption className="flex select-none items-center justify-between gap-2 border-b border-line px-3 py-1.5">
        <span className="truncate font-mono text-xs text-muted">{label}</span>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? `Copied ${label}` : `Copy ${label}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted transition hover:bg-surface2 hover:text-ink"
        >
          {copied ? <CheckIcon size={14} className="text-accent" /> : <CopyIcon size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      <pre
        tabIndex={0}
        aria-label={label}
        className={fill ? "min-h-0 flex-1 overflow-auto p-3.5 text-[12.5px] leading-[1.55]" : compact ? "max-h-80 overflow-auto p-3 text-[12px] leading-[1.55]" : "max-h-[28rem] overflow-auto p-3.5 text-[12.5px] leading-[1.55]"}
      >
        <CodeBlock code={code} />
      </pre>
    </figure>
  );
}
