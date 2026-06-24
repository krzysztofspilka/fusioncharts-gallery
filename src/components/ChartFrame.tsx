"use client";

/**
 * The interactive demo card. Three views via a segmented control:
 *   - Preview  — the live chart
 *   - Code     — the chart in React / TypeScript / Angular / plain HTML (sub-tabs)
 *   - Install  — install line for npm / pnpm / yarn / CDN (sub-tabs)
 * Plus Shuffle (reseed the data), copy-link, fullscreen, an accessible
 * data-summary table and CodePen / docs links. All panels stay mounted and are
 * toggled with `hidden`, so switching never reloads the chart.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiUrl, DOCS_URL, getChart } from "@/lib/catalog";
import { dataSummary } from "@/lib/chart-build";
import { codeSnippet, installGuide, openInCodePen, type Framework, type PkgManager } from "@/lib/chart-export";
import { cn } from "@/lib/cn";
import { useTheme } from "@/components/theme";
import { CodeBlock } from "@/components/CodeBlock";
import { FusionChart } from "@/components/FusionChart";
import {
  CheckIcon,
  CloseIcon,
  CodeIcon,
  CopyIcon,
  ExpandIcon,
  ExternalIcon,
  EyeIcon,
  ShuffleIcon,
  TerminalIcon,
} from "@/components/Icon";

type Tab = "preview" | "code" | "install";

const FRAMEWORKS: { id: Framework; label: string }[] = [
  { id: "react", label: "React" },
  { id: "typescript", label: "TypeScript" },
  { id: "angular", label: "Angular" },
  { id: "html", label: "HTML" },
];

const PKGS: PkgManager[] = ["npm", "pnpm", "yarn", "cdn"];

/** Compact widgets (gauges, bullet, sparklines) get a centered, height-capped
 *  footprint inside the preview stage so they don't stretch the full 16:9 box. */
const GAUGE_BOX: Record<string, string> = {
  angulargauge: "h-full max-h-[360px] w-full max-w-2xl",
  hlineargauge: "h-full max-h-[210px] w-full max-w-3xl",
  thermometer: "h-full max-h-[380px] w-full max-w-[240px]",
  hbullet: "h-full max-h-[200px] w-full max-w-3xl",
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
  const [seed, setSeed] = useState(0); // 0 = canonical data; bumped by "Shuffle"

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

  if (!meta) return null;
  const table = dataSummary(slug, seed);
  const codePenable = meta.type !== "timeseries";
  // Gauge widgets shouldn't stretch to the full 16:9 stage — give each a
  // sensibly proportioned, centered box so it reads as a gauge.
  const gaugeBox = GAUGE_BOX[meta.type];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinked(true);
      setTimeout(() => setLinked(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <section
      className={cn(
        full
          ? "fixed inset-0 z-50 flex flex-col bg-surface"
          : "flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-raised)]",
      )}
    >
      {/* toolbar */}
      <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2.5">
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
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
          >
            <ShuffleIcon size={14} /> Shuffle
          </button>
          <IconButton onClick={copyLink} label={linked ? "Link copied" : "Copy link to this demo"}>
            {linked ? <CheckIcon size={16} className="text-accent" /> : <LinkGlyph />}
          </IconButton>
          <IconButton onClick={() => setFull((f) => !f)} label={full ? "Exit fullscreen" : "Fullscreen"}>
            {full ? <CloseIcon size={16} /> : <ExpandIcon size={16} />}
          </IconButton>
        </div>
      </div>

      {/* stage */}
      <div className={cn("relative w-full", full ? "flex-1" : "aspect-[16/10] sm:aspect-[16/9]")}>
        <div
          role="img"
          aria-label={`${meta.title} — interactive ${meta.type} chart`}
          hidden={tab !== "preview"}
          className="absolute inset-0 p-5 sm:p-8"
        >
          {/* Mount the chart only while the preview is visible. FusionCharts lays out
              against its container size, so updating it (e.g. Shuffle) while this panel
              is display:none renders a broken 0-width chart that stays broken on return.
              Mounting on demand keeps it correct and is instant (render packs are cached). */}
          {tab === "preview" &&
            (gaugeBox ? (
              <div className="flex h-full w-full items-center justify-center">
                <div className={gaugeBox}>
                  <FusionChart slug={slug} seed={seed} />
                </div>
              </div>
            ) : (
              <FusionChart slug={slug} seed={seed} />
            ))}
        </div>
        <div hidden={tab !== "code"} className="absolute inset-0 bg-surface2">
          <CodePanel slug={slug} mode={mode} seed={seed} />
        </div>
        <div hidden={tab !== "install"} className="absolute inset-0 bg-surface2">
          <InstallPanel slug={slug} />
        </div>
      </div>

      {/* footer */}
      {!full && (
        <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          {table ? <DataSummary table={table} /> : <span />}

          <div className="flex shrink-0 items-center gap-2">
            {codePenable && (
              <button
                type="button"
                onClick={() => openInCodePen(slug, mode)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
              >
                <ExternalIcon size={14} /> CodePen
              </button>
            )}
            <a
              href={apiUrl(meta)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
            >
              API reference <ExternalIcon size={14} />
            </a>
            <a
              href={DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink sm:inline-flex"
            >
              Docs <ExternalIcon size={14} />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}

function CodePanel({ slug, mode, seed }: { slug: string; mode: "dark" | "light"; seed: number }) {
  const [fw, setFw] = useState<Framework>("react");
  const code = useMemo(() => codeSnippet(slug, mode, fw, seed), [slug, mode, fw, seed]);
  return (
    <Snippet
      code={code}
      tabs={
        <SubTabs>
          {FRAMEWORKS.map((f) => (
            <SubTab key={f.id} active={fw === f.id} onClick={() => setFw(f.id)}>
              {f.label}
            </SubTab>
          ))}
        </SubTabs>
      }
    />
  );
}

function InstallPanel({ slug }: { slug: string }) {
  const [pm, setPm] = useState<PkgManager>("npm");
  const code = useMemo(() => installGuide(slug, pm), [slug, pm]);
  return (
    <Snippet
      code={code}
      tabs={
        <SubTabs>
          {PKGS.map((p) => (
            <SubTab key={p} active={pm === p} onClick={() => setPm(p)}>
              {p === "cdn" ? "CDN" : p}
            </SubTab>
          ))}
        </SubTabs>
      }
    />
  );
}

function Snippet({ code, tabs, note }: { code: string; tabs: React.ReactNode; note?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  }
  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        {tabs}
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
          aria-label={copied ? "Copied" : "Copy"}
        >
          {copied ? <CheckIcon size={14} className="text-accent" /> : <CopyIcon size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="min-h-0 flex-1 overflow-auto p-4 text-[12.5px] leading-[1.55]">
        <CodeBlock code={code} />
      </pre>
      {note && <p className="border-t border-line px-4 py-2.5 text-xs text-dim">{note}</p>}
    </div>
  );
}

function SubTabs({ children }: { children: React.ReactNode }) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1">
      {children}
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

function DataSummary({ table }: { table: NonNullable<ReturnType<typeof dataSummary>> }) {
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
              {table.head.map((h) => (
                <th key={h} className="border-b border-line px-2.5 py-1.5 font-medium">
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

function TabButton({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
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

function LinkGlyph() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 15l6-6M10.5 6.5l1-1a4 4 0 0 1 6 6l-1 1M13.5 17.5l-1 1a4 4 0 0 1-6-6l1-1" />
    </svg>
  );
}
