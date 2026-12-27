import pages from "virtual:docs-functions";
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { CodeBlock } from "@/components/CodeBlock";
import { useDataTable, useRows } from "@/components/docs/chart-data";
import { setFramework, useFramework } from "@/components/docs/framework";
import { FusionRender } from "@/components/FusionRender";
import { CheckIcon, CodeIcon, CopyIcon, ExternalIcon, EyeIcon, ResetIcon } from "@/components/Icon";
import { framePanel, frameTabId, framePanelId, TabButton } from "@/components/charts/FrameParts";
import { useTheme } from "@/components/theme";
import { arrowKeys } from "@/lib/arrow-keys";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { DOC_FRAMEWORKS, isDocFramework } from "@/lib/docs/frameworks";
import { FunctionSource, LiteralError, parseLiteral, withSetting, type Literal } from "@/lib/docs/literal";
import { linkedTypes, needsOf } from "@/lib/docs/packs";
import type { ExampleMeta, TryControl } from "@/lib/docs/render";
import { exampleFiles, openExample } from "@/lib/docs/snippet";
import { drawGrid, type GridConfig } from "@/lib/fusiongrid";
import { fusionCore, type FusionChartInstance, type FusionRenderProps } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";

type Functions = Record<string, (...args: unknown[]) => unknown>;

const OWN = new Set(["type", "width", "height", "dataFormat", "dataSource", "events", "link", "schema", "data", "actions", "renderAt"]);
const MAX_LINES = 8;

/** The example in the reader's theme, along with the charts it opens. One that sets another theme on purpose keeps it. */
function inTheme(source: string, mode: ChartMode): string {
  const span = parseLiteral(source).spans.get("dataSource");
  if (!span) return source;
  const dataSource = source.slice(span.start, span.end).replace(/\btheme:(\s*)"nova-(?:light|dark)(?=[",])/g, `theme:$1"nova-${mode}`);
  return source.slice(0, span.start) + dataSource + source.slice(span.end);
}

/** How a logged value reads under the chart. A chart or an element would print pages, so it goes by its name. */
function print(value: unknown): string {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, (key, inner: unknown) => (inner instanceof Element ? `<${inner.localName}>` : key && typeof inner === "object" && inner !== null && "chartType" in inner ? "chart" : inner), 1)?.replace(/\n\s*/g, " ") ?? String(value);
  } catch {
    return String(value);
  }
}

function valueAt(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((at, key) => (at as Record<string, unknown> | undefined)?.[key], value);
}

/** The options with their functions in place, for the chart. */
function withFunctions(value: unknown, functions: Functions, path = ""): unknown {
  if (value instanceof FunctionSource) return functions[path] ?? (() => undefined);
  if (Array.isArray(value)) return value.map((item, i) => withFunctions(item, functions, `${path}.${i}`));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withFunctions(item, functions, path ? `${path}.${key}` : key)]));
  return value;
}

const VIEWS = ["preview", "code"] as const;

/**
 * A live chart in a card like the demos' own: a toolbar on top switches between the chart and its code. The options can be
 * edited there, and the chart follows. The same example is one click away as a whole program in each framework. `page` is
 * the docs page it is on, such as "charts/column-and-bar".
 */
