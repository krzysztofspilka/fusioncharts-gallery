import { useEffect, useMemo, useState, type ReactNode } from "react";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { useCodeFramework } from "@/lib/code-framework";
import { FRAMEWORKS, type CodeFile, type Framework, type InstallStep, type PkgManager } from "@/lib/chart-export";
import type { ChartMode } from "@/lib/skins";
import { Snippet } from "@/components/Snippet";
import { ChartThemePicker, type ChartTheme } from "@/components/charts/ChartTheme";
import { CheckIcon, CloseIcon, CodeIcon, ExpandIcon, EyeIcon, LinkIcon, TerminalIcon } from "@/components/Icon";

/**
 * The parts of a chart card that chart pages, map examples and the Map explorer share: the toolbar with the Preview,
 * Code and Install tabs, the chart theme menu, share and fullscreen, and the panels behind the Code and Install tabs.
 */

export type FrameTab = "preview" | "code" | "install";

const PKGS: { id: PkgManager; label: string }[] = [
  { id: "npm", label: "npm" },
  { id: "pnpm", label: "pnpm" },
  { id: "yarn", label: "yarn" },
  { id: "cdn", label: "CDN" },
];

/** While a card fills the screen, Escape leaves fullscreen and the page under it doesn't scroll. */
export function useFullscreen(full: boolean, exit: () => void) {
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
}

/**
 * The card's toolbar. The page heading names the chart, so the card starts with its controls; the chart theme menu,
 * share and fullscreen sit apart on the right. A card with live behaviour puts its own controls in the slot between.
 */
export function FrameToolbar({
  label,
  tab,
  onTab,
  title,
  full,
  onFull,
  theme,
  liveSlot = false,
}: {
  /** The name of the tab list, such as "Chart view". */
  label: string;
  tab: FrameTab;
  onTab: (tab: FrameTab) => void;
  /** Shown in fullscreen, which covers the page heading. */
  title: string;
  full: boolean;
  onFull: () => void;
  theme: { choice: ChartTheme; mode: ChartMode; choose: (next: ChartTheme) => void };
  liveSlot?: boolean;
}) {
  const [linked, setLinked] = useState(false);
  async function copyLink() {
    if (await copyText(window.location.href)) {
      setLinked(true);
      setTimeout(() => setLinked(false), 1600);
    }
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5">
      <div role="tablist" aria-label={label} className="flex shrink-0 rounded-lg border border-line bg-surface2 p-0.5">
        <TabButton active={tab === "preview"} onClick={() => onTab("preview")} label="Preview">
          <EyeIcon size={15} /> <span className="hidden sm:inline">Preview</span>
        </TabButton>
        <TabButton active={tab === "code"} onClick={() => onTab("code")} label="Code">
          <CodeIcon size={15} /> <span className="hidden sm:inline">Code</span>
        </TabButton>
        <TabButton active={tab === "install"} onClick={() => onTab("install")} label="Install">
          <TerminalIcon size={15} /> <span className="hidden sm:inline">Install</span>
        </TabButton>
      </div>

      {/*
       * A chart with live behaviour puts its controls here (Spin, Play, a menu, or what to drag and Reset), clear of its
       * caption: beside the tabs, or on a phone in a row of their own under them, so the tabs and the buttons on the
       * right keep their row.
       */}
      {liveSlot && <div data-live-controls className="order-last flex basis-full flex-wrap items-center gap-2 empty:hidden sm:order-none sm:min-w-0 sm:flex-1 sm:basis-0" />}

      <div className="flex min-w-0 items-center gap-2">
        {full && <span className="hidden truncate pr-1 text-sm font-medium text-muted sm:block">{title}</span>}
        <ChartThemePicker choice={theme.choice} mode={theme.mode} onChange={theme.choose} />
        <IconButton onClick={copyLink} label={linked ? "Link copied" : "Copy link to this chart"}>
          {linked ? <CheckIcon size={16} className="text-accent" /> : <LinkIcon size={16} />}
        </IconButton>
        <IconButton onClick={onFull} label={full ? "Exit fullscreen" : "Fullscreen"}>
          {full ? <CloseIcon size={16} /> : <ExpandIcon size={16} />}
        </IconButton>
      </div>
    </div>
  );
}

/** The frameworks on the Code tab. The AI prompt sits on the Install tab instead, beside the package managers. */
const CODE_FRAMEWORKS = FRAMEWORKS.filter((f) => f.id !== "prompt");

/** The code behind the Code tab, in each framework. `files` gives a framework's files, or none while they aren't ready. */
export function CodePanel({ files }: { files: (framework: Framework) => CodeFile[] }) {
  const [picked, setFw] = useCodeFramework();
  const fw = picked === "prompt" ? "react" : picked;
  const shown = useMemo(() => files(fw), [files, fw]);
  return (
    <Panel
      tabs={CODE_FRAMEWORKS.map((f) => (
        <SubTab key={f.id} active={fw === f.id} onClick={() => setFw(f.id)}>
          {f.label}
        </SubTab>
      ))}
    >
      {shown.map((file) => (
        <Snippet key={file.name} label={file.name} code={file.code} fill={shown.length === 1} />
      ))}
    </Panel>
  );
}

/**
 * The install steps behind the Install tab, for each package manager and the CDN, and the AI prompt last: a prompt that
 * asks an assistant to build the same chart is another way to install it.
 */
export function InstallPanel({ steps, prompt }: { steps: (pm: PkgManager) => InstallStep[]; prompt?: () => CodeFile[] }) {
  const [pick, setPick] = useState<PkgManager | "prompt">("npm");
  const files = useMemo(() => (pick === "prompt" ? (prompt?.() ?? []) : []), [pick, prompt]);
  const shown = useMemo(() => (pick === "prompt" ? [] : steps(pick)), [steps, pick]);
  return (
    <Panel
      tabs={
        <>
          {PKGS.map((p) => (
            <SubTab key={p.id} active={pick === p.id} onClick={() => setPick(p.id)}>
              {p.label}
            </SubTab>
          ))}
          {prompt && (
            <SubTab active={pick === "prompt"} onClick={() => setPick("prompt")}>
              AI prompt
            </SubTab>
          )}
        </>
      }
    >
      {pick === "prompt"
        ? files.map((file) => <Snippet key={file.name} label={file.name} code={file.code} fill={files.length === 1} />)
        : shown.map((step, i) => <Snippet key={step.title} label={`${i + 1}. ${step.title}`} code={step.code} />)}
    </Panel>
  );
}

function Panel({ tabs, children }: { tabs: ReactNode; children: ReactNode }) {
  return (
    <div className="flex h-full w-full flex-col">
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-line px-3 py-2">
        {tabs}
      </div>
      {/* A column, so a single code file can stretch to the panel's full height; several stack and the panel scrolls. */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-4">{children}</div>
    </div>
  );
}

function SubTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn("rounded-md px-2.5 py-1 text-xs font-medium transition", active ? "bg-surface text-ink shadow-[var(--shadow-raised)]" : "text-muted hover:text-ink")}
    >
      {children}
    </button>
  );
}

function TabButton({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: ReactNode }) {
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

function IconButton({ onClick, label, children }: { onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-8 w-8 place-items-center rounded-lg border border-control-line bg-control text-muted transition hover:border-muted hover:bg-control-hover hover:text-ink"
    >
      {children}
    </button>
  );
}
