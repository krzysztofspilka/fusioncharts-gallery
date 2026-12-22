"use client";

import { copyText } from "@/lib/clipboard";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ACCESSIBLE_PRESETS, DEFAULT_PRESET, FONTS, paletteFor, PRESETS, presetById, type Density, type LegendPosition, type Mode, type Preset, type Theme } from "@/lib/builder/presets";
import { assess, colorMatrixValues, MIN_CONTRAST, VISIONS, type Vision } from "@/lib/builder/a11y";
import { generatePalette, HARMONIES, isHex, type Harmony } from "@/lib/builder/palette";
import { aliasFor, CHART_TYPES, dataSourceFor, SAMPLE_DATA, themeAttrs, themeName, type BuilderData, type BuilderType, type ExportInput } from "@/lib/builder/theme";
import { cn } from "@/lib/cn";
import { FusionRender } from "@/components/FusionRender";
import { useTheme } from "@/components/theme";
import { MiniGlyph } from "@/components/MiniGlyph";
import { CheckIcon, CodeIcon, LinkIcon, ResetIcon, SlidersIcon } from "@/components/Icon";
import { SidePanel } from "@/components/SidePanel";
import { ColorField, Label, Section, Segmented, Slider, Switch } from "@/components/builder/controls";
import { CodeDrawer } from "@/components/builder/CodeDrawer";
import { DataGrid } from "@/components/builder/DataGrid";

interface State {
  presetId: string;
  theme: Theme;
  type: BuilderType;
  data: BuilderData;
  title: string;
  mode: Mode;
}

const PACKS: ("charts" | "powercharts")[] = ["charts", "powercharts"];

const DEFAULT_TITLE = "Quarterly sales";

interface Shared {
  p?: string;
  m?: Mode;
  y?: BuilderType;
  t?: string;
  d?: BuilderData;
  h?: Partial<Theme>;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

function encodeState(state: State): string {
  const preset = presetById(state.presetId).theme;
  const diff = Object.fromEntries(
    Object.entries(state.theme).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(preset[k as keyof Theme])),
  ) as Partial<Theme>;
  const shared: Shared = {
    p: state.presetId,
    m: state.mode,
    ...(state.type !== "column" ? { y: state.type } : {}),
    ...(state.title !== DEFAULT_TITLE ? { t: state.title } : {}),
    ...(JSON.stringify(state.data) !== JSON.stringify(SAMPLE_DATA) ? { d: state.data } : {}),
    ...(Object.keys(diff).length ? { h: diff } : {}),
  };
  return toBase64Url(JSON.stringify(shared));
}

/** A fresh editor: the default theme on the sample chart, previewed in the site's own mode. */
function defaultState(siteMode: Mode): State {
  return { presetId: DEFAULT_PRESET.id, theme: DEFAULT_PRESET.theme, type: "column", data: SAMPLE_DATA, title: DEFAULT_TITLE, mode: siteMode };
}

function initialState(siteMode: Mode): State {
  const fallback = defaultState(siteMode);
  if (typeof window === "undefined" || !window.location.hash.startsWith("#s=")) return fallback;
  try {
    const shared = JSON.parse(fromBase64Url(window.location.hash.slice(3))) as Shared;
    const preset = presetById(shared.p ?? DEFAULT_PRESET.id);
    return {
      presetId: preset.id,
      theme: { ...preset.theme, ...shared.h },
      type: shared.y ?? "column",
      data: shared.d ?? SAMPLE_DATA,
      title: shared.t ?? DEFAULT_TITLE,
      mode: shared.m ?? siteMode,
    };
  } catch {
    return fallback;
  }
}

const COMPANIONS: BuilderType[] = ["line", "column", "doughnut", "area", "bar"];

