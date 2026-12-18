// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createShell } from './dom';
import { COLOR_PROPERTIES, LENS_CSS, PALETTES, adoptStyles } from './styles';
import type { Palette } from './styles';
import { CHART_PALETTES, FONTS } from './tokens';
import { contrast } from './__fixtures__/harness';

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(ShadowRoot.prototype, 'adoptedStyleSheets');
  document.head.replaceChildren();
  document.body.replaceChildren();
});

describe('default colors', () => {
  const surfaces: (keyof Palette)[] = ['surface', 'surfaceSubtle', 'highlight', 'warningSurface'];

  it.each(['light', 'dark'] as const)('%s theme: text is at least 4.5:1 on every surface', (theme) => {
    const palette = PALETTES[theme];
    for (const surface of surfaces) {
      expect(contrast(palette.text, palette[surface]), `text on ${surface}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(palette.textMuted, palette[surface]), `muted text on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(palette.accentText, palette.accent), 'text on accent').toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.warning, palette.warningSurface), 'warning text').toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.warning, palette.surface), 'warning text on surface').toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.warning, palette.surfaceSubtle), 'warning text on subtle').toBeGreaterThanOrEqual(4.5);
  });

  it.each(['light', 'dark'] as const)('%s theme: control borders and focus rings are at least 3:1', (theme) => {
    const palette = PALETTES[theme];
    for (const surface of ['surface', 'surfaceSubtle'] as const) {
      expect(contrast(palette.controlBorder, palette[surface]), `control border on ${surface}`).toBeGreaterThanOrEqual(3);
      expect(contrast(palette.focus, palette[surface]), `focus ring on ${surface}`).toBeGreaterThanOrEqual(3);
    }
    expect(contrast(palette.focus, palette.highlight), 'focus ring on highlight').toBeGreaterThanOrEqual(3);
  });
});

