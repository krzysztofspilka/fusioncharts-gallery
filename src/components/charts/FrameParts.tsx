import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { withPage } from "@/lib/ai-assistants";
import { arrowKeys } from "@/lib/arrow-keys";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { useCodeFramework } from "@/lib/code-framework";
import { inertOthers, keepTabInside, lockScroll } from "@/lib/modal";
import { pageMarkdown } from "@/lib/page-markdown";
import type { CodeFile, Framework, InstallStep, PkgManager } from "@/lib/chart-export";
import { addressOfView, FRAME_TABS, keepView, openedView, type FrameTab } from "@/lib/frame-address";
import { FRAMEWORKS } from "@/lib/frameworks";
import { useHydrated } from "@/lib/use-hydrated";
import type { ChartMode } from "@/lib/skins";
import { Snippet } from "@/components/Snippet";
import { AssistantTiles } from "@/components/charts/AssistantTiles";
import { ChartThemePicker, type ChartTheme } from "@/components/charts/ChartTheme";
import { CheckIcon, CloseIcon, CodeIcon, ExpandIcon, EyeIcon, LinkIcon, SparklesIcon, TerminalIcon } from "@/components/Icon";

/**
 * The parts of a chart card that chart pages, map examples, the Map explorer, data sources and integrations share: the toolbar
 * with the Preview, Code and Install tabs, Build with AI, the chart theme menu, share and fullscreen, the panels behind
 * the Code and Install tabs, and the footer's buttons and links.
 */

export type { FrameTab } from "@/lib/frame-address";

/** The ids that tie a card's tabs to their panels. `card` is the card's own id, from `useId`. */
export const frameTabId = (card: string, tab: FrameTab) => `${card}-tab-${tab}`;
export const framePanelId = (card: string, tab: FrameTab) => `${card}-panel-${tab}`;

/**
 * The Code and Install panels are as tall as what is in them, up to this, and scroll from there. The preview stays on
 * behind them, out of the flow, so a demo keeps its state and its charts are not drawn again.
 */
export const COVER = "relative flex max-h-[min(44rem,85svh)] min-h-40 flex-col bg-code text-ink";
export const COVERED = "invisible absolute inset-x-0 top-0";

/** What makes an element the panel of one of the card's tabs: its id, its role and the tab that names it. */
export const framePanel = (card: string, tab: FrameTab) => ({ id: framePanelId(card, tab), role: "tabpanel", "aria-labelledby": frameTabId(card, tab) }) as const;

/** The Install tab's last tab, which Build with AI opens. */
export const AI_PROMPT = { id: "prompt" as const, label: "AI prompt" };

const INSTALL_TABS: { id: PkgManager | "prompt"; label: string }[] = [
  { id: "npm", label: "npm" },
  { id: "pnpm", label: "pnpm" },
  { id: "yarn", label: "yarn" },
  { id: "cdn", label: "CDN" },
  AI_PROMPT,
];

/** The tab picked on a card's Install tab: a package manager, or the AI prompt. The card holds it, as its toolbar sets it too. */
export interface InstallWay {
  chosen: string;
  onChoose: (id: string) => void;
}

/** What the parts of a card know of the view in the address. Each card gives them its own, from `useFrameTabs`. */
interface CardView {
  /** The tab inside the open one that the page was opened with. */
  asked: string | null;
  /** Called with the tab a panel shows, when it opens and when the reader picks another. */
  onShow: (sub: string) => void;
  /** The address of what the card shows now. */
  link: () => string;
}
export const CardViewContext = createContext<CardView>({ asked: null, onShow: () => undefined, link: () => window.location.href });

/**
 * The tab a card shows, and the one picked inside its Install tab. Both start as the page's address says, and the address
 * follows them. `anchor` is the card's id on a page that has others.
 */
