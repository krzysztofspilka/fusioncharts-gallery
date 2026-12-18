import { describe, expect, it } from 'vitest';
import type { ToolbarCustomItem } from '../types';
import { createStrings, DEFAULT_STRINGS, fill, unknownStringKeys } from './strings';
import { toolbarLadder } from './toolbar';
import { DEFAULT_EXPORT_MENU, mergeToolbar, resolveToolbar, TOOLBAR_PRESETS } from './toolbar-config';
import type { ResolvedToolbar, ToolbarContext } from './toolbar-config';

const CHART: ToolbarContext = { views: ['chart', 'table', 'figures'], review: true, fullscreen: true, image: { formats: ['png', 'jpeg', 'svg', 'pdf'], print: true } };
const TABLE: ToolbarContext = { views: ['chart', 'figures'], review: true, fullscreen: true, image: null };

/** The strip in order, as ids: views as "views", separators as "|", custom items by id. */
const strip = (resolved: ResolvedToolbar): string[] =>
  resolved.slots.map((slot) => (slot.kind === 'separator' ? '|' : slot.kind === 'views' ? 'views' : slot.kind === 'custom' ? `custom:${slot.item.id}` : slot.id));
const share: ToolbarCustomItem = { id: 'share', label: 'Share', icon: 'share', onClick: () => undefined };

describe('ui.toolbar: the presets', () => {
  it('full is every item, in the order of a decision', () => {
    const full = resolveToolbar(undefined, CHART);
    expect(strip(full)).toEqual(['lens', '|', 'check', 'ask', '|', 'views', 'population', 'evidence', 'export', 'review', 'fullscreen', 'more']);
    expect(full.views).toEqual(['chart', 'table', 'figures']);
    expect(full).toMatchObject({ position: 'top', align: 'start', visibility: 'always', labels: 'auto', density: 'comfortable', variant: 'quiet', initial: null, target: null });
    expect(full.exportMenu).toEqual(['copy-brief', 'download-brief', 'csv', 'mapping', '|', 'png', 'jpeg', 'svg', 'pdf', 'print']);
    expect(full.diagnostics).toEqual([]);
  });

  it('puts Estimate right after Check in full, analyst and compact, where the view has estimates', () => {
    const withEstimates = { ...CHART, estimate: true };
    expect(strip(resolveToolbar(undefined, withEstimates)).slice(0, 5)).toEqual(['lens', '|', 'check', 'estimate', 'ask']);
    expect(strip(resolveToolbar({ preset: 'analyst' }, withEstimates)).slice(0, 5)).toEqual(['lens', '|', 'check', 'estimate', 'ask']);
    expect(strip(resolveToolbar({ preset: 'compact' }, withEstimates))).toContain('estimate');
    expect(strip(resolveToolbar({ preset: 'viewer' }, withEstimates))).not.toContain('estimate');
    expect(strip(resolveToolbar({ preset: 'minimal' }, withEstimates))).not.toContain('estimate');
    // No estimates, no item: never an empty menu.
    expect(strip(resolveToolbar(undefined, CHART))).not.toContain('estimate');
    expect(resolveToolbar({ initial: 'estimate' }, withEstimates).initial).toBe('estimate');
  });

  it('analyst is the checking work: no key-figure tiles and no fullscreen', () => {
    const analyst = resolveToolbar({ preset: 'analyst' }, CHART);
    expect(strip(analyst)).toEqual(['lens', '|', 'check', 'ask', '|', 'views', 'population', 'evidence', 'export', 'review', 'more']);
    expect(analyst.views).toEqual(['chart', 'table']);
  });

  it('viewer is reading: ask, the key figures, the brief and the picture', () => {
    const viewer = resolveToolbar({ preset: 'viewer' }, CHART);
    expect(strip(viewer)).toEqual(['lens', '|', 'ask', '|', 'views', 'population', 'export', 'fullscreen']);
    expect(viewer.views).toEqual(['chart', 'figures']);
    expect(viewer.exportMenu).toEqual(['copy-brief', 'download-brief', '|', 'png', 'svg', 'pdf', 'print']);
  });

  it('compact is everything, folded behind the mark; minimal is a few icons at the end of the row', () => {
    const compact = resolveToolbar({ preset: 'compact' }, CHART);
    expect(strip(compact)).toEqual(strip(resolveToolbar(undefined, CHART)));
    expect(compact.visibility).toBe('compact');
    const minimal = resolveToolbar({ preset: 'minimal' }, CHART);
    expect(strip(minimal)).toEqual(['lens', 'ask', 'export', 'more']);
    expect(minimal).toMatchObject({ labels: 'icons', density: 'compact', align: 'end', visibility: 'always' });
  });

  it('what a host sets wins over what the preset sets', () => {
    expect(resolveToolbar({ preset: 'minimal', labels: 'text', align: 'start' }, CHART)).toMatchObject({ labels: 'text', align: 'start' });
    expect(resolveToolbar({ preset: 'compact', visibility: 'always' }, CHART).visibility).toBe('always');
  });

  it('every preset names only items this build has', () => {
    for (const [name, preset] of Object.entries(TOOLBAR_PRESETS)) {
      expect(resolveToolbar({ preset: name as keyof typeof TOOLBAR_PRESETS }, CHART).diagnostics, name).toEqual([]);
      expect(preset.items.length, name).toBeGreaterThan(0);
    }
  });
});

