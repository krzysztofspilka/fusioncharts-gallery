"use client";

import { copyText } from "@/lib/clipboard";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiUrl, getChart } from "@/lib/catalog";
import { dataSummary, type DataTable } from "@/lib/builders";
import { chartSource, codeFiles, installSteps, openInCodePen, type Framework, type PkgManager } from "@/lib/chart-export";
import { cn } from "@/lib/cn";
import { DOCS_URL } from "@/lib/site";
import { useTheme } from "@/components/theme";
import { Snippet } from "@/components/Snippet";
import { FusionChart } from "@/components/FusionChart";
import { CheckIcon, CloseIcon, CodeIcon, ExpandIcon, ExternalIcon, EyeIcon, LinkIcon, ShuffleIcon, TerminalIcon } from "@/components/Icon";

type Tab = "preview" | "code" | "install";

const FRAMEWORKS: { id: Framework; label: string }[] = [
  { id: "react", label: "React" },
  { id: "typescript", label: "TypeScript" },
  { id: "angular", label: "Angular" },
  { id: "javascript", label: "JavaScript" },
  { id: "html", label: "HTML" },
];

const PKGS: { id: PkgManager; label: string }[] = [
  { id: "npm", label: "npm" },
  { id: "pnpm", label: "pnpm" },
  { id: "yarn", label: "yarn" },
  { id: "cdn", label: "CDN" },
];

const COMPACT_FRAME: Record<string, string> = {
  angulargauge: "h-full max-h-[360px] w-full max-w-2xl",
  hlineargauge: "h-full max-h-[210px] w-full max-w-3xl",
  thermometer: "h-full max-h-[380px] w-full max-w-[240px]",
  hbullet: "h-full max-h-[200px] w-full max-w-3xl",
  vbullet: "h-full max-h-[380px] w-full max-w-[220px]",
  hled: "h-full max-h-[180px] w-full max-w-3xl",
  vled: "h-full max-h-[380px] w-full max-w-[220px]",
  bulb: "h-full max-h-[300px] w-full max-w-[300px]",
  cylinder: "h-full max-h-[380px] w-full max-w-[260px]",
  radialbar: "h-full max-h-[440px] w-full max-w-2xl",
  sparkline: "h-full max-h-[200px] w-full max-w-3xl",
  sparkcolumn: "h-full max-h-[200px] w-full max-w-3xl",
  sparkwinloss: "h-full max-h-[180px] w-full max-w-3xl",
};