export function useFrameTabs(anchor?: string) {
  const hydrated = useHydrated();
  const asked = useMemo(() => (hydrated ? openedView(anchor) : null), [hydrated, anchor]);
  const [picked, setPicked] = useState<FrameTab | null>(null);
  const [manager, setManager] = useState<string | null>(null);
  const tab = picked ?? asked?.tab ?? "preview";
  const chosen = manager ?? (asked?.tab === "install" ? asked.sub : null) ?? "npm";
  /** The tab open inside the one shown, as the panel last said. */
  const shown = useRef<string | null>(null);
  const setTab = (next: FrameTab) => {
    setPicked(next);
    // The panel that opens says which of its tabs it shows.
    if (next !== tab) shown.current = null;
    keepView({ tab: next, sub: shown.current }, anchor);
  };
  const way = useMemo<InstallWay>(
    () => ({
      chosen,
      onChoose: (id) => {
        shown.current = id;
        setManager(id);
        keepView({ tab: "install", sub: id }, anchor);
      },
    }),
    [chosen, anchor],
  );
  const view = useMemo<CardView>(
    () => ({
      asked: asked?.sub ?? null,
      onShow: (sub) => {
        shown.current = sub;
        keepView({ tab, sub }, anchor);
      },
      link: () => addressOfView(window.location.href, { tab, sub: shown.current }, anchor),
    }),
    [asked, tab, anchor],
  );
  return { tab, setTab, way, view };
}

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
      // A demo inside the card may use Escape itself, to close a tile or a menu.
      if (e.key !== "Escape" || e.defaultPrevented) return;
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
 * The card's toolbar. The page heading names the chart, so the card starts with its controls; Build with AI, the chart
 * theme menu, share and fullscreen sit apart on the right. A card with live behaviour puts its own controls in the slot between.
 */
