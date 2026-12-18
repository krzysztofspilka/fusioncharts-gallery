import { describe, expect, it } from 'vitest';
import clipboard from './clipboard.ts?raw';
import dom from './dom.ts?raw';
import entry from './entry.ts?raw';
import contextmenu from './contextmenu.ts?raw';
import figures from './figures.ts?raw';
import float from './float.ts?raw';
import icons from './icons.ts?raw';
import index from './index.ts?raw';
import inline from './inline.ts?raw';
import investigation from './investigation.ts?raw';
import panel from './panel.ts?raw';
import save from './save.ts?raw';
import sections from './sections.ts?raw';
import sort from './sort.ts?raw';
import styles from './styles.ts?raw';
import table from './table.ts?raw';
import theme from './theme.ts?raw';
import toolbar from './toolbar.ts?raw';
import toolbarConfig from './toolbar-config.ts?raw';
import strings from './strings.ts?raw';
import workspace from './workspace.ts?raw';
import tokens from './tokens.ts?raw';
import chat from './chat.ts?raw';
import chatStyles from './chat-styles.ts?raw';
import aiContract from '../ai/contract.ts?raw';
import aiConversation from '../ai/conversation.ts?raw';
import aiDescribe from '../ai/describe.ts?raw';
import aiDock from '../ai/dock.ts?raw';
import aiGuard from '../ai/guard.ts?raw';
import aiIndex from '../ai/index.ts?raw';
import aiTools from '../ai/tools.ts?raw';
import aiTransport from '../ai/transport.ts?raw';
import stripRoom from '../sdk/strip-room.ts?raw';
import chartImage from '../sdk/chart-image.ts?raw';
import kind from './kind.ts?raw';

const sources: Record<string, string> = {
  clipboard,
  contextmenu,
  figures,
  float,
  icons,
  dom,
  entry,
  index,
  inline,
  investigation,
  panel,
  save,
  sections,
  sort,
  styles,
  table,
  theme,
  tokens,
  toolbar,
  toolbarConfig,
  strings,
  workspace,
  chat,
  chatStyles,
  aiContract,
  aiConversation,
  aiDescribe,
  aiDock,
  aiGuard,
  aiIndex,
  aiTools,
  aiTransport,
  stripRoom,
  chartImage,
  kind,
};

/**
 * Stated exceptions to the rule against inline styles. The chat docked on the left moves the
 * chart's container aside through the CSSOM (allowed under style-src 'self': it is not an
 * inline style attribute in markup), and puts it back on close.
 */
const STYLE_EXCEPTIONS: Readonly<Record<string, readonly string[]>> = {
  aiDock: [".style.removeProperty('margin-left')", ".style.setProperty('margin-left'"],
  // A toolbar strip on the left moves the chart over the same way, and puts it back.
  stripRoom: [".style.removeProperty('margin-left')", ".style.setProperty('margin-left'", ".style.removeProperty('margin-left')"],
};

/** Source with comments removed, so the rules below are about code, not prose. */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