describe('ui.toolbar: items, order, separators and hide', () => {
  it('keeps the order given, with the views as one switch where the first of them is listed', () => {
    const own = resolveToolbar({ items: ['export', 'figures', '|', 'check', 'table', 'lens'] }, CHART);
    expect(strip(own)).toEqual(['export', 'views', '|', 'check', 'lens']);
    // The switch keeps the way back to the chart.
    expect(own.views).toEqual(['chart', 'figures', 'table']);
  });

  it('tidies separators: none first, none last, never two together', () => {
    expect(strip(resolveToolbar({ items: ['|', '|', 'check', '|', '|', 'ask', '|'] }, CHART))).toEqual(['check', '|', 'ask']);
    // A separator around an item that cannot be here goes with it.
    expect(strip(resolveToolbar({ items: ['check', '|', 'review', '|', 'ask'] }, { ...CHART, review: false }))).toEqual(['check', '|', 'ask']);
  });

  it('takes items out of a preset with hide, without restating it', () => {
    expect(strip(resolveToolbar({ hide: ['review', 'fullscreen', 'population'] }, CHART))).toEqual(['lens', '|', 'check', 'ask', '|', 'views', 'evidence', 'export', 'more']);
    // Hiding every view but one leaves no switch.
    expect(resolveToolbar({ hide: ['table', 'figures'] }, CHART).views).toEqual([]);
  });

  it('places the host\'s own items where they are listed, and can hide them too', () => {
    const own = resolveToolbar({ items: ['check', share, 'more'] }, CHART);
    expect(strip(own)).toEqual(['check', 'custom:share', 'more']);
    expect(strip(resolveToolbar({ items: ['check', share, 'more'], hide: ['share'] }, CHART))).toEqual(['check', 'more']);
  });

  it('reports an id it does not know, and a repeated one, and leaves them out: never an error', () => {
    const own = resolveToolbar({ items: ['check', 'annotate', 'check', share, share], hide: ['layers'], exportMenu: ['png', 'xlsx'] }, CHART);
    expect(strip(own)).toEqual(['check', 'custom:share']);
    expect(own.exportMenu).toEqual(['png']);
    expect(own.diagnostics.map((diagnostic) => [diagnostic.severity, diagnostic.path])).toEqual([
      ['warning', '/ui/toolbar/hide/0'],
      ['warning', '/ui/toolbar/items/1'],
      ['warning', '/ui/toolbar/items/2'],
      ['warning', '/ui/toolbar/items/4'],
      ['warning', '/ui/toolbar/exportMenu/1'],
    ]);
    expect(own.diagnostics[1]?.message).toBe('This build of Lens has no toolbar item "annotate", so it is left out.');
  });

  it('leaves out what the subject cannot have: a review where there is none, a picture of a table, fullscreen without the API', () => {
    const table = resolveToolbar(undefined, { ...TABLE, review: false, fullscreen: false });
    expect(strip(table)).toEqual(['lens', '|', 'check', 'ask', '|', 'views', 'population', 'evidence', 'export', 'more']);
    expect(table.views).toEqual(['chart', 'figures']);
    expect(table.exportMenu).toEqual(['copy-brief', 'download-brief', 'csv', 'mapping']);
    expect(table.diagnostics).toEqual([]);
  });

  it('orders the Export menu as given', () => {
    expect(resolveToolbar({ exportMenu: ['print', '|', 'svg', 'copy-brief'] }, CHART).exportMenu).toEqual(['print', '|', 'svg', 'copy-brief']);
    expect(DEFAULT_EXPORT_MENU).toContain('pdf');
  });
});

describe('ui.toolbar: initial', () => {
  it('opens a view or a menu that is on the strip', () => {
    expect(resolveToolbar({ initial: 'figures' }, CHART).initial).toBe('figures');
    expect(resolveToolbar({ initial: 'export' }, CHART).initial).toBe('export');
  });

  it('reports one that is not on the strip, or cannot open, and opens nothing', () => {
    for (const initial of ['review', 'population', 'lens', 'nonsense']) {
      const resolved = resolveToolbar({ initial, hide: ['review'] }, CHART);
      expect(resolved.initial, initial).toBeNull();
      expect(resolved.diagnostics.map((diagnostic) => diagnostic.path), initial).toContain('/ui/toolbar/initial');
    }
  });
});

