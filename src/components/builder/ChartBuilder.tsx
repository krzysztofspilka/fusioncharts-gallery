import { copyText } from "@/lib/clipboard";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ACCESSIBLE_PRESETS, FONTS, paletteFor, PRESETS, presetById, type Density, type LegendPosition, type Mode, type Preset, type Theme } from "@/lib/builder/presets";
import { decodeState, defaultState, encodeState, loadSavedState, MAX_TEXT, saveState, type EditorState } from "@/lib/builder/share";
import { generatePalette, HARMONIES, isHex, type Harmony } from "@/lib/builder/palette";
import { aliasFor, CHART_TYPES, dataSourceFor, themeAttrs, themeName, type BuilderType, type ExportInput, unusedSettings } from "@/lib/builder/theme";
import { arrowKeys } from "@/lib/arrow-keys";
import { cn } from "@/lib/cn";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import { MiniGlyph } from "@/components/MiniGlyph";
import { CheckIcon, ChevronDownIcon, CodeIcon, LinkIcon, MoonIcon, ResetIcon, SlidersIcon, SunIcon } from "@/components/Icon";
import { SidePanel } from "@/components/builder/SidePanel";
import { ColorField, Label, Section, Segmented, Slider, Switch } from "@/components/builder/controls";
import { CodeDrawer } from "@/components/builder/CodeDrawer";
import { DataGrid } from "@/components/builder/DataGrid";
import { ConfirmDialog } from "@/components/builder/ConfirmDialog";

const PACKS: ("charts" | "powercharts")[] = ["charts", "powercharts"];

type State = EditorState;

/** The editor opens from a share link when there is one, then from the theme this browser saved, otherwise fresh. */
function initialState(siteMode: Mode): State {
  const fallback = defaultState(siteMode);
  if (typeof window === "undefined") return fallback;
  return decodeState(window.location.hash, siteMode) ?? loadSavedState(siteMode) ?? fallback;
}

const COMPANIONS: BuilderType[] = ["line", "column", "doughnut", "area", "bar"];
const TYPE_IDS = CHART_TYPES.map((t) => t.id);

