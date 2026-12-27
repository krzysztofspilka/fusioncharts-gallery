import { arrowKeys } from "@/lib/arrow-keys";
import { copyText } from "@/lib/clipboard";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { EXPORT_FRAMEWORKS, exportFiles, type ExportFramework, type ExportInput } from "@/lib/builder/theme";
import { cn } from "@/lib/cn";
import { keepTabInside, lockScroll } from "@/lib/modal";
import { CodeBlock } from "@/components/CodeBlock";
import { NextNote } from "@/components/NextNote";
import { CheckIcon, CloseIcon, CopyIcon, DownloadIcon } from "@/components/Icon";

const FRAMEWORK_IDS = EXPORT_FRAMEWORKS.map((f) => f.id);

/**
 * The theme's code, in a drawer from the right. A native modal dialog: the focus moves into it and stays there, Escape
 * closes it, and the focus goes back to the button that opened it. `onClose` runs once it has closed, by any route.
 */
export function CodeDrawer({ input, onClose }: { input: ExportInput; onClose: () => void }) {
  const [fw, setFw] = useState<ExportFramework>("react");
  const [copied, setCopied] = useState<string | null>(null);
  const files = useMemo(() => exportFiles(fw, input), [fw, input]);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const id = useId();

  useEffect(() => {
    const drawer = dialog.current;
    if (drawer && !drawer.open) drawer.showModal();
    return lockScroll();
  }, []);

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
    <dialog
      ref={dialog}
      aria-label="Get the code"
      onClose={onClose}
      // A press on the backdrop, outside the drawer, closes it.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      // Tab goes round inside the drawer, not on to the browser's own controls.
      onKeyDown={(e) => keepTabInside(e, e.currentTarget)}
      className="my-0 ml-auto mr-0 h-full max-h-none w-full max-w-2xl overflow-hidden border-l border-line bg-surface p-0 text-ink shadow-[var(--shadow-raised)] backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      {/* The column is a box inside the dialog: a dialog that sets its own display would show while closed. */}
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Get the code</h2>
            <p className="mt-0.5 text-sm text-muted">Your theme as a reusable file, plus a chart that uses it.</p>
          </div>
          <button type="button" onClick={close} aria-label="Close" className="grid size-11 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-ink">
            <CloseIcon size={20} />
          </button>
        </div>
        <div
          role="tablist"
          aria-label="Framework"
          onKeyDown={arrowKeys({ kind: "tabs", ids: FRAMEWORK_IDS, chosen: fw, choose: setFw })}
          className="flex flex-wrap gap-1 border-b border-line px-4 py-2"
        >
          {EXPORT_FRAMEWORKS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              id={`${id}-tab-${f.id}`}
              aria-selected={fw === f.id}
              aria-controls={`${id}-panel`}
              tabIndex={fw === f.id ? 0 : -1}
              onClick={() => setFw(f.id)}
              className={cn("rounded-md px-3 py-1.5 text-note font-medium transition", fw === f.id ? "bg-surface2 text-ink" : "text-muted hover:text-ink")}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${fw}`} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {files.map((f) => (
            <figure key={f.name} className="overflow-hidden rounded-lg border border-line">
              <figcaption className="flex items-center justify-between gap-2 border-b border-line bg-surface2 px-3 py-1.5">
                <span className="select-none font-mono text-note text-muted">{f.name}</span>
                <span className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => download(f.name, f.code)}
                    aria-label={`Download ${f.name}`}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-note text-muted transition hover:bg-surface hover:text-ink"
                  >
                    <DownloadIcon size={13} /> Download
                  </button>
                  <button
                    type="button"
                    onClick={() => copy(f.code, f.name)}
                    aria-label={`Copy ${f.name}`}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-note text-muted transition hover:bg-surface hover:text-ink"
                  >
                    {copied === f.name ? <CheckIcon size={13} className="text-accent" /> : <CopyIcon size={13} />}
                    {copied === f.name ? "Copied" : "Copy"}
                  </button>
                </span>
              </figcaption>
              <pre className="max-h-[420px] overflow-auto p-3 text-note leading-[1.55]">
                <CodeBlock code={f.code} file={f.name} />
              </pre>
            </figure>
          ))}
          {(fw === "react" || fw === "typescript") && <NextNote />}
        </div>
      </div>
    </dialog>
  );
}