describe('ui.toolbar: a view\'s own settings over the installation\'s', () => {
  it('replaces the keys the view gives and keeps the others', () => {
    expect(mergeToolbar({ position: 'bottom', labels: 'icons', appearance: { variant: 'filled' } }, { labels: 'text' })).toEqual({ position: 'bottom', labels: 'text', appearance: { variant: 'filled' } });
    expect(mergeToolbar({ preset: 'viewer' }, null)).toEqual({ preset: 'viewer' });
    expect(mergeToolbar(undefined, undefined)).toBeUndefined();
  });

  it('takes a named preset\'s own list rather than the installation\'s items', () => {
    expect(mergeToolbar({ items: ['check'], hide: ['ask'], position: 'left' }, { preset: 'viewer' })).toEqual({ preset: 'viewer', position: 'left' });
  });
});

describe('the strip\'s arrangements, widest first', () => {
  const full = ['lens', 'check', 'ask', ':views', 'evidence', 'export', 'review', 'fullscreen', 'more'];
  const words = (step: { words: ReadonlySet<string> }) => [...step.words];

  it('with words: views, the mark, Ask, Review, Export, Evidence, Check; then into More; then the mark alone', () => {
    const ladder = toolbarLadder(full, 'auto', false, true);
    expect(ladder[0]).toMatchObject({ size: 'wide', population: true });
    expect(words(ladder[0] as never)).toEqual(['lens', 'check', 'ask', ':views', 'evidence', 'export', 'review']);
    const dropped = ladder
      .slice(1)
      .map((step, index) => words(ladder[index] as never).find((id) => !step.words.has(id)))
      .filter((id): id is string => id !== undefined && id !== 'fullscreen');
    expect(dropped.slice(0, 7)).toEqual([':views', 'lens', 'ask', 'review', 'export', 'evidence', 'check']);
    // The population goes right after the words of the views, and never comes back.
    expect(ladder.map((step) => step.population)).toEqual(ladder.map((_, index) => index < 2));
    const narrow = ladder.filter((step) => step.size === 'narrow');
    expect(narrow.map((step) => [...step.shed])).toEqual([['ask', 'evidence', 'export', 'review', 'fullscreen'], ['ask', 'evidence', 'export', 'review', 'fullscreen']]);
    expect(narrow.map(words)).toEqual([['lens', 'check'], ['check']]);
    expect(ladder[ladder.length - 1]).toMatchObject({ size: 'mark' });
  });

  it('as icons, or beside the subject: icons (with the population where it has room), then into More, then the mark', () => {
    expect(toolbarLadder(full, 'icons', false, true).map((step) => [step.size, step.population])).toEqual([['compact', true], ['compact', false], ['narrow', false], ['mark', false]]);
    const beside = toolbarLadder(full, 'auto', true, true);
    expect(beside.map((step) => [step.size, step.population])).toEqual([['compact', false], ['narrow', false], ['mark', false]]);
    expect(words(beside[0] as never)).toEqual([]);
  });

  it('as text: every word always, and what does not fit goes into More', () => {
    const ladder = toolbarLadder(full, 'text', false, true);
    expect(ladder.map((step) => step.size)).toEqual(['wide', 'wide', 'narrow', 'mark']);
    expect(words(ladder[0] as never)).toEqual(full);
  });

  it('gives a host\'s own item its words after the mark\'s, and moves it into More with the rest', () => {
    const ladder = toolbarLadder(['lens', 'check', 'custom:share', 'more'], 'auto', false, false);
    const dropped = ladder
      .slice(1)
      .map((step, index) => (step.size === 'narrow' || step.size === 'mark' ? undefined : words(ladder[index] as never).find((id) => !step.words.has(id))))
      .filter((id) => id !== undefined);
    expect(dropped).toEqual(['lens', 'custom:share', 'check']);
    expect([...(ladder.find((step) => step.size === 'narrow')?.shed ?? [])]).toEqual(['custom:share']);
  });
});

describe('ui.lang', () => {
  it('replaces any word, keeps the rest, and fills in {names} as plain text', () => {
    const strings = createStrings({ check: 'Prüfen', reviewCount: 'Review, {count} von {limit}' });
    expect(strings.check).toBe('Prüfen');
    expect(strings.ask).toBe(DEFAULT_STRINGS.ask);
    expect(fill(strings.reviewCount, { count: 1, limit: 3 })).toBe('Review, 1 von 3');
    expect(fill('<b>{title}</b>', { title: '<img>' })).toBe('<b><img></b>');
    expect(fill('{missing} stays', {})).toBe('{missing} stays');
  });

  it('ignores keys it does not use, and empty words, and says which keys', () => {
    expect(createStrings({ chek: 'x', ask: '  ' }).ask).toBe(DEFAULT_STRINGS.ask);
    expect(unknownStringKeys({ chek: 'x', check: 'y' })).toEqual(['chek']);
  });

  it('has a word for everything the toolbar says', () => {
    for (const [key, value] of Object.entries(DEFAULT_STRINGS)) expect(value.trim().length, key).toBeGreaterThan(0);
    expect(Object.keys(DEFAULT_STRINGS).length).toBeGreaterThan(80);
  });
});