export default function ChartBuilder() {
  const { mode: siteMode } = useTheme();
  const [state, setState] = useState<State>(() => initialState(siteMode));
  const [brand, setBrand] = useState("#6d4bff");
  const [harmony, setHarmony] = useState<Harmony>("vibrant");
  const [codeOpen, setCodeOpen] = useState(false);
  const [styleTab, setStyleTab] = useState<"styles" | "accessible">(() => (presetById(state.presetId).vision ? "accessible" : "styles"));
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  function openPanel() {
    setPanelOpen(true);
    // Lift the preview to just under the 64 px site header, so the whole chart stays above the sheet. scrollIntoView
    // would add the page's scroll padding, which is there for anchor links, and push the chart under the sheet.
    const preview = previewRef.current;
    if (preview) window.scrollTo({ top: window.scrollY + preview.getBoundingClientRect().top - 64, behavior: "smooth" });
  }

  const { theme, mode, type, data, title } = state;
  const surface = theme.surfaces[mode];
  const attrs = useMemo(() => themeAttrs(theme, mode), [theme, mode]);
  const main = useMemo(() => dataSourceFor(type, data, attrs, title), [type, data, attrs, title]);
  const companions = COMPANIONS.filter((c) => c !== type).slice(0, 3);
  const name = themeName(`my ${presetById(state.presetId).name}${mode === "dark" ? " dark" : ""}`);
  const exportInput = useMemo<ExportInput>(() => ({ theme, mode, type, data, title, name }), [theme, mode, type, data, title, name]);

  // The address always holds the current theme, so it can be shared, and this browser remembers it for next time.
  useEffect(() => {
    const url = `${window.location.pathname}#s=${encodeState(state)}`;
    window.history.replaceState(null, "", url);
    saveState(state);
  }, [state]);

  // A share link opened in a tab that already shows the editor changes only the address's fragment, so the page
  // doesn't load again: the editor reads the link here. Its own writes above replace the address without this event.
  useEffect(() => {
    const onHash = () => {
      const linked = decodeState(window.location.hash, siteMode);
      if (!linked) return;
      setState(linked);
      setStyleTab(presetById(linked.presetId).vision ? "accessible" : "styles");
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [siteMode]);

  const setTheme = (patch: Partial<Theme>) => setState((s) => ({ ...s, theme: { ...s.theme, ...patch } }));
  /** The side panel's reset: undo your tweaks to the chosen preset. */
  const resetSettings = () => setState((s) => ({ ...s, theme: presetById(s.presetId).theme }));
  /** The toolbar's reset: start over with the default theme, preview mode and sample chart. */
  const resetAll = () => {
    setState(defaultState(siteMode));
    setStyleTab("styles");
    setBrand("#6d4bff");
    setHarmony("vibrant");
  };
  // Both resets throw work away, so each asks first, and only when there is something to lose.
  const [confirming, setConfirming] = useState<"settings" | "all" | null>(null);
  const settingsChanged = JSON.stringify(theme) !== JSON.stringify(presetById(state.presetId).theme);
  const anythingChanged = encodeState({ ...state, mode: siteMode }) !== encodeState(defaultState(siteMode));
  const confirmReset = () => {
    if (confirming === "settings") resetSettings();
    if (confirming === "all") resetAll();
    setConfirming(null);
  };
  const palette = paletteFor(theme, mode);
  const setPalette = (next: string[]) =>
    setState((s) => ({ ...s, theme: mode === "dark" && s.theme.darkPalette ? { ...s.theme, darkPalette: next } : { ...s.theme, palette: next } }));
  const pickPreset = (p: Preset) => {
    setState((s) => ({ ...s, presetId: p.id, theme: p.theme }));
  };
  const setSurface = (patch: Partial<Theme["surfaces"][Mode]>) =>
    setState((s) => ({ ...s, theme: { ...s.theme, surfaces: { ...s.theme.surfaces, [s.mode]: { ...s.theme.surfaces[s.mode], ...patch } } } }));

  async function copy(text: string, key: string) {
    if (await copyText(text)) {
      setCopied(key);
      setShareLink(null);
      setTimeout(() => setCopied(null), 1600);
    } else if (key === "link") {
      setShareLink(text);
    }
  }

  const chartKey = `${mode}-${surface.background}-${theme.font}`;
  const unused = unusedSettings(type, theme);

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
      <SidePanel label="Customize" side="bottom" open={panelOpen} onClose={() => setPanelOpen(false)} className="lg:max-h-[calc(100vh-6rem)]">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="border-b border-line p-4">
            <div className="flex items-center justify-between gap-2">
              <Label>Choose a style</Label>
            </div>
            <div className="mt-2.5">
              <Segmented<"styles" | "accessible">
                label="Style collection"
                value={styleTab}
                options={[
                  { id: "styles", label: "Styles" },
                  { id: "accessible", label: "Accessible" },
                ]}
                onChange={setStyleTab}
              />
            </div>
            {styleTab === "styles" ? (
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {PRESETS.map((p) => (
                  <PresetButton key={p.id} preset={p} mode={mode} active={state.presetId === p.id} onPick={() => pickPreset(p)} />
                ))}
              </div>
            ) : (
              <div className="mt-2.5 space-y-2">
                {ACCESSIBLE_PRESETS.map((p) => (
                  <PresetButton key={p.id} preset={p} mode={mode} active={state.presetId === p.id} onPick={() => pickPreset(p)} wide />
                ))}
              </div>
            )}
          </div>

          <div className="border-b border-line p-4">
            <Label>Generate from a color</Label>
            <div className="mt-2.5 flex items-center gap-2">
              <input type="color" aria-label="Brand color" value={brand} onChange={(e) => setBrand(e.target.value)} className="h-9 w-9 cursor-pointer rounded-lg border border-line bg-transparent p-0.5" />
              <input
                aria-label="Brand color hex"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface2 px-2.5 font-mono text-sm uppercase text-ink"
              />
            </div>
            <select
              aria-label="Palette strategy"
              value={harmony}
              onChange={(e) => setHarmony(e.target.value as Harmony)}
              className="mt-2 h-9 w-full rounded-lg border border-line bg-surface2 px-2 text-sm text-ink"
            >
              {HARMONIES.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.label}
                </option>
              ))}
            </select>
            <div className="mt-2 flex h-5 overflow-hidden rounded">
              {generatePalette(brand, harmony).map((c, i) => (
                <span key={`${c}-${i}`} className="flex-1" style={{ background: c }} />
              ))}
            </div>
            <button
              type="button"
              disabled={!isHex(brand)}
              onClick={() => setTheme({ palette: generatePalette(brand, harmony), darkPalette: undefined })}
              className="mt-2.5 w-full rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand2 disabled:opacity-40"
            >
              Apply palette
            </button>
          </div>

          <Section title="Colors" defaultOpen>
            <div className="grid grid-cols-8 gap-1.5">
              {palette.map((c, i) => (
                <input
                  key={i}
                  type="color"
                  aria-label={`Series color ${i + 1}`}
                  value={c}
                  onChange={(e) => setPalette(palette.map((p, j) => (j === i ? e.target.value : p)))}
                  className="h-8 w-full cursor-pointer rounded border border-line bg-transparent p-0"
                />
              ))}
            </div>
            <ColorField label="Background" value={surface.background} onChange={(v) => setSurface({ background: v })} />
            <ColorField label="Text" value={surface.text} onChange={(v) => setSurface({ text: v })} />
            <ColorField label="Labels" value={surface.muted} onChange={(v) => setSurface({ muted: v })} />
            <ColorField label="Grid" value={surface.grid} onChange={(v) => setSurface({ grid: v })} />
          </Section>

          <Section title="Typography">
            <Segmented label="Font" value={theme.font} options={FONTS.map((f) => ({ id: f.id, label: f.label }))} onChange={(font) => setTheme({ font })} />
            <Slider label="Base size" value={theme.fontSize} min={10} max={16} suffix="px" onChange={(fontSize) => setTheme({ fontSize })} />
          </Section>

          <Section title="Plot">
            <Slider label="Fill opacity" value={theme.fillAlpha} min={30} max={100} suffix="%" onChange={(fillAlpha) => setTheme({ fillAlpha })} />
            <Switch label="Gradient fill" checked={theme.gradient} onChange={(gradient) => setTheme({ gradient })} unused={unused.gradient} />
            <Switch label="Plot borders" checked={theme.border} onChange={(border) => setTheme({ border })} unused={unused.border} />
            <Slider label="Line width" value={theme.lineWidth} min={1} max={5} step={0.5} suffix="px" onChange={(lineWidth) => setTheme({ lineWidth })} unused={unused.lineWidth} />
            <Switch label="Point markers" checked={theme.anchors} onChange={(anchors) => setTheme({ anchors })} unused={unused.anchors} />
            <Slider label="Marker size" value={theme.anchorRadius} min={2} max={8} suffix="px" onChange={(anchorRadius) => setTheme({ anchorRadius })} unused={unused.anchorRadius} />
          </Section>

          <Section title="Grid">
            <Switch label="Horizontal lines" checked={theme.gridH} onChange={(gridH) => setTheme({ gridH })} unused={unused.grid} />
            <Switch label="Vertical lines" checked={theme.gridV} onChange={(gridV) => setTheme({ gridV })} unused={unused.grid} />
            <Switch label="Dashed" checked={theme.gridDashed} onChange={(gridDashed) => setTheme({ gridDashed })} unused={unused.grid} />
            <Slider label="Grid opacity" value={theme.gridAlpha} min={4} max={40} suffix="%" onChange={(gridAlpha) => setTheme({ gridAlpha })} unused={unused.grid} />
          </Section>

          <Section title="Labels and legend">
            <Switch label="Value labels" checked={theme.values} onChange={(values) => setTheme({ values })} />
            <Segmented<LegendPosition>
              label="Legend"
              value={theme.legend}
              options={[
                { id: "bottom", label: "Bottom" },
                { id: "right", label: "Right" },
                { id: "top", label: "Top" },
                { id: "none", label: "Off" },
              ]}
              onChange={(legend) => setTheme({ legend })}
            />
          </Section>

          <Section title="Layout and motion">
            <Segmented<Density>
              label="Density"
              value={theme.density}
              options={[
                { id: "compact", label: "Compact" },
                { id: "default", label: "Default" },
                { id: "comfortable", label: "Roomy" },
              ]}
              onChange={(density) => setTheme({ density })}
            />
            <Switch label="Animation" checked={theme.animation} onChange={(animation) => setTheme({ animation })} />
          </Section>
          <div className="p-4">
            <button
              type="button"
              onClick={() => setConfirming("settings")}
              disabled={!settingsChanged}
              title={settingsChanged ? undefined : "Nothing to reset yet"}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-medium text-muted transition hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:text-muted"
            >
              <ResetIcon size={14} /> Reset to {presetById(state.presetId).name}
            </button>
          </div>
        </div>
      </SidePanel>

      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-2">
          <input
            aria-label="Chart title"
            value={title}
            maxLength={MAX_TEXT}
            onChange={(e) => setState((s) => ({ ...s, title: e.target.value }))}
            className="h-9 min-w-40 flex-1 rounded-lg border border-transparent bg-transparent px-2.5 text-sm font-medium text-ink hover:border-line focus:border-line-strong"
          />
          {/* The same theme menu as a chart card's toolbar: a native select with the mode's glyph. */}
          <div className="relative shrink-0 text-muted transition hover:text-ink">
            {mode === "light" ? (
              <SunIcon size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
            ) : (
              <MoonIcon size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
            )}
            <select
              aria-label="Preview theme"
              title="Preview theme"
              value={mode}
              onChange={(e) => setState((s) => ({ ...s, mode: e.target.value === "light" ? "light" : "dark" }))}
              className="h-9 cursor-pointer appearance-none rounded-lg border border-control-line bg-control pl-8 pr-7 text-xs font-medium text-ink transition hover:border-muted hover:bg-control-hover"
            >
              <option value="dark">Nova Dark</option>
              <option value="light">Nova Light</option>
            </select>
            <ChevronDownIcon size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
          </div>
          <div className="relative">
          <button
            type="button"
            onClick={() => copy(window.location.href, "link")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
          >
            {copied === "link" ? <CheckIcon size={14} className="text-accent" /> : <LinkIcon size={14} />}
            {copied === "link" ? "Copied" : "Share"}
          </button>
          {shareLink && (
            <div className="absolute right-0 top-full z-20 mt-2 w-80 rounded-lg border border-line bg-surface p-3 shadow-[var(--shadow-raised)]">
              <label className="text-xs text-muted" htmlFor="share-link">
                Copy this link
              </label>
              <input
                id="share-link"
                readOnly
                autoFocus
                value={shareLink}
                onFocus={(e) => e.target.select()}
                onBlur={() => setShareLink(null)}
                className="mt-1.5 h-8 w-full rounded-md border border-line bg-surface2 px-2 font-mono text-xs text-ink"
              />
            </div>
          )}
          </div>
          <button
            type="button"
            onClick={() => setConfirming("all")}
            disabled={!anythingChanged}
            title={anythingChanged ? "Start over with the default theme and the sample chart" : "Nothing to reset yet"}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:text-muted"
          >
            <ResetIcon size={14} /> Reset
          </button>
          <button
            type="button"
            onClick={openPanel}
            aria-expanded={panelOpen}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-ink transition hover:border-line-strong lg:hidden"
          >
            <SlidersIcon size={14} /> Customize
          </button>
          <button
            type="button"
            onClick={() => setCodeOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-semibold text-white transition hover:bg-brand2"
          >
            <CodeIcon size={14} /> Get code
          </button>
        </div>

        {/* Every type fits without scrolling: a few rows on narrow screens, one full row on wide ones. */}
        <div
          role="radiogroup"
          aria-label="Chart type"
          // One Tab stop, on the type chosen; the arrow keys choose the type beside it.
          onKeyDown={arrowKeys({ kind: "radios", ids: TYPE_IDS, chosen: type, choose: (id) => setState((s) => ({ ...s, type: id })) })}
          className="grid grid-cols-4 gap-1 sm:grid-cols-6 xl:grid-cols-[repeat(var(--types),minmax(0,1fr))]"
          style={{ "--types": CHART_TYPES.length } as CSSProperties}
        >
          {CHART_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={type === t.id}
              tabIndex={type === t.id ? 0 : -1}
              onClick={() => setState((s) => ({ ...s, type: t.id }))}
              className={cn(
                "flex min-w-0 flex-col items-center justify-start gap-1 rounded-lg border px-1 py-1.5 text-center text-[11px] font-medium leading-tight transition",
                type === t.id ? "border-brand bg-brand/10 text-ink" : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink",
              )}
            >
              <MiniGlyph type={t.glyph} className="h-4 w-7 shrink-0" />
              {t.label}
            </button>
          ))}
        </div>

        <div ref={previewRef} className="scroll-mt-[72px] overflow-hidden rounded-xl border border-line" style={{ background: surface.background }}>
          <div role="img" aria-label={`${title}, ${type} chart preview`} className="h-[340px] p-2 sm:h-[440px]">
            <FusionRender key={`main-${chartKey}-${type}`} packs={PACKS} type={aliasFor(type)} width="100%" height="100%" dataFormat="json" dataSource={main} />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {companions.map((c) => (
            <div key={c} className="overflow-hidden rounded-xl border border-line" style={{ background: surface.background }}>
              <div role="img" aria-label={`Theme preview on a ${c} chart`} className="h-[230px] p-1">
                <FusionRender
                  key={`${c}-${chartKey}`}
                  packs={PACKS}
                  type={aliasFor(c)}
                  width="100%"
                  height="100%"
                  dataFormat="json"
                  dataSource={dataSourceFor(c, data, { ...attrs, captionFontSize: String(theme.fontSize + 1) }, CHART_TYPES.find((x) => x.id === c)?.label ?? "")}
                />
              </div>
            </div>
          ))}
        </div>

        <section aria-labelledby="builder-data" className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="border-b border-line px-4 py-2.5">
            <h2 id="builder-data" className="text-sm font-medium text-ink">
              Data
            </h2>
          </div>
          <div className="p-3">
            <DataGrid data={data} onChange={(d) => setState((s) => ({ ...s, data: d }))} />
          </div>
        </section>
      </div>
      {codeOpen && <CodeDrawer input={exportInput} onClose={() => setCodeOpen(false)} />}
      <ConfirmDialog
        open={confirming !== null}
        title={confirming === "all" ? "Start over?" : `Reset to ${presetById(state.presetId).name}?`}
        message={
          confirming === "all"
            ? "Your theme and chart go back to the defaults. This can't be undone, so copy the share link first if you want to keep them."
            : "Your changes to this style are cleared. This can't be undone."
        }
        confirmLabel={confirming === "all" ? "Start over" : "Reset"}
        onConfirm={confirmReset}
        onCancel={() => setConfirming(null)}
      />
    </div>
  );
}

function PresetButton({ preset, mode, active, onPick, wide = false }: { preset: Preset; mode: Mode; active: boolean; onPick: () => void; wide?: boolean }) {
  const colors = paletteFor(preset.theme, mode);
  const bg = preset.theme.surfaces[mode].background;
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onPick}
      className={cn("w-full rounded-lg border p-2 text-left transition", active ? "border-brand ring-1 ring-brand" : "border-line hover:border-line-strong")}
    >
      <span className="flex h-4 overflow-hidden rounded" style={{ background: bg }}>
        {colors.slice(0, wide ? 6 : 5).map((c, i) => (
          <span key={`${c}-${i}`} className="flex-1" style={{ background: c }} />
        ))}
      </span>
      <span className="mt-1.5 block truncate text-xs font-medium text-ink">{preset.name}</span>
    </button>
  );
}