export default function ChartBuilder() {
  const { mode: siteMode } = useTheme();
  const [state, setState] = useState<State>(() => initialState(siteMode));
  const [brand, setBrand] = useState("#6d4bff");
  const [harmony, setHarmony] = useState<Harmony>("vibrant");
  const [codeOpen, setCodeOpen] = useState(false);
  const [styleTab, setStyleTab] = useState<"styles" | "accessible">(() => (presetById(state.presetId).vision ? "accessible" : "styles"));
  const [vision, setVision] = useState<Vision>("normal");
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  function openPanel() {
    setPanelOpen(true);
    previewRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  const { theme, mode, type, data, title } = state;
  const surface = theme.surfaces[mode];
  const attrs = useMemo(() => themeAttrs(theme, mode), [theme, mode]);
  const main = useMemo(() => dataSourceFor(type, data, attrs, title), [type, data, attrs, title]);
  const companions = COMPANIONS.filter((c) => c !== type).slice(0, 3);
  const name = themeName(`my ${presetById(state.presetId).name}${mode === "dark" ? " dark" : ""}`);
  const exportInput = useMemo<ExportInput>(() => ({ theme, mode, type, data, title, name }), [theme, mode, type, data, title, name]);

  useEffect(() => {
    const url = `${window.location.pathname}#s=${encodeState(state)}`;
    window.history.replaceState(null, "", url);
  }, [state]);

  const setTheme = (patch: Partial<Theme>) => setState((s) => ({ ...s, theme: { ...s.theme, ...patch } }));
  /** The side panel's reset: undo your tweaks to the chosen preset. */
  const resetSettings = () => setState((s) => ({ ...s, theme: presetById(s.presetId).theme }));
  /** The toolbar's reset: start over with the default theme, preview mode, vision and sample chart. */
  const resetAll = () => {
    setState(defaultState(siteMode));
    setVision("normal");
    setStyleTab("styles");
    setBrand("#6d4bff");
    setHarmony("vibrant");
  };
  const palette = paletteFor(theme, mode);
  const setPalette = (next: string[]) =>
    setState((s) => ({ ...s, theme: mode === "dark" && s.theme.darkPalette ? { ...s.theme, darkPalette: next } : { ...s.theme, palette: next } }));
  const pickPreset = (p: Preset) => {
    setState((s) => ({ ...s, presetId: p.id, theme: p.theme }));
    setVision(p.vision ?? "normal");
  };
  const previewFilter = vision === "normal" ? undefined : `url(#cvd-${vision})`;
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
                <p className="text-xs leading-5 text-muted">Each palette passes WCAG 1.4.11 contrast and stays distinguishable for its condition</p>
                {ACCESSIBLE_PRESETS.map((p) => (
                  <PresetButton key={p.id} preset={p} mode={mode} active={state.presetId === p.id} onPick={() => pickPreset(p)} wide />
                ))}
              </div>
            )}
          </div>

          <div className="border-b border-line p-4">
            <Label>Or generate from a colour</Label>
            <div className="mt-2.5 flex items-center gap-2">
              <input type="color" aria-label="Brand colour" value={brand} onChange={(e) => setBrand(e.target.value)} className="h-9 w-9 cursor-pointer rounded-lg border border-line bg-transparent p-0.5" />
              <input
                aria-label="Brand colour hex"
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

          <Section title="Colours" defaultOpen>
            <div className="grid grid-cols-8 gap-1.5">
              {palette.map((c, i) => (
                <input
                  key={i}
                  type="color"
                  aria-label={`Series colour ${i + 1}`}
                  value={c}
                  onChange={(e) => setPalette(palette.map((p, j) => (j === i ? e.target.value : p)))}
                  className="h-8 w-full cursor-pointer rounded border border-line bg-transparent p-0"
                />
              ))}
            </div>
            <A11yCheck palette={palette} background={surface.background} />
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
            <Switch label="Gradient fill" checked={theme.gradient} onChange={(gradient) => setTheme({ gradient })} />
            <Switch label="Plot borders" checked={theme.border} onChange={(border) => setTheme({ border })} />
            <Slider label="Line width" value={theme.lineWidth} min={1} max={5} step={0.5} suffix="px" onChange={(lineWidth) => setTheme({ lineWidth })} />
            <Switch label="Point markers" checked={theme.anchors} onChange={(anchors) => setTheme({ anchors })} />
            <Slider label="Marker size" value={theme.anchorRadius} min={2} max={8} suffix="px" onChange={(anchorRadius) => setTheme({ anchorRadius })} />
          </Section>

          <Section title="Grid">
            <Switch label="Horizontal lines" checked={theme.gridH} onChange={(gridH) => setTheme({ gridH })} />
            <Switch label="Vertical lines" checked={theme.gridV} onChange={(gridV) => setTheme({ gridV })} />
            <Switch label="Dashed" checked={theme.gridDashed} onChange={(gridDashed) => setTheme({ gridDashed })} />
            <Slider label="Grid opacity" value={theme.gridAlpha} min={4} max={40} suffix="%" onChange={(gridAlpha) => setTheme({ gridAlpha })} />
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
              onClick={resetSettings}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-medium text-muted transition hover:border-line-strong hover:text-ink"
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
            onChange={(e) => setState((s) => ({ ...s, title: e.target.value }))}
            className="h-9 min-w-40 flex-1 rounded-lg border border-transparent bg-transparent px-2.5 text-sm font-medium text-ink hover:border-line focus:border-line-strong"
          />
          <select
            aria-label="Simulate vision"
            value={vision}
            onChange={(e) => setVision(e.target.value as Vision)}
            className="h-9 rounded-lg border border-line bg-surface2 px-2 text-xs text-ink"
          >
            {VISIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.id === "normal" ? "Simulate vision" : v.label}
              </option>
            ))}
          </select>
          <Segmented<Mode>
            label="Preview mode"
            value={mode}
            options={[
              { id: "light", label: "Light" },
              { id: "dark", label: "Dark" },
            ]}
            onChange={(m) => setState((s) => ({ ...s, mode: m }))}
          />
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
            onClick={resetAll}
            title="Start over with the default theme and the sample chart"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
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

        <div role="radiogroup" aria-label="Chart type" className="flex gap-1.5 overflow-x-auto pb-1">
          {CHART_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={type === t.id}
              onClick={() => setState((s) => ({ ...s, type: t.id }))}
              className={cn(
                "flex shrink-0 flex-col items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium transition",
                type === t.id ? "border-brand bg-brand/10 text-ink" : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink",
              )}
            >
              <MiniGlyph type={t.glyph} className="h-5 w-8" />
              {t.label}
            </button>
          ))}
        </div>

        <CvdFilters />
        <div ref={previewRef} className="scroll-mt-[72px] overflow-hidden rounded-xl border border-line" style={{ background: surface.background, filter: previewFilter }}>
          <div role="img" aria-label={`${title}, ${type} chart preview`} className="h-[340px] p-2 sm:h-[440px]">
            <FusionRender key={`main-${chartKey}-${type}`} packs={PACKS} type={aliasFor(type)} width="100%" height="100%" dataFormat="json" dataSource={main} />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {companions.map((c) => (
            <div key={c} className="overflow-hidden rounded-xl border border-line" style={{ background: surface.background, filter: previewFilter }}>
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
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <h2 id="builder-data" className="text-sm font-medium text-ink">
              Data
            </h2>
            <button type="button" onClick={() => setCodeOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline">
              <CodeIcon size={14} /> Get code
            </button>
          </div>
          <div className="p-3">
            <DataGrid data={data} onChange={(d) => setState((s) => ({ ...s, data: d }))} />
          </div>
        </section>
      </div>
      {codeOpen && <CodeDrawer input={exportInput} onClose={() => setCodeOpen(false)} />}
    </div>
  );
}

function PresetButton({ preset, mode, active, onPick, wide = false }: { preset: Preset; mode: Mode; active: boolean; onPick: () => void; wide?: boolean }) {
  const colors = paletteFor(preset.theme, mode);
  const bg = preset.theme.surfaces[mode].background;
  const verified = (preset.checks ?? []).length > 0 && (preset.checks ?? []).every((v) => {
    const r = assess(colors, bg, v);
    return r.passesContrast && r.passesDistinct;
  });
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
      <span className="mt-1.5 flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium text-ink">{preset.name}</span>
        {verified && <span className="shrink-0 font-mono text-[10px] text-ok">WCAG ✓</span>}
      </span>
      {preset.note && <span className="mt-0.5 block truncate text-[11px] text-dim">{preset.note}</span>}
    </button>
  );
}

const CHECKED: Vision[] = ["protanopia", "deuteranopia", "tritanopia", "achromatopsia"];

function A11yCheck({ palette, background }: { palette: string[]; background: string }) {
  const base = assess(palette, background, "normal");
  return (
    <div className="rounded-lg border border-line bg-surface2 p-2.5">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">Accessibility check</p>
      <dl className="mt-1.5 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted">Contrast vs background</dt>
        <dd className={base.minContrast >= MIN_CONTRAST ? "text-ok" : "text-bad"}>
          {base.minContrast.toFixed(1)}:1 {base.minContrast >= MIN_CONTRAST ? "✓" : "✗"}
        </dd>
        {CHECKED.map((v) => {
          const r = assess(palette, background, v);
          return (
            <Fragment key={v}>
              <dt className="text-muted">{VISIONS.find((x) => x.id === v)?.label}</dt>
              <dd className={r.passesDistinct ? "text-ok" : "text-bad"}>{r.passesDistinct ? "Distinct ✓" : "Clashes ✗"}</dd>
            </Fragment>
          );
        })}
      </dl>
    </div>
  );
}

function CvdFilters() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        {VISIONS.filter((v) => v.id !== "normal").map((v) => (
          <filter key={v.id} id={`cvd-${v.id}`} colorInterpolationFilters="linearRGB">
            <feColorMatrix type="matrix" values={colorMatrixValues(v.id) ?? ""} />
          </filter>
        ))}
      </defs>
    </svg>
  );
}
