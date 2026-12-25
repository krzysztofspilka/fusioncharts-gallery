import { useEffect, useId, useMemo, useState, type ReactNode, type RefObject } from "react";
import { arrowKeys } from "@/lib/arrow-keys";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { useCodeFramework } from "@/lib/code-framework";
import { inertOthers, keepTabInside, lockScroll } from "@/lib/modal";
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

const FRAME_TABS: readonly FrameTab[] = ["preview", "code", "install"];

/** The ids that tie a card's tabs to their panels. `card` is the card's own id, from `useId`. */
const frameTabId = (card: string, tab: FrameTab) => `${card}-tab-${tab}`;
export const framePanelId = (card: string, tab: FrameTab) => `${card}-panel-${tab}`;

/** What makes an element the panel of one of the card's tabs: its id, its role and the tab that names it. */
export const framePanel = (card: string, tab: FrameTab) => ({ id: framePanelId(card, tab), role: "tabpanel", "aria-labelledby": frameTabId(card, tab) }) as const;

const PKGS: { id: PkgManager | "prompt"; label: string }[] = [
  { id: "npm", label: "npm" },
  { id: "pnpm", label: "pnpm" },
  { id: "yarn", label: "yarn" },
  { id: "cdn", label: "CDN" },
];

/** The Install tab's last tab, on cards that have a prompt. */
const AI_PROMPT = { id: "prompt" as const, label: "AI prompt" };

/**
 * While a card fills the screen it is the whole page to the reader: the rest of the page is inert, Tab stays inside the
 * card, the page under it doesn't scroll and Escape leaves fullscreen. Leaving puts the focus back on the button that
 * opened it. `card` is the element that fills the screen. It keeps its place in the page, so its chart is not drawn again.
 */
export function useFullscreen(full: boolean, exit: () => void, card: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = card.current;
    if (!full || !el) return;
    const toggle = el.querySelector<HTMLElement>("[data-fullscreen-toggle]");
    const inerted = inertOthers([el]);
    const unlock = lockScroll();
    if (!el.contains(document.activeElement)) toggle?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // An overlay open over the card, such as the command menu or the shortcuts sheet, takes this Escape itself.
      const overlay = document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]');
      if (!overlay || el.contains(overlay)) exit();
    };
    const onTab = (e: KeyboardEvent) => keepTabInside(e, el);
    document.addEventListener("keydown", onKey);
    el.addEventListener("keydown", onTab);
    return () => {
      document.removeEventListener("keydown", onKey);
      el.removeEventListener("keydown", onTab);
      for (const other of inerted) other.inert = false;
      unlock();
      const active = document.activeElement;
      if (!active || active === document.body || el.contains(active)) toggle?.focus({ preventScroll: true });
    };
  }, [full, exit, card]);
}

/**
 * The card's toolbar. The page heading names the chart, so the card starts with its controls; the chart theme menu,
 * share and fullscreen sit apart on the right. A card with live behaviour puts its own controls in the slot between.
 */
export function FrameToolbar({
  id,
  label,
  tab,
  onTab,
  title,
  full,
  onFull,
  theme,
  liveSlot = false,
}: {
  /** The card's id, which its panels share through `framePanel`. */
  id: string;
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
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={arrowKeys({ kind: "tabs", ids: FRAME_TABS, chosen: tab, choose: onTab })}
        className="flex shrink-0 rounded-lg border border-line bg-surface2 p-0.5"
      >
        <TabButton id={frameTabId(id, "preview")} controls={framePanelId(id, "preview")} active={tab === "preview"} onClick={() => onTab("preview")} label="Preview">
          <EyeIcon size={15} /> <span className="hidden sm:inline">Preview</span>
        </TabButton>
        <TabButton id={frameTabId(id, "code")} controls={framePanelId(id, "code")} active={tab === "code"} onClick={() => onTab("code")} label="Code">
          <CodeIcon size={15} /> <span className="hidden sm:inline">Code</span>
        </TabButton>
        <TabButton id={frameTabId(id, "install")} controls={framePanelId(id, "install")} active={tab === "install"} onClick={() => onTab("install")} label="Install">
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
        <IconButton onClick={onFull} label={full ? "Exit fullscreen" : "Fullscreen"} fullscreen>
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
    <Panel label="Framework" tabs={CODE_FRAMEWORKS} chosen={fw} onChoose={setFw}>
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
  const tabs = useMemo(() => (prompt ? [...PKGS, AI_PROMPT] : PKGS), [prompt]);
  return (
    <Panel label="Package manager" tabs={tabs} chosen={pick} onChoose={setPick}>
      {pick === "prompt"
        ? files.map((file) => <Snippet key={file.name} label={file.name} code={file.code} fill={files.length === 1} />)
        : shown.map((step, i) => <Snippet key={step.title} label={`${i + 1}. ${step.title}`} code={step.code} />)}
    </Panel>
  );
}

/**
 * A row of tabs over the one panel they share, whose content follows the tab chosen: the frameworks of the Code tab, or
 * the package managers of Install. The arrow keys move along the row, and the tab chosen is its only Tab stop.
 */
function Panel<T extends string>({
  label,
  tabs,
  chosen,
  onChoose,
  children,
}: {
  /** The name of the tab list, such as "Framework". */
  label: string;
  tabs: readonly { id: T; label: string }[];
  chosen: T;
  onChoose: (id: T) => void;
  children: ReactNode;
}) {
  const id = useId();
  const ids = tabs.map((t) => t.id);
  return (
    <div className="flex h-full w-full flex-col">
      <div role="tablist" aria-label={label} onKeyDown={arrowKeys({ kind: "tabs", ids, chosen, choose: onChoose })} className="flex flex-wrap gap-1 border-b border-line px-3 py-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${id}-tab-${t.id}`}
            aria-selected={chosen === t.id}
            aria-controls={`${id}-panel`}
            tabIndex={chosen === t.id ? 0 : -1}
            onClick={() => onChoose(t.id)}
            className={cn("rounded-md px-2.5 py-1 text-xs font-medium transition", chosen === t.id ? "bg-surface text-ink shadow-[var(--shadow-raised)]" : "text-muted hover:text-ink")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* A column, so a single code file can stretch to the panel's full height; several stack and the panel scrolls. */}
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${chosen}`} className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-4">
        {children}
      </div>
    </div>
  );
}

function TabButton({ id, controls, active, onClick, label, children }: { id: string; controls: string; active: boolean; onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      id={id}
      aria-selected={active}
      aria-controls={controls}
      aria-label={label}
      tabIndex={active ? 0 : -1}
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

function IconButton({ onClick, label, fullscreen = false, children }: { onClick: () => void; label: string; fullscreen?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      // How `useFullscreen` finds the button to give the focus back to.
      data-fullscreen-toggle={fullscreen ? "" : undefined}
      className="grid h-8 w-8 place-items-center rounded-lg border border-control-line bg-control text-muted transition hover:border-muted hover:bg-control-hover hover:text-ink"
    >
      {children}
    </button>
  );
}