export function FrameToolbar({
  id,
  label,
  tab,
  onTab,
  way,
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
  /** What the Install tab shows, which Build with AI sets to the prompt. */
  way: InstallWay;
  /** Shown in fullscreen, which covers the page heading. */
  title: string;
  full: boolean;
  onFull: () => void;
  theme: { choice: ChartTheme; mode: ChartMode; choose: (next: ChartTheme) => void };
  liveSlot?: boolean;
}) {
  const [linked, setLinked] = useState(false);
  const { link } = useContext(CardViewContext);
  async function copyLink() {
    if (await copyText(link())) {
      setLinked(true);
      setTimeout(() => setLinked(false), 1600);
    }
  }
  return (
    <div className="pop-snug @container border-b border-line">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 @max-[47rem]:px-2">
        <div
          role="tablist"
          aria-label={label}
          onKeyDown={arrowKeys({ kind: "tabs", ids: FRAME_TABS, chosen: tab, choose: onTab })}
          className="pop-tabs flex shrink-0"
        >
          <TabButton id={frameTabId(id, "preview")} controls={framePanelId(id, "preview")} active={tab === "preview"} onClick={() => onTab("preview")} label="Preview">
            <EyeIcon size={15} /> Preview
          </TabButton>
          <TabButton id={frameTabId(id, "code")} controls={framePanelId(id, "code")} active={tab === "code"} onClick={() => onTab("code")} label="Code">
            <CodeIcon size={15} /> Code
          </TabButton>
          <TabButton id={frameTabId(id, "install")} controls={framePanelId(id, "install")} active={tab === "install"} onClick={() => onTab("install")} label="Install">
            <TerminalIcon size={15} /> Install
          </TabButton>
        </div>

        {/*
         * A chart with live behaviour puts its controls here (Spin, Play, a menu, or what to drag and Reset), clear of its
         * caption: beside the tabs, or in a row of their own at the end where the card is too narrow for them.
         */}
        {liveSlot && <div data-live-controls className="order-last flex basis-full flex-wrap items-center gap-2 empty:hidden @[52rem]:order-none @[52rem]:min-w-0 @[52rem]:flex-1 @[52rem]:basis-0" />}

        {/* Where the card has no room for one row, these take a second one and Build with AI fills it. */}
        <div className="ml-auto flex min-w-0 items-center gap-2 @max-[47rem]:gap-1.5 @max-[38rem]:w-full">
          {full && <span className="hidden truncate pr-1 text-sm font-medium text-muted sm:block">{title}</span>}
          <button
            type="button"
            onClick={() => {
              way.onChoose(AI_PROMPT.id);
              onTab("install");
            }}
            aria-label="Build with AI"
            title="Build with AI: open the prompt for this example"
            className="pop-button pop-button-brand shrink-0 @max-[47rem]:px-2.5 @max-[38rem]:flex-1 @max-[38rem]:px-2"
          >
            <SparklesIcon size={15} /> <span className="max-[374px]:hidden">Build with AI</span>
          </button>
          <ChartThemePicker choice={theme.choice} mode={theme.mode} onChange={theme.choose} />
          <IconButton onClick={copyLink} label={linked ? "Link copied" : "Copy link to this view"}>
            {linked ? <CheckIcon size={16} className="text-accent" /> : <LinkIcon size={16} />}
          </IconButton>
          <IconButton onClick={onFull} label={full ? "Exit fullscreen" : "Fullscreen"} fullscreen>
            {full ? <CloseIcon size={16} /> : <ExpandIcon size={16} />}
          </IconButton>
        </div>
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
export function InstallPanel({ steps, prompt, way }: { steps: (pm: PkgManager) => InstallStep[]; prompt: () => CodeFile[]; way: InstallWay }) {
  const pick = INSTALL_TABS.find((t) => t.id === way.chosen)?.id ?? "npm";
  const files = useMemo(() => (pick === "prompt" ? prompt() : []), [pick, prompt]);
  const shown = useMemo(() => (pick === "prompt" ? [] : steps(pick)), [steps, pick]);
  return (
    <Panel label="Package manager" tabs={INSTALL_TABS} chosen={pick} onChoose={way.onChoose}>
      {pick === "prompt" ? <PromptFiles files={files} /> : shown.map((step, i) => <Snippet key={step.title} label={`${i + 1}. ${step.title}`} code={step.code} />)}
    </Panel>
  );
}

/** One tab of a `FilesPanel`: a file, or a way to install. */
export interface FileTab {
  id: string;
  label: string;
  files: CodeFile[];
}

/**
 * Code that is not written once per framework: a tab for each of an example's files, or for each `way` to install it.
 * The AI prompt's tab has the id `prompt`, as Build with AI looks for it.
 */
export function FilesPanel({ label, tabs, way }: { label: string; tabs: readonly FileTab[]; way?: InstallWay }) {
  const { asked } = useContext(CardViewContext);
  const [picked, setPicked] = useState(asked);
  const shown = tabs.find((tab) => tab.id === (way?.chosen ?? picked)) ?? tabs[0];
  return (
    <Panel label={label} tabs={tabs} chosen={shown.id} onChoose={way?.onChoose ?? setPicked}>
      {shown.id === AI_PROMPT.id ? (
        <PromptFiles files={shown.files} />
      ) : (
        shown.files.map((file) => <Snippet key={file.name} label={file.name} code={file.code} fill={shown.files.length === 1} />)
      )}
    </Panel>
  );
}

/** The AI prompt, under a tile for each assistant it can open in. */
function PromptFiles({ files: written }: { files: readonly CodeFile[] }) {
  const files = useMemo(() => {
    const page = pageMarkdown();
    return written.map((file) => ({ ...file, code: withPage(file.code, page) }));
  }, [written]);
  const prompt = files.map((file) => file.code).join("\n\n");
  return (
    <>
      {prompt && <AssistantTiles prompt={prompt} />}
      {files.map((file) => (
        <Snippet key={file.name} label={file.name} code={file.code} fill={files.length === 1} />
      ))}
    </>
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
  const { onShow } = useContext(CardViewContext);
  // The address names the tab a panel opens on. After that only this card's own clicks count, as cards share a framework.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    onShow(chosen);
  }, [chosen, onShow]);
  const choose = (next: T) => {
    onChoose(next);
    onShow(next);
  };
  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div role="tablist" aria-label={label} onKeyDown={arrowKeys({ kind: "tabs", ids, chosen, choose })} className="pop-snug pop-subtabs flex flex-wrap border-b border-line px-5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${id}-tab-${t.id}`}
            aria-selected={chosen === t.id}
            aria-controls={`${id}-panel`}
            tabIndex={chosen === t.id ? 0 : -1}
            onClick={() => choose(t.id)}
            className="pop-subtab"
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

export function TabButton({ id, controls, active, onClick, label, children }: { id: string; controls: string; active: boolean; onClick: () => void; label: string; children: ReactNode }) {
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
      className="pop-tab"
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
      className="pop-button pop-button-round"
    >
      {children}
    </button>
  );
}

const footerControl = "pop-button";

/** A button or a link in a card's footer, drawn alike. */
export function FooterButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={footerControl}>
      {children}
    </button>
  );
}

export function FooterLink({ href, className, title, children }: { href: string; className?: string; title?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" title={title} className={cn(footerControl, className)}>
      {children}
    </a>
  );
}