export function Example({ page, id, source, meta }: { page: string; id: string; source: string; meta: ExampleMeta }) {
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
  const { mode: site } = useTheme();
  const mode: ChartMode = hydrated ? site : "light";
  const framework = useFramework();
  const [view, setView] = useState<(typeof VIEWS)[number]>("preview");
  /** What the code shows: the options alone, or the whole program in the reader's framework. */
  const [whole, setWhole] = useState(false);
  const [state, setState] = useState(() => ({ mode, text: source, literal: parseLiteral(source), error: null as LiteralError | null, edited: false }));
  const [output, setOutput] = useState<string[]>([]);
  const [functions, setFunctions] = useState<Functions | null>(state.literal.functions.size ? null : {});
  const chart = useRef<object | null>(null);
  const card = useId();

  function apply(text: string, edited = true, theme = mode) {
    try {
      setState({ mode: theme, text, literal: parseLiteral(text), error: null, edited });
    } catch (error) {
      if (!(error instanceof LiteralError)) throw error;
      setState((now) => ({ ...now, mode: theme, text, error, edited }));
    }
  }
  // The code follows the site's theme too, so what a reader copies looks like what they see.
  if (state.mode !== mode) {
    const themed = state.error ? state.text : inTheme(state.text, mode);
    apply(themed, state.edited);
  }

  const { literal, text, error, edited } = state;
  const { data: file, schema } = literal.value;
  const type = String(literal.value.type ?? "column2d");
  const linked = linkedTypes(text).join(" ");
  const needs = useMemo(() => needsOf(type, linked.split(" ").filter(Boolean)), [type, linked]);

  const needsFunctions = functions === null;
  useEffect(() => {
    if (!needsFunctions) return;
    let active = true;
    // It outlives this effect: the functions go on writing for as long as the example is on the page.
    const write = (...parts: unknown[]) => setOutput((lines) => [...lines, parts.map(print).join(" ")].slice(-MAX_LINES));
    Promise.all([pages[page](), fusionCore()]).then(([made, core]) => active && setFunctions(made.default[id]({ log: write, info: write, warn: write, error: write }, core)));
    return () => {
      active = false;
    };
  }, [needsFunctions, page, id]);

  const rows = useRows(file);

  const example = { title: meta.title, source: text, height: meta.height, grid: meta.grid, rows };
  const files = useMemo(() => (view === "code" && whole && !error ? exampleFiles({ title: meta.title, source: text, height: meta.height, grid: meta.grid }, framework) : []), [view, whole, error, meta.title, meta.height, meta.grid, text, framework]);
  // Functions run as the site compiled them, so an edited one only takes effect in the project it is opened in.
  const edits = useMemo(() => {
    const written = parseLiteral(source).functions;
    return [...literal.functions].some(([path, code]) => written.get(path) !== code);
  }, [source, literal]);
  const actions = Object.keys((literal.value.actions as object | undefined) ?? {});

  const program = meta.grid ? "javascript" : framework;
  const tabs = [{ id: "options", label: "Options" }, ...(meta.grid ? [{ id: "javascript", label: "JavaScript" }] : DOC_FRAMEWORKS)];
  const chosen = whole ? program : "options";
  const choose = (id: string) => {
    if (!meta.grid && isDocFramework(id)) setFramework(id);
    setWhole(id !== "options");
  };

  return (
    <figure className="doc-example" aria-label={meta.title}>
      <div className="pop-snug flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div role="tablist" aria-label="Example view" onKeyDown={arrowKeys({ kind: "tabs", ids: VIEWS, chosen: view, choose: setView })} className="pop-tabs flex shrink-0">
          <TabButton id={frameTabId(card, "preview")} controls={framePanelId(card, "preview")} active={view === "preview"} onClick={() => setView("preview")} label="Preview">
            <EyeIcon size={15} /> Preview
          </TabButton>
          <TabButton id={frameTabId(card, "code")} controls={framePanelId(card, "code")} active={view === "code"} onClick={() => setView("code")} label="Code">
            <CodeIcon size={15} /> Code
          </TabButton>
        </div>
        <div className="flex items-center gap-2">
          {edited && (
            <button type="button" className="pop-button" onClick={() => apply(inTheme(source, mode), false)}>
              <ResetIcon size={14} /> Reset
            </button>
          )}
          <button type="button" className="pop-button" disabled={error !== null} onClick={() => openExample(example, framework)}>
            StackBlitz <ExternalIcon size={14} />
          </button>
        </div>
      </div>

      <div className={cn("relative", view === "code" && "min-h-[30rem]")}>
        {/* The chart stays on, out of sight, behind the code, so it is not drawn again. */}
        <div {...framePanel(card, "preview")} aria-hidden={view === "code" || undefined} className={cn(view === "code" && "invisible")}>
          <div className="relative w-full bg-surface" style={{ height: Number(literal.value.height ?? meta.height) }}>
            {meta.grid ? <GridDrawing literal={literal} functions={functions} rows={rows} onDrawn={(drawn) => (chart.current = drawn)} /> : <Drawing literal={literal} functions={functions} rows={schema ? rows : undefined} type={type} needs={needs} title={meta.title} onDrawn={(drawn) => (chart.current = drawn)} />}
          </div>

          {(meta.tries.length > 0 || actions.length > 0) && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-line px-4 py-3">
              {meta.tries.map((control) => (
                <Try key={control.path} control={control} value={valueAt(literal.value, control.path)} onPick={(value) => apply(withSetting(text, control.path, value))} disabled={error !== null} />
              ))}
              {actions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {actions.map((name) => (
                    <button key={name} type="button" className="pop-button" disabled={!functions} onClick={() => chart.current && functions?.[`actions.${name}`]?.(chart.current)}>
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/console\./.test(source) && (
            <div className="border-t border-line bg-surface2 px-4 py-3 font-mono text-note leading-6" role="log" aria-label="Output">
              {output.length ? output.map((line, i) => <p key={i} className="break-words text-ink">{line}</p>) : <p className="text-muted">The output shows here. Use the {meta.grid ? "grid" : "chart"} to see it.</p>}
            </div>
          )}
        </div>

        {view === "code" && (
          <div {...framePanel(card, "code")} className="absolute inset-0 flex flex-col bg-surface2">
            <div className="pop-snug flex items-end justify-between gap-4 border-b border-line bg-surface px-4">
              <div role="tablist" aria-label="Code" onKeyDown={arrowKeys({ kind: "tabs", ids: tabs.map((tab) => tab.id), chosen, choose })} className="pop-snug pop-subtabs flex min-w-0 overflow-x-auto pb-px">
                {tabs.map((tab) => (
                  <button key={tab.id} type="button" role="tab" id={`${card}-code-${tab.id}`} aria-selected={chosen === tab.id} aria-controls={`${card}-code`} tabIndex={chosen === tab.id ? 0 : -1} className="pop-subtab shrink-0" onClick={() => choose(tab.id)}>
                    {tab.label}
                  </button>
                ))}
              </div>
              <CopyButton text={() => (whole ? (files.map((file) => file.code).join("\n\n") || text) : text)} />
            </div>
            <div id={`${card}-code`} role="tabpanel" aria-labelledby={`${card}-code-${chosen}`} className="min-h-0 flex-1 overflow-auto">
              {whole ? files.map((file) => <File key={file.name} {...file} />) : <Editor text={text} label={`Options of ${meta.title}`} onChange={apply} />}
              {whole && error && <p className="px-4 py-3 text-sm text-muted">Fix the options to see the whole program.</p>}
            </div>
            {error && (
              <p role="alert" className="border-t border-line px-4 py-2.5 text-sm font-medium text-bad">
                Line {error.line}: {error.message}
              </p>
            )}
            {edits && !whole && !error && <p className="border-t border-line px-4 py-2.5 text-sm text-muted">Edited functions run when you open the example in StackBlitz.</p>}
          </div>
        )}
      </div>
    </figure>
  );
}

/** The chart. It waits for the example's functions and data, and draws anew when more than the data source changes. */
function Drawing({ literal, functions, rows, type, needs, title, onDrawn }: { literal: Literal; functions: Functions | null; rows?: unknown[]; type: string; needs: ReturnType<typeof needsOf>; title: string; onDrawn: (chart: FusionChartInstance) => void }) {
  const schema = literal.value.schema as unknown[] | undefined;
  const table = useDataTable(schema, rows);

  const waiting = <div className="h-full w-full animate-pulse bg-surface2" />;
  const drawn = useMemo(() => {
    if (!functions) return null;
    const value = withFunctions(literal.value, functions) as Record<string, unknown>;
    const extra = Object.fromEntries(Object.entries(value).filter(([key]) => !OWN.has(key)));
    const rest = ["events", "link", ...Object.keys(extra)].map((key) => literal.spans.get(key)).map((span) => (span ? span.end - span.start : 0));
    return { dataSource: value.dataSource as object, events: value.events as FusionRenderProps["events"], link: value.link as object | undefined, extra, key: [type, ...rest, JSON.stringify(schema ? literal.value : extra)].join("|") };
  }, [literal, functions, type, schema]);
  if (!drawn || (schema && !table)) return waiting;

  return (
    <FusionRender
      key={drawn.key}
      packs={needs.packs}
      map={needs.map}
      fallback={waiting}
      type={type}
      width="100%"
      height="100%"
      dataFormat="json"
      dataSource={schema ? { ...drawn.dataSource, data: table } : drawn.dataSource}
      events={drawn.events}
      label={drawn.events ? undefined : { name: title }}
      onRender={(chart) => {
        onDrawn(chart);
        if (drawn.link) (chart as unknown as { configureLink: (link: object) => void }).configureLink(drawn.link);
      }}
      {...drawn.extra}
    />
  );
}

/** The same for a FusionGrid. It draws anew with every change, as the grid reads its options once. */
function GridDrawing({ literal, functions, rows, onDrawn }: { literal: Literal; functions: Functions | null; rows?: unknown[]; onDrawn: (grid: object) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const drawn = useEffectEvent(onDrawn);
  useEffect(() => {
    if (!functions || !rows || !box.current) return;
    const { schema, events, ...options } = withFunctions(literal.value, functions) as unknown as GridConfig & { events?: Functions };
    delete options.actions;
    let gone = false;
    let dispose: (() => void) | undefined;
    void drawGrid(box.current, { ...options, schema, data: rows as unknown[][] }, events).then((made) => {
      if (gone) return made.dispose();
      dispose = made.dispose;
      drawn(made.grid);
    });
    return () => {
      gone = true;
      dispose?.();
    };
  }, [literal, functions, rows]);
  return <div ref={box} className="absolute inset-0" />;
}

/** A setting's values, side by side. More than six of them go in a menu. */
function Try({ control, value, onPick, disabled }: { control: TryControl; value: unknown; onPick: (value: string | number) => void; disabled: boolean }) {
  const onOff = control.values.join("|") === "0|1";
  const typed = (text: string) => (/^-?\d+(\.\d+)?$/.test(text) ? Number(text) : text);
  const id = useId();
  const current = value === undefined ? null : String(value);
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
      <span id={id} className="text-sm font-medium text-ink">
        {control.label}
      </span>
      {control.values.length > 6 ? (
        <select aria-labelledby={id} className="dash-control" value={current ?? ""} disabled={disabled} onChange={(event) => onPick(typed(event.target.value))}>
          {control.values.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : (
        <div role="group" aria-labelledby={id} className="flex flex-wrap gap-1 rounded-lg bg-surface2 p-1">
          {control.values.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={current === option}
              disabled={disabled}
              onClick={() => onPick(typed(option))}
              className={cn("inline-flex min-h-7 items-center gap-1.5 rounded-md px-2.5 text-note font-medium transition pointer-coarse:min-h-9", current === option ? "bg-surface text-ink shadow-[0_1px_3px_rgb(0_0_0/0.18)]" : "text-muted hover:text-ink")}
            >
              {/^#[\da-f]{3,8}$/i.test(option) && <span aria-hidden="true" className="size-3 rounded-full" style={{ background: option }} />}
              {onOff ? (option === "1" ? "On" : "Off") : option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const CODE = "block min-w-full px-4 py-3.5 font-mono text-note leading-[1.65] whitespace-pre";

/** Colored code with a see-through text field on top, so it reads like the other code blocks and can be typed in. */
function Editor({ text, label, onChange }: { text: string; label: string; onChange: (text: string) => void }) {
  function keepIndent(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    const { value, selectionStart } = event.currentTarget;
    const line = value.slice(value.lastIndexOf("\n", selectionStart - 1) + 1, selectionStart);
    const depth = /^\s*/.exec(line)![0] + (/[{[(]\s*$/.test(line) ? "  " : "");
    event.preventDefault();
    // Deprecated, and still the only way to type for the reader that Undo knows about.
    document.execCommand("insertText", false, `\n${depth}`);
  }
  return (
    <div className="min-h-full">
      <div className="relative w-fit min-w-full">
        <pre aria-hidden="true" className={CODE}>
          <CodeBlock code={`${text}\n`} />
        </pre>
        <textarea
          aria-label={label}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={keepIndent}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          className={cn(CODE, "absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent text-transparent caret-[var(--text)] focus-visible:shadow-[inset_0_0_0_2px_var(--brand)]")}
        />
      </div>
    </div>
  );
}

function File({ name, code }: { name: string; code: string }) {
  return (
    <div className="border-line not-first:border-t">
      <p className="px-4 pt-3 font-mono text-note font-medium text-muted">{name}</p>
      <pre tabIndex={0} className="overflow-x-auto px-4 pb-3.5 pt-2 font-mono text-note leading-[1.65]">
        <CodeBlock code={code} file={name} />
      </pre>
    </div>
  );
}

function CopyButton({ text }: { text: () => string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button type="button" className="inline-flex min-h-10 shrink-0 items-center gap-1.5 text-note font-medium text-muted transition hover:text-ink" onClick={() => copyText(text()).then(setCopied)}>
      {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />} {copied ? "Copied" : "Copy"}
    </button>
  );
}