export function ChartFrame({ slug }: { slug: string }) {
  const { mode } = useTheme();
  const meta = getChart(slug);
  const [tab, setTab] = useState<Tab>("preview");
  const [full, setFull] = useState(false);
  const [linked, setLinked] = useState(false);
  const [seed, setSeed] = useState(0);

  const exit = useCallback(() => setFull(false), []);

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && exit();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [full, exit]);

  const table = useMemo(() => dataSummary(slug, seed), [slug, seed]);

  if (!meta) return null;
  const frame = COMPACT_FRAME[meta.type];

  async function copyLink() {
    if (await copyText(window.location.href)) {
      setLinked(true);
      setTimeout(() => setLinked(false), 1600);
    }
  }

  function codePen() {
    const src = chartSource(slug, mode, seed);
    if (src) openInCodePen(src);
  }

  return (
    <section
      className={cn(
        full
          ? "fixed inset-0 z-50 flex flex-col bg-surface"
          : "flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-raised)]",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-3 py-2.5">
        <a
          href={apiUrl(meta)}
          target="_blank"
          rel="noopener noreferrer"
          title={`${meta.title} — open documentation`}
          className="group inline-flex items-center gap-2 pl-1 text-sm font-medium text-muted transition hover:text-ink"
        >
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
          {meta.title}
          <ExternalIcon size={13} className="opacity-0 transition group-hover:opacity-100" />
        </a>

        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="Chart view" className="flex rounded-lg border border-line bg-surface2 p-0.5">
            <TabButton active={tab === "preview"} onClick={() => setTab("preview")} label="Preview">
              <EyeIcon size={15} /> <span className="hidden sm:inline">Preview</span>
            </TabButton>
            <TabButton active={tab === "code"} onClick={() => setTab("code")} label="Code">
              <CodeIcon size={15} /> <span className="hidden sm:inline">Code</span>
            </TabButton>
            <TabButton active={tab === "install"} onClick={() => setTab("install")} label="Install">
              <TerminalIcon size={15} /> <span className="hidden sm:inline">Install</span>
            </TabButton>
          </div>

          <button
            type="button"
            onClick={() => setSeed((n) => n + 1)}
            title="Generate a new sample dataset"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
          >
            <ShuffleIcon size={14} /> Shuffle
          </button>
          <IconButton onClick={copyLink} label={linked ? "Link copied" : "Copy link to this chart"}>
            {linked ? <CheckIcon size={16} className="text-accent" /> : <LinkIcon size={16} />}
          </IconButton>
          <IconButton onClick={() => setFull((f) => !f)} label={full ? "Exit fullscreen" : "Fullscreen"}>
            {full ? <CloseIcon size={16} /> : <ExpandIcon size={16} />}
          </IconButton>
        </div>
      </div>

      <div className={cn("relative w-full", full ? "flex-1" : "aspect-[16/10] sm:aspect-[16/9]")}>
        <div role="img" aria-label={`${meta.title}, interactive ${meta.type} chart`} hidden={tab !== "preview"} className="absolute inset-0 p-5 sm:p-8">
          {tab === "preview" &&
            (frame ? (
              <div className="flex h-full w-full items-center justify-center">
                <div className={cn("relative", frame)}>
                  <FusionChart slug={slug} seed={seed} />
                </div>
              </div>
            ) : (
              <FusionChart slug={slug} seed={seed} />
            ))}
        </div>
        <div hidden={tab !== "code"} className="absolute inset-0 bg-surface2">
          {tab === "code" && <CodePanel slug={slug} mode={mode} seed={seed} />}
        </div>
        <div hidden={tab !== "install"} className="absolute inset-0 bg-surface2">
          {tab === "install" && <InstallPanel slug={slug} mode={mode} />}
        </div>
      </div>

      {!full && (
        <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          {table ? <DataSummary table={table} /> : <span />}
          <div className="flex shrink-0 items-center gap-2">
            <FooterButton onClick={codePen}>
              <ExternalIcon size={14} /> CodePen
            </FooterButton>
            <FooterLink href={apiUrl(meta)}>
              API reference <ExternalIcon size={14} />
            </FooterLink>
            <FooterLink href={DOCS_URL} className="hidden sm:inline-flex">
              Docs <ExternalIcon size={14} />
            </FooterLink>
          </div>
        </div>
      )}
    </section>
  );
}

function CodePanel({ slug, mode, seed }: { slug: string; mode: "dark" | "light"; seed: number }) {
  const [fw, setFw] = useState<Framework>("react");
  const files = useMemo(() => codeFiles(slug, mode, fw, seed), [slug, mode, fw, seed]);
  return (
    <Panel
      tabs={FRAMEWORKS.map((f) => (
        <SubTab key={f.id} active={fw === f.id} onClick={() => setFw(f.id)}>
          {f.label}
        </SubTab>
      ))}
    >
      {files.map((file) => (
        <Snippet key={file.name} label={file.name} code={file.code} />
      ))}
    </Panel>
  );
}

function InstallPanel({ slug, mode }: { slug: string; mode: "dark" | "light" }) {
  const [pm, setPm] = useState<PkgManager>("npm");
  const steps = useMemo(() => installSteps(slug, pm, mode), [slug, pm, mode]);
  return (
    <Panel
      tabs={PKGS.map((p) => (
        <SubTab key={p.id} active={pm === p.id} onClick={() => setPm(p.id)}>
          {p.label}
        </SubTab>
      ))}
    >
      {steps.map((step, i) => (
        <Snippet key={step.title} label={`${i + 1}. ${step.title}`} code={step.code} />
      ))}
    </Panel>
  );
}

function Panel({ tabs, children }: { tabs: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex h-full w-full flex-col">
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-line px-3 py-2">
        {tabs}
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-auto p-4">{children}</div>
    </div>
  );
}

function SubTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "rounded-md px-2.5 py-1 text-xs font-medium transition",
        active ? "bg-surface text-ink shadow-[var(--shadow-raised)]" : "text-muted hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function DataSummary({ table }: { table: DataTable }) {
  return (
    <details className="group min-w-0 text-sm">
      <summary className="inline-flex cursor-pointer select-none items-center gap-1.5 text-muted transition hover:text-ink">
        <span className="text-dim transition group-open:rotate-90">›</span>
        Data summary
      </summary>
      <div className="mt-3 max-h-64 overflow-auto">
        <table className="w-full border-collapse text-left text-xs">
          <caption className="sr-only">{table.caption}</caption>
          <thead>
            <tr className="text-dim">
              {table.head.map((h, i) => (
                <th key={`${h}-${i}`} className="border-b border-line px-2.5 py-1.5 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-muted">
            {table.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j} className="border-b border-line/60 px-2.5 py-1.5 tabular-nums">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function TabButton({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition sm:px-3",
        active ? "bg-surface text-ink shadow-[var(--shadow-raised)]" : "text-muted hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function IconButton({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition hover:border-line-strong hover:text-ink"
    >
      {children}
    </button>
  );
}

const footerControl =
  "inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink";

function FooterButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={footerControl}>
      {children}
    </button>
  );
}

function FooterLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(footerControl, className)}>
      {children}
    </a>
  );
}