describe('chart colours', () => {
  it.each(['light', 'dark'] as const)('%s theme: marks, text and the axis line stand out from the surface', (theme) => {
    const chart = CHART_PALETTES[theme];
    expect(chart.surface).toBe(PALETTES[theme].surface);
    // Every series colour is a mark: 3:1 against the surface.
    for (const color of chart.series) expect(contrast(color, chart.surface), color).toBeGreaterThanOrEqual(3);
    expect(contrast(chart.text, chart.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(chart.textMuted, chart.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(chart.tooltipText, chart.tooltipSurface)).toBeGreaterThanOrEqual(4.5);
    // Gridlines recede: visible, but well below the marks.
    expect(contrast(chart.grid, chart.surface)).toBeLessThan(1.6);
    expect(contrast(chart.baseline, chart.surface)).toBeGreaterThan(contrast(chart.grid, chart.surface));
  });

  it('keeps a fixed series order of the same length in both themes', () => {
    expect(CHART_PALETTES.light.series.length).toBe(CHART_PALETTES.dark.series.length);
    expect(new Set(CHART_PALETTES.light.series).size).toBe(CHART_PALETTES.light.series.length);
  });
});

describe('one set of tokens', () => {
  const read = (path: string): string => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
  const demoTokens = read('../../demo/tokens.css');
  const demoCharts = read('../../demo/charts.js');

  /** The declarations of the first rule whose selector is exactly `selector`. */
  function block(source: string, selector: string): Record<string, string> {
    const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
    const start = css.indexOf(`${selector} {`);
    expect(start, selector).toBeGreaterThanOrEqual(0);
    const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
    return Object.fromEntries(
      body
        .split(';')
        .map((line) => line.trim())
        .filter((line) => line.startsWith('--'))
        .map((line) => [line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim()]),
    );
  }
  const NAMES: Record<string, keyof Palette> = {
    '--lens-surface': 'surface',
    '--lens-surface-subtle': 'surfaceSubtle',
    '--lens-text': 'text',
    '--lens-text-muted': 'textMuted',
    '--lens-border': 'border',
    '--lens-control-border': 'controlBorder',
    '--lens-accent': 'accent',
    '--lens-accent-text': 'accentText',
    '--lens-focus': 'focus',
    '--lens-warning': 'warning',
    '--lens-warning-surface': 'warningSurface',
    '--lens-highlight': 'highlight',
  };

  it('demo/tokens.css carries the same colours and fonts as the SDK, in both themes', () => {
    const light = block(demoTokens, ':root');
    const dark = block(demoTokens, ':root[data-theme="dark"]');
    const system = block(demoTokens, '  :root:not([data-theme="light"])');
    for (const [name, key] of Object.entries(NAMES)) {
      expect(light[name], name).toBe(PALETTES.light[key]);
      expect(dark[name], name).toBe(PALETTES.dark[key]);
      expect(system[name], name).toBe(PALETTES.dark[key]);
    }
    expect(light['--lens-font']).toBe(FONTS.sans);
    expect(light['--lens-font-display']).toBe(FONTS.display);
    expect(light['--lens-font-mono']).toBe(FONTS.mono);
    expect(demoTokens).not.toMatch(/url\(|@import|@font-face/);
  });

  it('the demo dresses host charts in the same chart colours', () => {
    for (const theme of ['light', 'dark'] as const) {
      const chart = CHART_PALETTES[theme];
      for (const color of [chart.surface, chart.text, chart.textMuted, chart.grid, chart.baseline, ...chart.series]) {
        expect(demoCharts, `${theme} ${color}`).toContain(`'${color.slice(1)}'`);
      }
    }
    expect(demoCharts).not.toMatch(/theme:\s*['"]fusion['"]/);
  });
});

describe('stylesheet', () => {
  it('exposes every color as a --fusionlens- custom property with a default in both themes', () => {
    for (const key of Object.keys(COLOR_PROPERTIES) as (keyof Palette)[]) {
      const property = COLOR_PROPERTIES[key];
      expect(property.startsWith('--fusionlens-')).toBe(true);
      expect(LENS_CSS).toContain(`var(${property}, ${PALETTES.light[key]})`);
      expect(LENS_CSS).toContain(`var(${property}, ${PALETTES.dark[key]})`);
    }
    for (const property of [
      '--fusionlens-font',
      '--fusionlens-font-display',
      '--fusionlens-font-mono',
      '--fusionlens-font-size',
      '--fusionlens-radius',
      '--fusionlens-space',
      '--fusionlens-panel-width',
      '--fusionlens-modal-width',
      '--fusionlens-z-index',
      '--fusionlens-entry-top',
      '--fusionlens-entry-right',
      '--fusionlens-entry-z-index',
    ]) {
      expect(LENS_CSS).toContain(`var(${property},`);
    }
  });

  it('only ever sets custom properties with the private --fl- prefix', () => {
    const declared = LENS_CSS.match(/(?<![\w(-])--[\w-]+(?=\s*:)/g) ?? [];
    expect(declared.length).toBeGreaterThan(0);
    expect(declared.every((name) => name.startsWith('--fl-'))).toBe(true);
  });

  it('covers narrow screens, coarse pointers, reduced motion, forced colors and focus rings', () => {
    expect(LENS_CSS).toContain('@media (max-width: 640px)');
    expect(LENS_CSS).toMatch(/@media \(pointer: coarse\)[\s\S]*?min-height: 44px/);
    expect(LENS_CSS).toContain('@media (prefers-reduced-motion: reduce)');
    expect(LENS_CSS).toContain('@media (forced-colors: active)');
    expect(LENS_CSS).toContain(':focus-visible');
    expect(LENS_CSS).toContain('min(var(--fusionlens-panel-width, 440px), 100vw)');
    expect(LENS_CSS).toContain('@media (hover: hover) and (pointer: fine)');
    // Motion is opt-in: every animation and transition sits in a no-preference block.
    const outside = LENS_CSS.replace(/@media \(prefers-reduced-motion: no-preference\)[^{]*\{[\s\S]*?\n\}\n/g, '');
    expect(outside).not.toMatch(/^\s*(animation|transition)(-name)?:(?! none)/m);
    expect(outside).not.toContain('@keyframes');
  });

  it('loads nothing from the network and no external resources', () => {
    expect(LENS_CSS).not.toMatch(/url\(|@import|@font-face|expression\(/);
  });

  it('uses system font stacks only, with an editorial serif for the verified sentence', () => {
    expect(LENS_CSS).toContain(`var(--fusionlens-font-display, ${FONTS.display})`);
    expect(FONTS.display.endsWith('serif')).toBe(true);
    expect(FONTS.sans.endsWith('sans-serif')).toBe(true);
    expect(LENS_CSS).toMatch(/\.fl-headline \{[^}]*font-family: var\(--fl-font-display\)/);
  });

  it('falls back to a style element in the shadow root, never in the page', () => {
    const shell = createShell(document, 'view');
    const styles = shell.shadow.querySelectorAll('style');
    expect(styles.length).toBe(1);
    expect(styles[0]?.textContent).toBe(LENS_CSS);
    expect(document.querySelector('style')).toBeNull();
    expect(shell.host.hasAttribute('style')).toBe(false);
  });

  it("carries the page's CSP nonce on the fallback style element", () => {
    const script = document.createElement('script');
    script.setAttribute('nonce', 'abc123');
    document.head.append(script);
    const shell = createShell(document, 'view');
    expect(shell.shadow.querySelector('style')?.getAttribute('nonce')).toBe('abc123');
  });

  it('adopts one shared constructable stylesheet per document when it can', () => {
    const adopted = new WeakMap<ShadowRoot, CSSStyleSheet[]>();
    Object.defineProperty(ShadowRoot.prototype, 'adoptedStyleSheets', {
      configurable: true,
      get(this: ShadowRoot) {
        return adopted.get(this) ?? [];
      },
      set(this: ShadowRoot, sheets: CSSStyleSheet[]) {
        adopted.set(this, sheets);
      },
    });
    const view = document.defaultView as Window & typeof globalThis;
    const replace = vi.spyOn(view.CSSStyleSheet.prototype, 'replaceSync').mockImplementation(() => undefined);

    const one = document.createElement('div').attachShadow({ mode: 'open' });
    const two = document.createElement('div').attachShadow({ mode: 'open' });
    adoptStyles(one, document);
    adoptStyles(two, document);

    expect(one.querySelector('style')).toBeNull();
    expect(two.querySelector('style')).toBeNull();
    expect(adopted.get(one)?.length).toBe(1);
    expect(adopted.get(two)?.[0]).toBe(adopted.get(one)?.[0]);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith(LENS_CSS);
  });
});
