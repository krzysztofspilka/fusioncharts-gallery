"use client";

import { copyText } from "@/lib/clipboard";
import { useEffect, useMemo, useState } from "react";
import { exportFiles, type ExportFramework, type ExportInput } from "@/lib/builder/theme";
import { cn } from "@/lib/cn";
import { CodeBlock } from "@/components/CodeBlock";
import { NextNote } from "@/components/NextNote";
import { CheckIcon, CloseIcon, CopyIcon, DownloadIcon } from "@/components/Icon";

const FRAMEWORKS: { id: ExportFramework; label: string }[] = [
  { id: "react", label: "React" },
  { id: "typescript", label: "TypeScript" },
  { id: "angular", label: "Angular" },
  { id: "javascript", label: "JavaScript" },
  { id: "html", label: "HTML" },
];

export function CodeDrawer({ input, onClose }: { input: ExportInput; onClose: () => void }) {
  const [fw, setFw] = useState<ExportFramework>("react");
  const [copied, setCopied] = useState<string | null>(null);
  const files = useMemo(() => exportFiles(fw, input), [fw, input]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  async function copy(text: string, key: string) {
    if (await copyText(text)) {
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    }
  }

  function download(name: string, code: string) {
    const url = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Get the code" className="relative flex h-full w-full max-w-2xl flex-col border-l border-line bg-surface shadow-[var(--shadow-raised)]">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Get the code</h2>
            <p className="mt-0.5 text-sm text-muted">Your theme as a reusable file, plus a chart that uses it.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-ink">
            <CloseIcon size={16} />
          </button>
        </div>
        <div role="tablist" aria-label="Framework" className="flex flex-wrap gap-1 border-b border-line px-4 py-2">
          {FRAMEWORKS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={fw === f.id}
              onClick={() => setFw(f.id)}
              className={cn("rounded-md px-3 py-1.5 text-xs font-medium transition", fw === f.id ? "bg-surface2 text-ink" : "text-muted hover:text-ink")}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {files.map((f) => (
            <figure key={f.name} className="overflow-hidden rounded-lg border border-line">
              <figcaption className="flex items-center justify-between gap-2 border-b border-line bg-surface2 px-3 py-1.5">
                <span className="select-none font-mono text-xs text-muted">{f.name}</span>
                <span className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => download(f.name, f.code)}
                    aria-label={`Download ${f.name}`}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted transition hover:bg-surface hover:text-ink"
                  >
                    <DownloadIcon size={13} /> Download
                  </button>
                  <button
                    type="button"
                    onClick={() => copy(f.code, f.name)}
                    aria-label={`Copy ${f.name}`}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted transition hover:bg-surface hover:text-ink"
                  >
                    {copied === f.name ? <CheckIcon size={13} className="text-accent" /> : <CopyIcon size={13} />}
                    {copied === f.name ? "Copied" : "Copy"}
                  </button>
                </span>
              </figcaption>
              <pre className="max-h-[420px] overflow-auto p-3 text-[12px] leading-[1.55]">
                <CodeBlock code={f.code} />
              </pre>
            </figure>
          ))}
          {(fw === "react" || fw === "typescript") && <NextNote />}
        </div>
      </div>
    </div>
  );
}