describe('the UI module keeps to a strict Content-Security-Policy', () => {
  it.each(Object.keys(sources))('%s.ts', (name) => {
    const text = code(sources[name] as string);
    expect(text.length).toBeGreaterThan(0);
    // No HTML parsing of any string.
    expect(text).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|DOMParser|createContextualFragment|srcdoc/);
    // No code from strings.
    expect(text).not.toMatch(/\beval\s*\(|new Function\b|setTimeout\(\s*['"`]|setInterval\(\s*['"`]/);
    // No inline styles and no inline event handlers, beyond the stated exceptions.
    const allowed = STYLE_EXCEPTIONS[name] ?? [];
    expect((text.match(/\.style\b[^,;]*/g) ?? []).map((use) => allowed.find((exception) => use.startsWith(exception)) ?? use)).toEqual(
      allowed.length === 0 ? [] : expect.arrayContaining([...allowed]),
    );
    expect((text.match(/\.style\b/g) ?? []).length).toBe(allowed.length);
    expect(text).not.toMatch(/cssText|setAttribute\(\s*['"]style['"]|setAttribute\(\s*['"]on/);
    // No network, storage or telemetry.
    expect(text).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|document\.cookie/);
    // No drawing: charts belong to FusionCharts. Icons are the one place that builds SVG; the
    // chart's picture names "svg" as a file format FusionCharts writes, and draws nothing itself.
    if (name !== 'icons' && name !== 'chartImage') expect(text).not.toMatch(/createElementNS|['"]svg['"]|['"]canvas['"]|getContext\(/);
    if (name === 'chartImage') expect(text).not.toMatch(/createElementNS|['"]canvas['"]|getContext\(/);
    expect(text).not.toMatch(/['"]canvas['"]|getContext\(/);
  });

  it('adds listeners to nothing outside its own elements, with seven stated exceptions', () => {
    const all = Object.values(sources).map(code).join('\n');
    // 1. The theme media query.
    expect(all.match(/query\.addEventListener\(/g)?.length).toBe(1);
    expect(all.match(/query\.removeEventListener\(/g)?.length).toBe(1);
    // 2. In hover mode, Escape hides the actions while the pointer is over the chart
    //    (WCAG 1.4.13). The entry listens on the document for that key only, only while
    //    the pointer is there, and takes nothing from the page.
    // 3. While a toolbar menu, tooltip or confirmation floats in the top layer, the window's
    //    scroll (passive) and resize keep it on its control. They are added when something
    //    opens and removed when nothing floats any more, and on destroy.
    // 4. While a toolbar tooltip is up, Escape on the page takes it away (WCAG 1.4.13),
    //    taking nothing from the page.
    // 5. While a toolbar menu or form is open, a press anywhere else closes it. The listener
    //    is passive in effect: it never prevents the press, which still reaches the page.
    // 6. While a subject is full screen, the toolbar hears when the browser ends it (Escape).
    // 7. While the AI chat is docked beside a chart (src/ai/dock.ts), a scroll anywhere
    //    (capture, passive) keeps it beside the chart; it is removed when the dock closes.
    const outside = /\b(doc|document|view|window|globalThis|body)\.(add|remove)EventListener\([^)]*\)/g;
    expect(all.match(outside)).toEqual([
      "doc.addEventListener('keydown', onPageEscape)",
      "doc.removeEventListener('keydown', onPageEscape)",
      "view.addEventListener('scroll', follow.run, FOLLOW)",
      "view.addEventListener('resize', follow.run)",
      "view.removeEventListener('scroll', follow.run, FOLLOW)",
      "view.removeEventListener('resize', follow.run)",
      "doc.addEventListener('keydown', onTipEscape)",
      "doc.removeEventListener('keydown', onTipEscape)",
      "doc.removeEventListener('pointerdown', onOutside, true)",
      "doc.addEventListener('pointerdown', onOutside, true)",
      "doc.removeEventListener('fullscreenchange', onFullscreenChange)",
      "doc.addEventListener('fullscreenchange', onFullscreenChange)",
      "doc.removeEventListener('fullscreenchange', onFullscreenChange)",
      "doc.removeEventListener('fullscreenchange', onFullscreenChange)",
      "doc.addEventListener('scroll', schedule, { capture: true, passive: true })",
      "doc.removeEventListener('scroll', schedule, { capture: true })",
    ]);
    const toolbarSource = code(sources.toolbar as string);
    expect(toolbarSource).not.toMatch(/onOutside = [\s\S]{0,400}(preventDefault|stopPropagation)\(/);
    expect(code(sources.entry as string)).not.toMatch(/onPageEscape[\s\S]{0,400}(preventDefault|stopPropagation)\(/);
    const toolbarCode = code(sources.toolbar as string);
    expect(toolbarCode).not.toMatch(/onTipEscape = [\s\S]{0,200}(preventDefault|stopPropagation)\(/);
    expect(toolbarCode).toMatch(/const FOLLOW: AddEventListenerOptions = \{ capture: true, passive: true \}/);
  });

  it('reaches the network only from the AI transport, which calls the host\'s own endpoint or function', () => {
    const users = Object.entries(sources).filter(([, source]) => /\bfetch\b|XMLHttpRequest/.test(code(source))).map(([name]) => name);
    expect(users).toEqual(['aiTransport']);
  });

  it('measures and observes, but never styles, the host container', () => {
    const text = code(sources.entry as string);
    expect(text).toMatch(/getBoundingClientRect\(/);
    expect(text).not.toMatch(/container\.(classList|className|setAttribute|style|append\((?!host))/);
  });

  it('icons are fixed signs: constant paths, no data, hidden from assistive technology', () => {
    const text = code(sources.icons as string);
    // One function, taking the document and a name: nothing a caller passes is drawn.
    expect(text.match(/export function \w+\(([^)]*)\)/g)).toEqual(['export function icon(doc: Document, name: IconName)']);
    expect(text).toContain("setAttribute('aria-hidden', 'true')");
    expect(text).not.toMatch(/Math\.|\bfor\s*\(|\.map\(|rect|circle|polyline|<svg/);
  });

  it('page geometry reaches the stylesheet through a stylesheet, as lengths only', () => {
    const text = code(sources.dom as string);
    expect(text).toMatch(/Number\.isFinite\(value\)/);
    expect(text).toMatch(/--fl-\$\{name\}: \$\{Math\.round\(value\)\}px;/);
  });
});
